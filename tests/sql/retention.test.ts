import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, describe, expect, it } from "vitest";

// Data retention from the privacy policy, on the real migrations in PGlite.
const HOST = "11111111-1111-4111-8111-111111111111";
let db: PGlite;

const content = (startsAt: string, endsAt?: string) =>
  JSON.stringify({ eventType: "wedding", ceremonies: [{ id: "c1", startsAt, ...(endsAt ? { endsAt } : {}) }] });

async function invitation(slug: string, json: string, keepUntil: string | null = null) {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.invitations (owner_id, event_type_key, template_code, slug, content_draft, guest_data_keep_until)
     values ($1, 'wedding', 'J1', $2, $3::jsonb, $4) returning id`,
    [HOST, slug, json, keepUntil],
  );
  const id = rows[0].id;
  await db.query("insert into public.rsvps (invitation_id, name, status) values ($1, 'Sami', 'yes')", [id]);
  await db.query(
    "insert into public.mabrouk_messages (invitation_id, guest_name, message) values ($1, 'Sami', 'Mabrouk')",
    [id],
  );
  return id;
}
const count = async (table: string, id: string) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from public.${table} where invitation_id = $1`, [id]))
    .rows[0].n;

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.role() returns text language sql as $$ select coalesce(current_setting('request.jwt.claim.role', true), 'anon') $$;
    grant execute on all functions in schema auth to anon, authenticated;`);
  for (const f of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
    if (f.startsWith("20261129")) await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  }
  await db.exec(readFileSync("supabase/seed-templates.sql", "utf8"));
  await db.exec(`insert into auth.users (id) values ('${HOST}');`);
}, 60_000);

describe("data retention (database)", () => {
  it("dates the event by its last ceremony", async () => {
    const { rows } = await db.query<{ d: string }>(`select public.invitation_event_date($1::jsonb, now())::text as d`, [
      JSON.stringify({
        ceremonies: [
          { startsAt: "2026-06-01T20:00:00+01:00" },
          { startsAt: "2026-06-03T20:00:00+01:00", endsAt: "2026-06-04T02:00:00+01:00" },
        ],
      }),
    ]);
    expect(new Date(rows[0].d).toISOString()).toBe("2026-06-04T01:00:00.000Z");
  });

  it("deletes guest answers 12 months after the event only", async () => {
    const old = await invitation("old-wedding", content("2024-05-01T20:00:00+01:00"));
    const recent = await invitation("recent-wedding", content(new Date(Date.now() - 30 * 86400e3).toISOString()));
    const kept = await invitation("kept-wedding", content("2024-05-01T20:00:00+01:00"), "2099-01-01T00:00:00Z");
    const { rows } = await db.query<{ r: { rsvps: number; mabrouk_messages: number } }>(
      "select public.purge_expired_guest_data() as r",
    );
    expect(rows[0].r).toEqual({ rsvps: 1, mabrouk_messages: 1 });
    expect(await count("rsvps", old)).toBe(0);
    expect(await count("mabrouk_messages", old)).toBe(0);
    expect(await count("rsvps", recent)).toBe(1);
    expect(await count("rsvps", kept)).toBe(1);
  });

  it("lists and forgets payment screenshots older than 12 months", async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.media_assets (owner_id, kind, storage_key, created_at) values
       ($1, 'payment_proof', 'payment-proofs/old.jpg', now() - interval '13 months'),
       ($1, 'payment_proof', 'payment-proofs/new.jpg', now() - interval '1 month') returning id`,
      [HOST],
    );
    const expired = await db.query<{ id: string; storage_key: string }>(
      "select * from public.expired_payment_proofs()",
    );
    expect(expired.rows.map((r) => r.storage_key)).toEqual(["payment-proofs/old.jpg"]);
    await db.query("select public.forget_payment_proofs($1::uuid[])", [[expired.rows[0].id]]);
    const left = await db.query<{ id: string }>("select id from public.media_assets where kind = 'payment_proof'");
    expect(left.rows.map((r) => r.id)).toEqual([rows[1].id]);
  });

  it("is closed to the public API roles", async () => {
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      await expect(db.query("select public.purge_expired_guest_data()")).rejects.toThrow(/permission denied/);
      await expect(db.query("select * from public.expired_payment_proofs()")).rejects.toThrow(/permission denied/);
      await db.exec("reset role");
    }
  });
});

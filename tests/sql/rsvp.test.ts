import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, describe, expect, it } from "vitest";

// Online RSVP storage and access rules, on the real migrations in PGlite with Supabase's API roles.
const HOST = "11111111-1111-4111-8111-111111111111";
const OTHER = "33333333-3333-4333-8333-333333333333";
let db: PGlite;
let inv: string;

async function as(role: "anon" | "authenticated", uid = "") {
  await db.exec("reset role");
  await db.query(
    "select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', $2, false)",
    [uid, role],
  );
  await db.exec(`set role ${role}`);
}
async function error(sql: string, params: unknown[] = []) {
  try {
    await db.query(sql, params);
    return "no error";
  } catch (e) {
    return (e as Error).message;
  }
}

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
  await db.exec(`insert into auth.users (id) values ('${HOST}'), ('${OTHER}');`);
  const { rows } = await db.query<{ id: string }>(
    `insert into public.invitations (owner_id, event_type_key, template_code, slug, content_draft)
     values ($1, 'wedding', 'J1', 'amira-youssef', '{"eventType":"wedding"}') returning id`,
    [HOST],
  );
  inv = rows[0].id;
  // The server (service role) records two replies with the content's text ceremony ids.
  await db.query(
    `insert into public.rsvps (invitation_id, name, status, seats, ceremony_ids, message)
     values ($1, 'Sami', 'yes', 3, '{henna,party}', 'Mabrouk !'), ($1, 'سلمى', 'no', 0, '{}', null)`,
    [inv],
  );
}, 60_000);

describe("online RSVP (database)", () => {
  it("stores text ceremony ids and an updated_at", async () => {
    const { rows } = await db.query<{ ceremony_ids: string[]; updated_at: string }>(
      "select ceremony_ids, updated_at from public.rsvps where name = 'Sami'",
    );
    expect(rows[0].ceremony_ids).toEqual(["henna", "party"]);
    expect(rows[0].updated_at).toBeTruthy();
    expect(
      await error("insert into public.rsvps (invitation_id, name, status, ceremony_ids) values ($1, 'x', 'yes', $2)", [
        inv,
        Array.from({ length: 11 }, (_, i) => `c${i}`),
      ]),
    ).toMatch(/rsvps_ceremony_ids_max/);
  });

  it("lets only the owner read and delete replies", async () => {
    await as("authenticated", OTHER);
    expect((await db.query("select * from public.rsvps")).rows).toHaveLength(0);
    await as("authenticated", HOST);
    expect((await db.query("select * from public.rsvps")).rows).toHaveLength(2);
    await db.query("delete from public.rsvps where name = 'سلمى'");
    expect((await db.query("select * from public.rsvps")).rows).toHaveLength(1);
    await db.exec("reset role");
  });

  it("never lets a guest or another user write a reply directly", async () => {
    await as("anon");
    expect(await error("insert into public.rsvps (invitation_id, name, status) values ($1, 'Bot', 'yes')", [inv])).toMatch(
      /row-level security/,
    );
    expect((await db.query("select * from public.rsvps")).rows).toHaveLength(0);
    await as("authenticated", OTHER);
    expect(await error("insert into public.rsvps (invitation_id, name, status) values ($1, 'X', 'yes')", [inv])).toMatch(
      /row-level security/,
    );
    await db.exec("reset role");
  });
});

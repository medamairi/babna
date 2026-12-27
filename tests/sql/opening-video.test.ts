import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

// Paid film of the opening: who may ask for one, and how often. Real migrations in PGlite with Supabase's API roles.
const HOST = "11111111-1111-4111-8111-111111111111";
const OTHER = "33333333-3333-4333-8333-333333333333";
let db: PGlite;
let inv: string;

async function as(role: "authenticated" | "service_role", uid = "") {
  await db.exec("reset role");
  await db.query(
    "select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', $2, false)",
    [uid, role],
  );
  await db.exec(`set role ${role}`);
}
async function ask(lang = "fr") {
  try {
    await db.query("select public.request_opening_video($1, $2)", [inv, lang]);
    return "ok";
  } catch (e) {
    return (e as Error).message;
  }
}

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.role() returns text language sql as $$ select coalesce(current_setting('request.jwt.claim.role', true), 'anon') $$;
    grant execute on all functions in schema auth to anon, authenticated, service_role;`);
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
}, 60_000);

beforeEach(async () => {
  await db.exec("reset role");
  await db.exec("delete from public.opening_videos");
  await db.query("select set_config('request.jwt.claim.role', 'service_role', false)");
  await db.query(
    "update public.invitations set status = 'live', published_version = 1, addon_keys = '{opening_video}' where id = $1",
    [inv],
  );
});

describe("film of the opening (database)", () => {
  it("films only a live invitation whose option is paid", async () => {
    await as("service_role");
    await db.query("update public.invitations set addon_keys = '{}' where id = $1", [inv]);
    expect(await ask()).toMatch(/not_paid/);
    await db.query("update public.invitations set status = 'draft', addon_keys = '{opening_video}' where id = $1", [inv]);
    expect(await ask()).toMatch(/not_live/);
  });

  it("cannot be asked for or changed from the browser", async () => {
    await as("authenticated", HOST);
    expect(await ask()).toMatch(/permission denied/);
    await expect(
      db.query("insert into public.opening_videos (invitation_id, lang, version) values ($1, 'fr', 1)", [inv]),
    ).rejects.toThrow(/permission denied|row-level security/);
  });

  it("makes one film at a time, and forgets one that never came back", async () => {
    await as("service_role");
    expect(await ask()).toBe("ok");
    expect(await ask()).toMatch(/in_progress/);
    await db.exec("update public.opening_videos set created_at = now() - interval '31 minutes'");
    expect(await ask("ar")).toBe("ok");
    const { rows } = await db.query("select lang, status, error from public.opening_videos order by created_at");
    expect(rows).toEqual([
      { lang: "fr", status: "failed", error: "timeout" },
      { lang: "ar", status: "queued", error: null },
    ]);
  });

  it("stops after ten films", async () => {
    await as("service_role");
    await db.query(
      `insert into public.opening_videos (invitation_id, lang, version, status, created_at)
       select $1, 'fr', 1, 'ready', now() - interval '3 days' from generate_series(1, 10)`,
      [inv],
    );
    expect(await ask()).toMatch(/rate_limited/);
  });

  it("shows a film to its owner only", async () => {
    await as("service_role");
    await ask();
    await as("authenticated", OTHER);
    expect((await db.query("select id from public.opening_videos")).rows).toHaveLength(0);
    await as("authenticated", HOST);
    expect((await db.query("select id from public.opening_videos")).rows).toHaveLength(1);
  });
});

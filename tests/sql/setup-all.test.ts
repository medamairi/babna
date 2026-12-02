import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { describe, expect, it } from "vitest";
import { buildSetupSql } from "../../scripts/gen-setup-sql.mjs";

describe("supabase/setup-all.sql", () => {
  it("is up to date with the migrations and seeds", () => {
    expect(readFileSync("supabase/setup-all.sql", "utf8")).toBe(buildSetupSql());
  });

  it("sets up a fresh database in one run", async () => {
    const db = new PGlite({ extensions: { pgcrypto } });
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
      create function auth.role() returns text language sql as $$ select 'anon' $$;`);
    await db.exec(readFileSync("supabase/setup-all.sql", "utf8"));
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from public.templates where status <> 'hidden'");
    expect(rows[0].n).toBeGreaterThan(0);
    const plans = await db.query<{ n: number }>("select count(*)::int as n from public.plans");
    expect(plans.rows[0].n).toBeGreaterThan(0);
    // The API roles can reach the tables (newer Supabase projects do not grant this by default).
    await db.exec("set role anon");
    const visible = await db.query<{ n: number }>("select count(*)::int as n from public.plans");
    expect(visible.rows[0].n).toBeGreaterThan(0);
    await db.exec("reset role");
  });
});

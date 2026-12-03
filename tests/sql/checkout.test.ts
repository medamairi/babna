import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, describe, expect, it } from "vitest";

// Runs the real migrations and seeds in an in-memory Postgres (PGlite) with a stub of Supabase's auth schema.
const HOST = "11111111-1111-4111-8111-111111111111";
const ADMIN = "22222222-2222-4222-8222-222222222222";
let db: PGlite;

async function as(uid: string) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', 'authenticated', false)", [uid]);
}
async function rows<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
  return (await db.query<T>(sql, params)).rows;
}
async function error(sql: string, params: unknown[] = []) {
  try {
    await db.query(sql, params);
    return "no error";
  } catch (e) {
    return (e as Error).message;
  }
}
async function newInvitation(slug: string) {
  await as(HOST);
  const [r] = await rows<{ id: string }>(
    `insert into public.invitations (owner_id, event_type_key, template_code, slug, content_draft)
     values ($1, 'wedding', 'J1', $2, '{"eventType":"wedding"}') returning id`,
    [HOST, slug],
  );
  return r.id;
}

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.role() returns text language sql as $$ select coalesce(current_setting('request.jwt.claim.role', true), 'anon') $$;`);
  const migrations = readdirSync("supabase/migrations").sort();
  for (const f of migrations) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
    if (f.startsWith("20261129")) await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  }
  await db.exec(readFileSync("supabase/seed-templates.sql", "utf8"));
  await db.exec(`insert into auth.users (id) values ('${HOST}'), ('${ADMIN}');
    insert into public.profiles (user_id) values ('${HOST}'), ('${ADMIN}') on conflict do nothing;
    update public.profiles set role = 'admin' where user_id = '${ADMIN}';
    insert into public.promo_codes (code, kind, value) values ('MABROUK10', 'percent', 10);`);
}, 60_000);

describe("checkout and manual payment (database)", () => {
  it("never lets a host publish or mark paid", async () => {
    const inv = await newInvitation("amira-youssef");
    expect(await error("update public.invitations set status = 'live' where id = $1", [inv])).toMatch(/server-side/);
    const [o] = await rows<{ id: string }>("select id from public.create_order($1, 'premium', null)", [inv]);
    expect(await error("select public.admin_confirm_order($1)", [o.id])).toMatch(/forbidden/);
  });

  it("prices on the server: launch offer then promo", async () => {
    const inv = await newInvitation("salma-karim");
    expect(await error("select public.create_order($1, 'premium', 'NOPE')", [inv])).toMatch(/invalid_promo/);
    const [o] = await rows("select amount, list_price, discount, launch_offer, reference from public.create_order($1, 'prestige', ' mabrouk10 ')", [inv]);
    expect(o).toMatchObject({ list_price: 249000, launch_offer: true, discount: 12900, amount: 116100 });
    expect(o.reference).toMatch(/^BAB-\d{4,}$/);
    const [i] = await rows("select status from public.invitations where id = $1", [inv]);
    expect(i.status).toBe("awaiting_payment");
  });

  it("order → proof → reject → new proof → confirm publishes version 1", async () => {
    const inv = await newInvitation("leila-sami");
    const [o] = await rows<{ id: string }>("select id from public.create_order($1, 'essentiel', null)", [inv]);
    expect(await error("select public.submit_payment_proof($1, 'd17', '', null)", [o.id])).toMatch(/proof_required/);
    await rows("select public.submit_payment_proof($1, 'd17', 'TX-1', null)", [o.id]);
    expect(await error("select public.create_order($1, 'premium', null)", [inv])).toMatch(/in_review/);

    await as(ADMIN);
    await rows("select public.admin_reject_order($1, 'Montant introuvable')", [o.id]);
    await as(HOST);
    const [again] = await rows("select status from public.submit_payment_proof($1, 'flouci', 'TX-2', null)", [o.id]);
    expect(again.status).toBe("awaiting_confirmation");

    await as(ADMIN);
    const [live] = await rows("select status, plan_key, published_version from public.admin_confirm_order($1, null)", [o.id]);
    expect(live).toEqual({ status: "live", plan_key: "essentiel", published_version: 1 });
    const [v] = await rows("select version, theme from public.invitation_versions where invitation_id = $1", [inv]);
    expect(v).toEqual({ version: 1, theme: { templateCode: "J1", paletteIndex: 0 } });
    const pays = await rows("select status from public.payments where order_id = $1 order by created_at", [o.id]);
    expect(pays.map((p) => p.status)).toEqual(["rejected", "verified"]);
    expect(await error("select public.admin_confirm_order($1, null)", [o.id])).toMatch(/invalid_status/);

    // Upgrade: pay the difference.
    await as(HOST);
    expect(await error("select public.create_order($1, 'essentiel', null)", [inv])).toMatch(/not_an_upgrade/);
    const [up] = await rows("select kind, amount from public.create_order($1, 'premium', null)", [inv]);
    expect(up).toEqual({ kind: "upgrade", amount: 70000 });
  });

  it("keeps hosts out of other people's orders", async () => {
    const inv = await newInvitation("nour-adam");
    const [o] = await rows<{ id: string }>("select id from public.create_order($1, 'essentiel', null)", [inv]);
    await as("33333333-3333-4333-8333-333333333333");
    expect(await error("select public.submit_payment_proof($1, 'd17', 'TX', null)", [o.id])).toMatch(/not_found/);
    expect(await error("select public.create_order($1, 'essentiel', null)", [inv])).toMatch(/not_found/);
  });
});

describe("publish changes (database)", () => {
  it("lets the owner of a live invitation publish a new version, within the plan", async () => {
    const inv = await newInvitation("rim-omar");
    expect(await error("select public.publish_invitation($1)", [inv])).toMatch(/not_live/);
    const [o] = await rows<{ id: string }>("select id from public.create_order($1, 'essentiel', null)", [inv]);
    await rows("select public.submit_payment_proof($1, 'transfer', 'TX-9', null)", [o.id]);
    await as(ADMIN);
    await rows("select public.admin_confirm_order($1, null)", [o.id]);

    await as(HOST);
    await rows(`update public.invitations set content_draft = '{"eventType":"wedding","ceremonies":[{"id":"a"}]}' where id = $1`, [inv]);
    const [p] = await rows<{ v: number }>(`select public.publish_invitation($1, '[{"ceremonyId":"a","fields":["venue"]}]') as v`, [inv]);
    expect(p.v).toBe(2);
    const [v2] = await rows("select content, change_summary from public.invitation_versions where invitation_id = $1 and version = 2", [inv]);
    expect(v2).toEqual({
      content: { eventType: "wedding", ceremonies: [{ id: "a" }] },
      change_summary: [{ ceremonyId: "a", fields: ["venue"] }],
    });
    const [i] = await rows("select published_version, status from public.invitations where id = $1", [inv]);
    expect(i).toEqual({ published_version: 2, status: "live" });
    // The trusted flag does not leak: a direct update of protected fields is still refused.
    expect(await error("update public.invitations set published_version = 9 where id = $1", [inv])).toMatch(/server-side/);

    await rows(`update public.invitations set content_draft = '{"eventType":"wedding","ceremonies":[{"id":"a"},{"id":"b"}]}' where id = $1`, [inv]);
    expect(await error("select public.publish_invitation($1)", [inv])).toMatch(/plan_limit/);

    await as("33333333-3333-4333-8333-333333333333");
    expect(await error("select public.publish_invitation($1)", [inv])).toMatch(/not_found/);
  });
});

describe("launch offer counter", () => {
  it("counts paid launch-offer orders against the limit", async () => {
    const [r] = await rows<{ n: number }>("select public.launch_offer_remaining() as n");
    expect(r.n).toBe(100);
    await db.exec("update public.app_settings set value = jsonb_set(value, '{active}', 'false') where key = 'launch_offer'");
    const [off] = await rows<{ n: number }>("select public.launch_offer_remaining() as n");
    expect(off.n).toBe(0);
  });
});

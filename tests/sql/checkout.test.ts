import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, describe, expect, it } from "vitest";
import { ADDONS, PLAN } from "@/lib/payments/plans";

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
    const [o] = await rows<{ id: string }>("select id from public.create_order($1, 'essentiel', null)", [inv]);
    expect(await error("select public.admin_confirm_order($1)", [o.id])).toMatch(/forbidden/);
  });

  it("prices on the server, promo included", async () => {
    const inv = await newInvitation("salma-karim");
    expect(await error("select public.create_order($1, 'essentiel', 'NOPE')", [inv])).toMatch(/invalid_promo/);
    const [o] = await rows("select amount, list_price, discount, reference from public.create_order($1, 'essentiel', ' mabrouk10 ')", [inv]);
    expect(o).toMatchObject({ list_price: 59000, discount: 5900, amount: 53100 });
    expect(o.reference).toMatch(/^BAB-\d{4,}$/);
    const [i] = await rows("select status from public.invitations where id = $1", [inv]);
    expect(i.status).toBe("awaiting_payment");
  });

  it("order → proof → reject → new proof → confirm publishes version 1", async () => {
    const inv = await newInvitation("leila-sami");
    const [o] = await rows<{ id: string }>("select id from public.create_order($1, 'essentiel', null)", [inv]);
    expect(await error("select public.submit_payment_proof($1, 'd17', '', null)", [o.id])).toMatch(/proof_required/);
    await rows("select public.submit_payment_proof($1, 'd17', 'TX-1', null)", [o.id]);
    expect(await error("select public.create_order($1, 'essentiel', null)", [inv])).toMatch(/in_review/);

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

    // Live: nothing left to buy but options.
    await as(HOST);
    expect(await error("select public.create_order($1, 'essentiel')", [inv])).toMatch(/nothing_to_buy/);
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

    const eleven = JSON.stringify({ eventType: "wedding", ceremonies: Array.from({ length: 11 }, (_, i) => ({ id: `c${i}` })) });
    await rows("update public.invitations set content_draft = $2 where id = $1", [inv, eleven]);
    expect(await error("select public.publish_invitation($1)", [inv])).toMatch(/plan_limit/);

    await as("33333333-3333-4333-8333-333333333333");
    expect(await error("select public.publish_invitation($1)", [inv])).toMatch(/not_found/);
  });
});

const ORDER = "select id, kind, amount, requested_slug from public.create_order($1, 'essentiel', null, $2, $3)";
type Order = { id: string; kind: string; amount: number; requested_slug: string | null };

async function order(inv: string, addons: string[], slug: string | null = null) {
  await as(HOST);
  return (await rows<Order>(ORDER, [inv, addons, slug]))[0];
}
async function confirm(orderId: string, slug: string | null = null) {
  await as(ADMIN);
  return (await rows("select status, slug, addon_keys, published_version from public.admin_confirm_order($1, null, $2)", [orderId, slug]))[0];
}

describe("one price and paid options (database)", () => {
  it("sells the film of the opening, with the first order or later", async () => {
    const inv = await newInvitation("nour-aziz");
    const o = await order(inv, ["opening_video"], null);
    expect(await rows("select amount from public.orders where id = $1", [o.id])).toEqual([{ amount: 74000 }]);
    expect(await confirm(o.id)).toMatchObject({ status: "live", addon_keys: ["opening_video"] });
    await as(HOST);
    expect(await error(ORDER, [inv, ["opening_video"], null])).toMatch(/already_owned/);
  });

  it("matches the prices shown on the site", async () => {
    await as(ADMIN);
    expect(await rows("select key, (prices ->> 'TND')::int as price, (limits ->> 'ceremonies')::int as ceremonies from public.plans where active")).toEqual([
      { ...PLAN },
    ]);
    expect(await rows("select key, (prices ->> 'TND')::int as price from public.addons where active order by key")).toEqual(
      [...ADDONS].map((a) => ({ ...a })).sort((a, b) => a.key.localeCompare(b.key)),
    );
  });

  it("gives the chosen link on confirmation, not before", async () => {
    const inv = await newInvitation("sarra-ali-x7k");
    const o = await order(inv, ["custom_link"], " Sarra-Ali ");
    expect(o).toMatchObject({ kind: "purchase", amount: 69000, requested_slug: "sarra-ali" });
    expect((await rows("select slug from public.invitations where id = $1", [inv]))[0].slug).toBe("sarra-ali-x7k");
    expect(await confirm(o.id)).toEqual({ status: "live", slug: "sarra-ali", addon_keys: ["custom_link"], published_version: 1 });
    // The automatic link was never public, so nothing redirects from it.
    expect(await rows("select * from public.slug_aliases where invitation_id = $1", [inv])).toEqual([]);
  });

  it("sells an option for a live invitation and keeps the former link working", async () => {
    const inv = await newInvitation("ines-walid-a2b");
    await confirm((await order(inv, [])).id);
    const o = await order(inv, ["custom_link"], "ines-walid");
    expect(o).toMatchObject({ kind: "upgrade", amount: 10000 });
    expect(await confirm(o.id)).toEqual({ status: "live", slug: "ines-walid", addon_keys: ["custom_link"], published_version: 1 });
    expect(await rows("select slug from public.slug_aliases where invitation_id = $1", [inv])).toEqual([{ slug: "ines-walid-a2b" }]);
    await as(HOST);
    expect(await error(ORDER, [inv, ["custom_link"], "ines-et-walid"])).toMatch(/already_owned/);
    // Nobody else can take the former link.
    const other = await newInvitation("other-c3d");
    expect(await error(ORDER, [other, ["custom_link"], "ines-walid-a2b"])).toMatch(/slug_taken/);
  });

  it("refuses bad links and options that are off", async () => {
    const inv = await newInvitation("mouna-e4f");
    expect(await error(ORDER, [inv, ["custom_link"], null])).toMatch(/invalid_slug/);
    expect(await error(ORDER, [inv, ["custom_link"], "a b"])).toMatch(/invalid_slug/);
    expect(await error(ORDER, [inv, ["door_qr"], null])).toMatch(/invalid_option/);
  });

  it("holds a link for an open order, 7 days when unpaid, and lets the admin settle a clash", async () => {
    const first = await newInvitation("hela-g5h");
    const second = await newInvitation("hela-j6k");
    const a = await order(first, ["custom_link"], "hela-sami");
    expect(await error(ORDER, [second, ["custom_link"], "hela-sami"])).toMatch(/slug_taken/);
    await db.exec("alter table public.orders disable trigger orders_updated");
    await db.query("update public.orders set updated_at = now() - interval '8 days' where id = $1", [a.id]);
    await db.exec("alter table public.orders enable trigger orders_updated");
    const b = await order(second, ["custom_link"], "hela-sami");
    expect(await confirm(b.id)).toMatchObject({ slug: "hela-sami" });
    // The first customer pays late: the admin is told, and types the link agreed with them.
    expect(await error("select public.admin_confirm_order($1)", [a.id])).toMatch(/slug_taken/);
    expect(await confirm(a.id, "hela-sami-2027")).toMatchObject({ status: "live", slug: "hela-sami-2027" });
  });

  it("does not let a host take a link or an option through the API", async () => {
    const inv = await newInvitation("rania-l7m");
    expect(await error("update public.invitations set slug = 'rania' where id = $1", [inv])).toMatch(/server-side/);
    expect(await error("update public.invitations set addon_keys = '{custom_link}' where id = $1", [inv])).toMatch(/server-side/);
  });

  it("upgrades an existing database, twice without harm", async () => {
    const sql = readFileSync("supabase/migrations/20261222000000_one_price.sql", "utf8");
    await db.exec(`insert into public.plans (key, name, prices, sort) values ('prestige', '{}', '{"TND":249000}', 3) on conflict do nothing;
      insert into public.addons (key, name, prices) values ('door_qr', '{}', '{"TND":79000}') on conflict do nothing;
      update public.plans set limits = '{"ceremonies":1}' where key = 'essentiel';`);
    await db.exec(sql);
    await db.exec(sql);
    expect(await rows("select key, limits from public.plans where active")).toEqual([{ key: "essentiel", limits: { ceremonies: 10, guests: null } }]);
    expect(await rows("select key from public.addons where active order by key")).toEqual([{ key: "custom_link" }, { key: "opening_video" }]);
    expect((await rows<{ n: number }>("select public.launch_offer_remaining() as n"))[0].n).toBe(0);
  });
});

// Last: it removes the host. Same order of steps as removeOrdersAndFiles (src/lib/actions/profile.ts).
describe("account deletion (database)", () => {
  it("removes a host who paid and published, once orders then invitations are gone", async () => {
    const inv = await newInvitation("sonia-wael");
    await confirm((await order(inv, [])).id);
    await as(HOST);
    await rows("select public.publish_invitation($1)", [inv]);
    const remove = () => error("delete from auth.users where id = $1", [HOST]);
    expect(await remove()).toMatch(/foreign key/);
    await rows("delete from public.orders where user_id = $1", [HOST]);
    expect(await remove()).toMatch(/published_by/);
    await rows("delete from public.invitations where owner_id = $1", [HOST]);
    expect(await remove()).toBe("no error");
    expect(await rows("select 1 from public.profiles where user_id = $1", [HOST])).toEqual([]);
  });
});

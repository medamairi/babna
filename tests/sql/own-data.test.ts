import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// "Mon espace" shows a person their own data only, whoever they are. Two layers are tested on the real migrations:
// the database rules (an ordinary customer) and the server actions (an admin, whom the rules let read everything).
const ALICE = "11111111-1111-4111-8111-111111111111";
const ADMIN = "22222222-2222-4222-8222-222222222222";
const BOB = "33333333-3333-4333-8333-333333333333";
const people = { ALICE, ADMIN, BOB };
const inv: Record<string, string> = {};
const order: Record<string, { id: string; reference: string }> = {};
let db: PGlite;
let me = ALICE;

/** Runs SQL as a signed-in person: the `authenticated` role, so row-level security applies. */
async function asMe<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', $2, false)", [me, me ? "authenticated" : "anon"]);
  await db.exec(`set role ${me ? "authenticated" : "anon"}`);
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec("reset role");
  }
}

/** The few supabase-js calls the account pages use, sent to the test database. */
class Query {
  private where: string[] = [];
  private params: unknown[] = [];
  private cols = "*";
  private join = "";
  private patch: Record<string, unknown> | null = null;
  private one = false;
  constructor(private table: string) {}
  select(cols: string) {
    const inner = /(\w+)!inner \( \w+ \)/.exec(cols);
    if (inner) this.join = `join public.${inner[1]} on ${inner[1]}.id = ${this.table}.${inner[1].replace(/s$/, "")}_id`;
    this.cols = cols
      .replace(/,?\s*\w+(!inner)?\s*\([^()]*\)/g, "")
      .split(",")
      .map((c) => `${this.table}.${c.trim()}`)
      .join(", ");
    return this;
  }
  update(patch: Record<string, unknown>) {
    this.patch = patch;
    return this;
  }
  eq(col: string, value: unknown) {
    this.params.push(value);
    this.where.push(`${col.includes(".") ? col : `${this.table}.${col}`} = $${this.params.length}`);
    return this;
  }
  in(col: string, values: unknown[]) {
    this.params.push(values);
    this.where.push(`${this.table}.${col}::text = any($${this.params.length})`);
    return this;
  }
  order() {
    return this;
  }
  limit() {
    return this;
  }
  maybeSingle() {
    this.one = true;
    return this;
  }
  async run() {
    const filter = this.where.length ? `where ${this.where.join(" and ")}` : "";
    if (this.patch) {
      const set = Object.entries(this.patch).map(([k, v]) => {
        this.params.push(k === "content_draft" ? JSON.stringify(v) : v);
        return `${k} = $${this.params.length}`;
      });
      const r = await asMe(`update public.${this.table} set ${set.join(", ")} ${filter}`, this.params);
      return { data: null, error: null, count: r.affectedRows ?? 0 };
    }
    const { rows } = await asMe(`select ${this.cols} from public.${this.table} ${this.join} ${filter}`, this.params);
    const data = rows.map((r) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v])),
    );
    return { data: this.one ? (data[0] ?? null) : data, error: null };
  }
  then(done: (v: unknown) => unknown, failed: (e: unknown) => unknown) {
    return this.run().then(done, failed);
  }
}

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  getServiceSupabase: () => null,
  getSupabase: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: me, email: "test@example.com" } } }) },
    from: (table: string) => new Query(table),
    rpc: async () => ({ data: null, error: null }),
  }),
}));

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.role() returns text language sql as $$ select coalesce(current_setting('request.jwt.claim.role', true), 'anon') $$;
    grant usage on schema auth to anon, authenticated, service_role;`);
  for (const f of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
    if (f.startsWith("20261129")) await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  }
  await db.exec(readFileSync("supabase/seed-templates.sql", "utf8"));
  for (const id of Object.values(people)) await db.query("insert into auth.users (id) values ($1)", [id]);
  await db.query("update public.profiles set role = 'admin' where user_id = $1", [ADMIN]);
  for (const [name, id] of Object.entries(people)) {
    me = id;
    inv[name] = (
      await asMe<{ id: string }>(
        `insert into public.invitations (owner_id, event_type_key, template_code, slug, content_draft)
         values ($1, 'wedding', 'J1', $2, '{"eventType":"wedding","languages":["fr"]}') returning id`,
        [id, `slug-${name.toLowerCase()}`],
      )
    ).rows[0].id;
    await asMe("insert into public.favourites (user_id, template_code) values ($1, 'J1')", [id]);
    order[name] = (await asMe<{ id: string; reference: string }>("select id, reference from public.create_order($1, 'essentiel', null)", [inv[name]])).rows[0];
    await asMe("select public.post_order_message($1, 'bonjour', null, null)", [order[name].id]);
    await db.query("insert into public.rsvps (invitation_id, name, status, seats) values ($1, $2, 'yes', 2)", [inv[name], `guest of ${name}`]);
  }
}, 60_000);

beforeEach(() => {
  me = ALICE;
});

const PRIVATE = [
  ["invitations", "owner_id"],
  ["orders", "user_id"],
  ["favourites", "user_id"],
  ["profiles", "user_id"],
] as const;

describe("database rules", () => {
  it("an ordinary customer reads and changes only their own rows", async () => {
    for (const [table, owner] of PRIVATE) {
      const { rows } = await asMe<{ o: string }>(`select ${owner} as o from public.${table}`);
      expect(rows.map((r) => r.o), table).toEqual([ALICE]);
    }
    expect((await asMe("select name from public.rsvps")).rows).toEqual([{ name: "guest of ALICE" }]);
    const messages = await asMe<{ order_id: string }>("select distinct order_id from public.order_messages");
    expect(messages.rows).toEqual([{ order_id: order.ALICE.id }]);
    expect((await asMe("update public.invitations set content_draft = '{}' where id = $1", [inv.BOB])).affectedRows).toBe(0);
    expect((await asMe("delete from public.rsvps where invitation_id = $1", [inv.BOB])).affectedRows).toBe(0);
    await expect(asMe("update public.profiles set role = 'admin' where user_id = $1", [ALICE])).rejects.toThrow();
  });

  it("a visitor who is not signed in reads nothing private", async () => {
    me = "";
    for (const table of ["invitations", "orders", "favourites", "profiles", "rsvps", "order_messages", "payments"])
      expect((await asMe(`select * from public.${table}`)).rows, table).toEqual([]);
  });

  it("an admin reads every customer's rows, so the pages must filter", async () => {
    me = ADMIN;
    expect((await asMe("select id from public.invitations")).rows).toHaveLength(3);
  });
});

describe.each(["ALICE", "ADMIN"] as const)("Mon espace for %s", (who) => {
  beforeEach(() => {
    me = people[who];
  });

  it("lists only their own invitations, orders and favourites", async () => {
    const { listMyInvitations } = await import("@/lib/actions/invitations");
    const { listFavourites } = await import("@/lib/actions/favourites");
    const list = await listMyInvitations();
    expect(list.ok && list.data.map((i) => i.id)).toEqual([inv[who]]);
    const favourites = await listFavourites();
    expect(favourites.ok && favourites.data).toEqual(["J1"]);
  });

  it("opens only their own edit, card, payment, replies and film pages", async () => {
    const { getMyInvitation, getMyInvitationMeta } = await import("@/lib/actions/invitations");
    const { getOpeningVideo } = await import("@/lib/actions/videos");
    const { listRsvps } = await import("@/lib/actions/rsvp");
    const { getMyOrderChat } = await import("@/lib/actions/orders");
    for (const open of [getMyInvitation, getMyInvitationMeta, getOpeningVideo]) {
      expect((await open(inv[who])).ok, open.name).toBe(true);
      expect(await open(inv.BOB), open.name).toMatchObject({ ok: false, error: "not_found" });
    }
    const mine = await listRsvps(inv[who]);
    expect(mine.ok && mine.data.map((r) => r.name)).toEqual([`guest of ${who}`]);
    expect(await listRsvps(inv.BOB)).toMatchObject({ ok: true, data: [] });
    const chat = await getMyOrderChat(order[who].id);
    expect(chat.ok && chat.data.length).toBeGreaterThan(0);
    expect(await getMyOrderChat(order.BOB.id)).toMatchObject({ ok: true, data: [] });
  });

  it("saves and publishes only their own invitation, and exports only their own data", async () => {
    const { publishChanges, saveDraft } = await import("@/lib/actions/invitations");
    const { exportMyData } = await import("@/lib/actions/profile");
    const { TEMPLATES } = await import("@/lib/templates");
    const draft = { templateCode: TEMPLATES[0].code, paletteIndex: 0, content: { eventType: "wedding", languages: ["fr"] }, updatedAt: "" } as unknown as Parameters<typeof saveDraft>[1];
    expect((await saveDraft(inv[who], draft)).ok).toBe(true);
    expect(await saveDraft(inv.BOB, draft)).toMatchObject({ ok: false, error: "not_found" });
    expect((await publishChanges(inv.BOB, draft)).ok).toBe(false);
    const file = await exportMyData();
    const data = (file.ok ? file.data : {}) as Record<"invitations" | "orders" | "favourites", Record<string, string>[]>;
    expect(data.invitations.map((r) => r.owner_id)).toEqual([me]);
    expect(data.orders.map((r) => r.user_id)).toEqual([me]);
    expect(data.favourites.map((r) => r.user_id)).toEqual([me]);
  });
});

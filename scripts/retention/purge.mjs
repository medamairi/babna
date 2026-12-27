// Daily data clean-up promised in the privacy policy (see supabase/migrations/20261221000000_data_retention.sql).
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Plain fetch, no dependencies: runs on GitHub Actions without npm ci.
//   node scripts/retention/purge.mjs          deletes
//   node scripts/retention/purge.mjs --dry    only counts the payment screenshots that would go
const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const dry = process.argv.includes("--dry");
if (!url || !key) {
  console.log("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set, skipping");
  process.exit(0);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

async function call(path, init) {
  const res = await fetch(`${url}${path}`, { ...init, headers });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${path}: ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}
const rpc = (name, body = {}) => call(`/rest/v1/rpc/${name}`, { method: "POST", body: JSON.stringify(body) });

if (!dry) console.log("Guest answers deleted:", await rpc("purge_expired_guest_data"));

let total = 0;
for (;;) {
  const proofs = await rpc("expired_payment_proofs");
  if (!proofs.length) break;
  if (dry) {
    total = proofs.length;
    break;
  }
  const prefixes = proofs.map((p) => p.storage_key?.replace(/^payment-proofs\//, "")).filter(Boolean);
  if (prefixes.length) {
    await call("/storage/v1/object/payment-proofs", { method: "DELETE", body: JSON.stringify({ prefixes }) });
  }
  total += await rpc("forget_payment_proofs", { p_ids: proofs.map((p) => p.id) });
}
console.log(dry ? `Payment screenshots to delete: ${total}` : `Payment screenshots deleted: ${total}`);

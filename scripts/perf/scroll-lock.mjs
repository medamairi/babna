/**
 * Frozen page (Dec 23 2026, "sometimes the scroll is not working"): the editor's full-screen preview and the opening
 * inside it both lock the page. Opens, replays and closes the preview in a real WebKit engine and checks that the page,
 * and the next one reached from its menu, can scroll again; also lists sideways rows that would swallow a vertical swipe.
 * Needs the same packages as scroll-check.mjs and the site on BASE; then
 *   node scripts/perf/scroll-lock.mjs [SG13 ...]
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE ?? "http://localhost:3000";
const CODES = process.argv.length > 2 ? process.argv.slice(2) : ["SG1", "SG13", "SG38"];
const PORT = 4690;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PREVIEW = `document.querySelector("div.fixed.bottom-4 > .btn-primary").click()`;
const control = (i) => `document.querySelectorAll("[role=dialog] button.size-11")[${i}].click()`;
const CLOSE = control(0);
const REPLAY = control(1);
const STORIES = {
  "preview, close": [PREVIEW, CLOSE],
  "preview, replay, close": [PREVIEW, REPLAY, CLOSE],
  "preview, close, preview, close": [PREVIEW, CLOSE, PREVIEW, CLOSE],
};
const LOCKED = `return getComputedStyle(document.documentElement).overflowY === "hidden"`;
const TRAPS = `return [...document.querySelectorAll("*")].filter((n) => /auto|scroll/.test(getComputedStyle(n).overflowY)
  && n !== document.documentElement && n.clientHeight && n.scrollHeight > n.clientHeight).map((n) => n.tagName + "." + n.className)`;

const env = { ...process.env, DISPLAY: ":96", WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: "1" };
const x = spawn("Xvfb", [env.DISPLAY, "-screen", "0", "800x1000x24"], { stdio: "ignore" });
await sleep(700);
const drv = spawn("WebKitWebDriver", [`--port=${PORT}`], { env, stdio: "ignore" });
await sleep(700);
const call = async (method, path, body) => {
  const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, body: body && JSON.stringify(body) });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${value.error}: ${value.message}`);
  return value;
};
let bad = 0;
const report = (ok, text) => {
  if (!ok) bad++;
  console.log(ok ? "ok " : "BAD", text);
};
try {
  const binary = fileURLToPath(new URL("./webkit-phone.py", import.meta.url));
  const { sessionId } = await call("POST", "/session", {
    capabilities: { alwaysMatch: { "webkitgtk:browserOptions": { binary, args: [] } } },
  });
  const s = `/session/${sessionId}`;
  const js = (script) => call("POST", `${s}/execute/sync`, { script, args: [] });
  for (const code of CODES) {
    for (const [name, clicks] of Object.entries(STORIES)) {
      await call("POST", `${s}/url`, { url: `${BASE}/fr/creer?modele=${code}` });
      await sleep(1500);
      let held = true;
      for (const click of clicks) {
        await js(click);
        await sleep(900);
        if (click !== CLOSE) held &&= await js(LOCKED);
      }
      const after = await js(LOCKED);
      await js(`document.querySelector("header a").click()`);
      await sleep(1500);
      const next = await js(LOCKED);
      report(held && !after && !next, `${code} ${name}: still under the preview ${held}, frozen after ${after}, frozen on the next page ${next}`);
    }
  }
  for (const path of ["/fr", "/ar", "/fr/modeles", "/fr/tarifs"]) {
    await call("POST", `${s}/url`, { url: BASE + path });
    await sleep(1000);
    const traps = await js(TRAPS);
    report(!traps.length, `${path} rows that catch a vertical swipe: ${traps.join(", ") || "none"}`);
  }
} finally {
  drv.kill();
  x.kill();
}
process.exit(bad ? 1 : 0);

/**
 * One filming job, run by .github/workflows/opening-video.yml: asks the site what to film, films it, uploads the MP4 and
 * tells the site. The inputs are read from the event file, so the key never shows in the job's log.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { site, job, key } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")).inputs;
console.log(`::add-mask::${key}`);

async function tell(event, more = {}) {
  const r = await fetch(new URL("/api/opening-video", site), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, job, key, ...more }),
  });
  if (!r.ok) throw new Error(`the site answered ${r.status} to "${event}": ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

// the tools could not be installed: without this the customer would wait 30 minutes for nothing
if (process.argv[2] === "failed") {
  await tell("failed", { error: "the filming machine did not start" }).catch((e) => console.log(e.message));
  process.exit(0);
}

const { url, upload } = await tell("start");
try {
  const film = () => execFileSync("node", [new URL("./record.mjs", import.meta.url).pathname, url, "film.mp4"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  let out;
  try {
    out = film();
  } catch {
    out = film(); // a picture that did not load in time: once more
  }
  const { seconds } = JSON.parse(out.trim().split("\n").at(-1));
  const put = await fetch(upload, { method: "PUT", headers: { "Content-Type": "video/mp4", "x-upsert": "true" }, body: readFileSync("film.mp4") });
  if (!put.ok) throw new Error(`upload refused (${put.status}): ${(await put.text()).slice(0, 200)}`);
  await tell("done", { seconds });
  console.log(`Film ready: ${seconds} s`);
} catch (e) {
  await tell("failed", { error: String(e.message ?? e).split("\n")[0].slice(0, 400) });
  throw e;
}

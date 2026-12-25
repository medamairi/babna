/** Writes scripts/thumbs/gallery-list.json, the templates gallery.mjs photographs: npx tsx scripts/thumbs/list.ts */
import { writeFileSync } from "node:fs";
import { TEMPLATES } from "../../src/lib/templates";

/** Where the closed opening's object sits (css px on a 390x844 phone), when the middle of the screen is wrong. */
const COVER_CENTRE: Record<string, number> = {};
/** Templates whose cover needs longer to settle (films, text fading in). */
const COVER_WAIT: Record<string, number> = {};
/** Templates whose opening lasts longer than the ten seconds gallery.mjs waits for. */
const OPEN_WAIT: Record<string, number> = { SG43: 13000, SG44: 15000 };

const list = TEMPLATES.filter((t) => t.code.startsWith("SG")).map((t) => ({
  code: t.code,
  slug: t.slug,
  palettes: t.palettes.length,
  ...(COVER_CENTRE[t.code] && { coverCentre: COVER_CENTRE[t.code] }),
  ...(OPEN_WAIT[t.code] && { openWait: OPEN_WAIT[t.code] }),
  ...(COVER_WAIT[t.code] && { coverWait: COVER_WAIT[t.code] }),
}));
writeFileSync(new URL("./gallery-list.json", import.meta.url), JSON.stringify(list, null, 2) + "\n");
console.log(list.length, "templates");

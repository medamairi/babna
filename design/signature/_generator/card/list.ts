/** Writes palettes.json, the colours paper_cards.py uses: npx tsx design/signature/_generator/card/list.ts */
import { writeFileSync } from "node:fs";
import { isAvailable, TEMPLATES } from "../../../../src/lib/templates";

const out = Object.fromEntries(
  TEMPLATES.filter(isAvailable).map((t) => [
    t.code,
    t.palettes.map((_, i) => {
      const s = { ...t.signature!, ...t.signature!.variants?.[i - 1]?.colours };
      return { paper: s.paper, ribbon: s.ribbon, gold: s.gold, tone: s.tone ?? "light", brocade: s.brocade?.replace("/signature/", "") };
    }),
  ]),
);
writeFileSync(new URL("./palettes.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");

import type { InvitationContent } from "@/lib/content/schemas";
import { formatDate, pickText, type Locale } from "@/lib/i18n/config";
import { BISMILLAH } from "@/lib/verses";
import type { CardArt } from "./art";
import { CARD_HEIGHT, CARD_WIDTH, EYEBROW, namesOf, type CardLanguage } from "./layout";

/** Browser-only drawing of the printable gift card in the template's artwork (see art.ts). */

/** 3 mm at 300 dpi. */
const BLEED = 35.5;
const FULL_WIDTH = CARD_WIDTH + BLEED * 2;
const FULL_HEIGHT = CARD_HEIGHT + BLEED * 2;

type Role = "verse" | "kicker" | "hosts" | "message" | "names" | "date" | "place" | "divider";

export interface ArtLine {
  text: string;
  lang: Locale;
  role: Role;
}

/** A name never breaks in its middle. */
const whole = (name: string) => name.trim().replace(/\s+/g, "\u00a0");

/** "Les familles A et B" / "عائلتا A وB", or the single line of the other templates; the organiser of a conference. */
function hostsLine(c: InvitationContent, l: Locale): string {
  if (c.eventType === "conference") return c.organizer?.[l] ?? "";
  if (c.eventType !== "wedding" && c.eventType !== "engagement") return "";
  const a = c.familyA && whole(pickText(c.familyA, l));
  const b = c.familyB && whole(pickText(c.familyB, l));
  if (a && b) return l === "ar" ? `عائلتا ${a} و${b}` : `Les familles ${a} et ${b}`;
  if (a || b) return `${l === "ar" ? "عائلة" : "La famille"} ${a || b}`;
  return c.families?.[l] ?? "";
}

/**
 * The words in the order of a traditional card: bismillah, the families who invite, the couple, then the day, hour
 * and place of the main event (the last of the programme, as on the invitation's first screen).
 */
export function artLines(c: InvitationContent, lang: CardLanguage, bismillah: boolean): ArtLine[] {
  const couple = c.eventType === "wedding" || c.eventType === "engagement" ? c : undefined;
  const names = (l: Locale) =>
    couple
      ? `${whole(pickText(couple.partnerA, l))} ${l === "ar" ? "و" : "&\u00a0"}${whole(pickText(couple.partnerB, l))}`
      : namesOf(c, l);
  const locales: Locale[] = lang === "both" ? c.languages : [lang];
  const sorted = [...c.ceremonies].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const main = sorted[sorted.length - 1];
  const lines: ArtLine[] = [];
  if (couple && (couple.verse ? couple.verse !== "none" : bismillah)) lines.push({ role: "verse", lang: "ar", text: BISMILLAH });
  locales.forEach((l, i) => {
    const add = (role: Role, text: string | undefined) => text && lines.push({ role, lang: l, text });
    if (i) lines.push({ role: "divider", lang: l, text: "" });
    const hosts = hostsLine(c, l);
    const message = c.message?.[l];
    if (couple && hosts) {
      add("hosts", hosts);
      add("message", message);
      add("names", names(l));
    } else {
      add("hosts", hosts);
      add("kicker", EYEBROW[c.eventType][l]);
      add("names", names(l));
      add("message", message);
    }
    if (main)
      add(
        "date",
        formatDate(new Date(main.startsAt), l, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
          timeZone: main.timezone || "Africa/Tunis",
        }),
      );
  });
  const place = [main?.venueName, main?.address].filter(Boolean).join(", ");
  if (place) lines.push({ role: "place", lang: /[\u0600-\u06FF]/.test(place) ? "ar" : "fr", text: place });
  return lines;
}

/** Sizes in pixels at 300 dpi (50 px = 12 pt) before the stack is scaled to fill its box. */
const SIZE: Record<Exclude<Role, "divider">, { fr: number; ar: number }> = {
  verse: { fr: 58, ar: 58 },
  kicker: { fr: 54, ar: 54 },
  hosts: { fr: 58, ar: 58 },
  message: { fr: 50, ar: 52 },
  names: { fr: 158, ar: 116 },
  date: { fr: 50, ar: 52 },
  place: { fr: 50, ar: 52 },
};
const LINE_HEIGHT = { fr: 1.2, ar: 1.5 };
/** Space above a line, by role. */
const GAP: Record<Role, number> = { verse: 0, kicker: 34, hosts: 34, message: 4, names: 16, date: 26, place: 10, divider: 46 };

function setFont(ctx: CanvasRenderingContext2D, l: ArtLine, size: number, f: CardArt["fonts"]) {
  const names = l.role === "names";
  let family = l.lang === "ar" ? f.arText : f.frText;
  let weight = l.lang === "ar" ? 400 : 500;
  if (l.role === "verse") family = f.verse;
  else if (names) {
    family = l.lang === "ar" ? f.arDisplay : f.frDisplay;
    weight = l.lang === "ar" ? 700 : 400;
  } else if (l.role === "hosts") weight = l.lang === "ar" ? 700 : 600;
  else if ((l.role === "date" || l.role === "place") && l.lang === "fr") {
    family = f.frDate;
    weight = 400;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.direction = l.lang === "ar" ? "rtl" : "ltr";
}

/** Splits a text in as few lines as fit, then evens them out so that no word is left alone. */
function wrapEven(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const fill = (limit: number) => {
    const out: string[] = [];
    for (const w of text.split(/ +/)) {
      const last = out[out.length - 1];
      if (last !== undefined && ctx.measureText(`${last} ${w}`).width <= limit) out[out.length - 1] = `${last} ${w}`;
      else out.push(w);
    }
    return out;
  };
  let best = fill(max);
  const count = best.length;
  for (let limit = max * 0.95; count > 1 && limit > max * 0.4; limit *= 0.95) {
    const next = fill(limit);
    if (next.length > count) break;
    best = next;
  }
  return best;
}

interface Laid {
  text: string;
  line: ArtLine;
  size: number;
  y: number;
}

/** Stacks the lines at a given scale; `fits` is false when a word is wider or the stack taller than the box. */
function stack(ctx: CanvasRenderingContext2D, lines: ArtLine[], art: CardArt, scale: number, air = 0) {
  const [, , w, h] = art.text;
  const laid: Laid[] = [];
  let y = 0;
  let wide = false;
  lines.forEach((line, i) => {
    if (i) y += GAP[line.role] * scale + (line.role !== lines[i - 1].role ? air : 0);
    if (line.role === "divider") {
      laid.push({ text: "", line, size: 0, y });
      return;
    }
    const max = (i < 2 && art.topWidth) || (i >= lines.length - 2 && art.bottomWidth) || (line.role === "names" ? w * 0.92 : w);
    let size = SIZE[line.role][line.lang] * scale;
    setFont(ctx, line, size, art.fonts);
    let parts = [line.text];
    const width = ctx.measureText(line.text).width;
    if (width > max) {
      // Names, dates and places rather shrink a little than break
      const least = line.role === "message" || line.role === "hosts" ? 0.92 : line.role === "place" ? 0.85 : 0.7;
      if (max / width >= least) size *= max / width;
      else parts = wrapEven(ctx, line.text, max);
      if ((line.role === "names" || line.role === "hosts") && parts.length > 2) wide = true;
      setFont(ctx, line, size, art.fonts);
    }
    for (const text of parts) {
      if (ctx.measureText(text).width > max + 1) wide = true;
      const lh = size * (line.role === "verse" ? 1.7 : LINE_HEIGHT[line.lang]);
      laid.push({ text, line, size, y: y + lh * (line.lang === "ar" ? 0.68 : 0.78) });
      y += lh;
    }
  });
  return { laid, height: y, fits: !wide && y <= h };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error(`card image ${src}`));
    img.src = src;
  });
}

export async function drawArtCard(
  canvas: HTMLCanvasElement,
  content: InvitationContent,
  lang: CardLanguage,
  art: CardArt,
  opts: { watermark?: string; bleed?: boolean } = {},
) {
  const image = await loadImage(art.image);
  canvas.width = opts.bleed ? FULL_WIDTH : CARD_WIDTH;
  canvas.height = opts.bleed ? FULL_HEIGHT : CARD_HEIGHT;
  const ctx = canvas.getContext("2d")!;
  if (!opts.bleed) ctx.translate(-BLEED, -BLEED);
  ctx.drawImage(image, 0, 0, FULL_WIDTH, FULL_HEIGHT);

  const [bx, by, bw, bh] = art.text;
  const cx = bx + bw / 2;
  const lines = artLines(content, lang, art.bismillah);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  let scale = 1.55;
  let s = stack(ctx, lines, art, scale);
  while (!s.fits && scale > 0.4) s = stack(ctx, lines, art, (scale -= 0.02));
  // A short text (one language) breathes instead of huddling in the middle of the card
  const steps = lines.filter((l, i) => i && l.role !== lines[i - 1].role).length;
  const air = Math.min(70, Math.max(0, bh * 0.86 - s.height) / Math.max(1, steps));
  s = stack(ctx, lines, art, scale, air);
  const top = by + (bh - s.height) / 2;
  for (const l of s.laid) {
    const y = top + l.y;
    ctx.fillStyle = art.gold;
    if (l.line.role === "divider") {
      ctx.fillRect(cx - 210, y - 1.5, 175, 3);
      ctx.fillRect(cx + 35, y - 1.5, 175, 3);
      ctx.beginPath();
      ctx.moveTo(cx, y - 13);
      ctx.lineTo(cx + 13, y);
      ctx.lineTo(cx, y + 13);
      ctx.lineTo(cx - 13, y);
      ctx.fill();
      continue;
    }
    setFont(ctx, l.line, l.size, art.fonts);
    if (l.line.role !== "verse" && l.line.role !== "kicker") ctx.fillStyle = art.ink;
    ctx.fillText(l.text, cx, y);
  }

  if (opts.watermark) {
    ctx.translate(FULL_WIDTH / 2, FULL_HEIGHT / 2);
    ctx.rotate(-Math.PI / 5);
    ctx.font = `600 300px ${art.fonts.frText}`;
    ctx.direction = "ltr";
    ctx.fillStyle = art.ink;
    ctx.globalAlpha = 0.16;
    ctx.fillText(opts.watermark, 0, 0);
  }
}

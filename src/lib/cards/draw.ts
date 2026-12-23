import QRCode from "qrcode";
import { CARD_HEIGHT, CARD_WIDTH, type CardContent, type CardText } from "./layout";

/** Browser-only: draws the printable card on a canvas. One renderer for the preview, the PNG and the PDF. */
export interface CardFonts {
  display: string; // template Latin display font
  arabic: string; // template Arabic font
  body: string; // Latin body font
}

export interface CardColors {
  paper: string;
  wash: string;
  text: string;
  soft: string;
  accent: string;
  line: string;
}

const W = CARD_WIDTH;
const H = CARD_HEIGHT;

function font(ctx: CanvasRenderingContext2D, size: number, family: string, weight = 400) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]}…`;
    return kept;
  }
  return lines;
}

interface Run {
  t: CardText;
  size: number;
  weight?: number;
  color: string;
  display?: boolean;
  maxLines?: number;
  gap?: number;
}

// Text scale of the current pass (the card shrinks its text to fit) and whether the pass paints or only measures.
let SCALE = 1;
let PAINT = true;

function drawRun(ctx: CanvasRenderingContext2D, fonts: CardFonts, y: number, r: Run, maxWidth: number): number {
  const family = r.t.lang === "ar" ? fonts.arabic : r.display ? fonts.display : fonts.body;
  const size = Math.round((r.t.lang === "ar" && r.display ? r.size * 0.8 : r.size) * SCALE);
  font(ctx, size, family, r.weight);
  ctx.direction = r.t.lang === "ar" ? "rtl" : "ltr";
  ctx.fillStyle = r.color;
  const lh = Math.round(size * (r.t.lang === "ar" ? 1.45 : 1.22));
  for (const line of wrap(ctx, r.t.text, maxWidth, r.maxLines ?? 2)) {
    y += lh;
    if (PAINT) ctx.fillText(line, W / 2, y - Math.round(size * 0.25));
  }
  return y + Math.round((r.gap ?? 0) * SCALE);
}

function archPath(ctx: CanvasRenderingContext2D, cx: number, top: number, width: number, bottom: number) {
  const r = width / 2;
  ctx.beginPath();
  ctx.moveTo(cx - r, bottom);
  ctx.lineTo(cx - r, top + r);
  ctx.arc(cx, top + r, r, Math.PI, 0);
  ctx.lineTo(cx + r, bottom);
}

export async function drawCard(
  ctx: CanvasRenderingContext2D,
  c: CardContent,
  qrText: string,
  colors: CardColors,
  fonts: CardFonts,
  opts: { watermark?: string } = {},
) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Paper and a soft wash of the template's light colour from the top.
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, W, H);
  const wash = ctx.createLinearGradient(0, 0, 0, H * 0.55);
  wash.addColorStop(0, colors.wash);
  wash.addColorStop(1, colors.paper);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H * 0.55);
  ctx.globalAlpha = 1;

  // Thin inner frame.
  ctx.strokeStyle = colors.line;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(64, 64, W - 128, H - 128, 36);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Measure first, shrink the text until everything fits above the QR code, then paint.
  const qy = H - 820;
  let m = { archBottom: 0, end: 0 };
  for (SCALE = 1; SCALE > 0.55; SCALE -= 0.05) {
    PAINT = false;
    m = layout(ctx, c, colors, fonts, 0);
    if (m.end <= qy - 50) break;
  }
  PAINT = true;

  // The open arch (Babna's door), behind the names and the message.
  archPath(ctx, W / 2, 210, 1180, m.archBottom);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = colors.wash;
  ctx.fill();
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.globalAlpha = 1;
  layout(ctx, c, colors, fonts, m.archBottom);
  SCALE = 1;

  // QR code to the live link, drawn in the text colour.
  const qr = QRCode.create(qrText, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const size = 380;
  const cell = size / (n + 2);
  const qx = W / 2 - size / 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(qx - 24, qy - 24, size + 48, size + 48, 28);
  ctx.fill();
  ctx.strokeStyle = colors.line;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.text;
  for (let r = 0; r < n; r++)
    for (let col = 0; col < n; col++)
      if (qr.modules.get(r, col)) ctx.fillRect(qx + (col + 1) * cell, qy + (r + 1) * cell, Math.ceil(cell), Math.ceil(cell));

  let fy = qy + size + 40;
  SCALE = 1;
  for (const t of c.scanHint) fy = drawRun(ctx, fonts, fy, { t, size: 36, weight: 500, color: colors.text, maxLines: 1 }, 1320);
  drawRun(ctx, fonts, fy, { t: { text: c.url, lang: "fr" }, size: 34, color: colors.text, maxLines: 1 }, 1320);

  font(ctx, 28, fonts.body, 500);
  ctx.direction = "ltr";
  ctx.fillStyle = colors.text;
  ctx.globalAlpha = 0.6;
  ctx.fillText("babna · بابنا", W / 2, H - 100);
  ctx.globalAlpha = 1;

  if (opts.watermark) {
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-Math.PI / 7);
    font(ctx, 200, fonts.body, 700);
    ctx.fillStyle = colors.text;
    ctx.globalAlpha = 0.1;
    ctx.fillText(opts.watermark, 0, 0);
  }
  ctx.restore();
}

function layout(ctx: CanvasRenderingContext2D, c: CardContent, colors: CardColors, fonts: CardFonts, fixedArchBottom: number) {
  const wide = 1320;
  const narrow = 1020;
  let y = 400;
  for (const t of c.eyebrow) y = drawRun(ctx, fonts, y, { t, size: 44, weight: 500, color: colors.text, maxLines: 1 }, narrow);
  y += 30;
  for (const t of c.names) y = drawRun(ctx, fonts, y, { t, size: 150, color: colors.text, display: true, gap: 10 }, narrow);
  y += 20;
  for (const t of c.families) y = drawRun(ctx, fonts, y, { t, size: 42, color: colors.text, maxLines: 2 }, narrow);

  y += 40 * SCALE;
  for (const t of c.message) y = drawRun(ctx, fonts, y, { t, size: 44, color: colors.text, maxLines: 3, gap: 6 }, wide);
  const archBottom = Math.max(y + 50 * SCALE, 1000);
  y = archBottom;

  // Divider.
  y += 40 * SCALE;
  if (PAINT) {
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(W / 2, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(W / 2 - 190, y - 1.5, 140, 3);
    ctx.fillRect(W / 2 + 50, y - 1.5, 140, 3);
  }
  y += 20;

  for (const cer of c.ceremonies) {
    for (const t of cer.title) y = drawRun(ctx, fonts, y, { t, size: 50, weight: 600, color: colors.text, maxLines: 1 }, wide);
    y = drawRun(ctx, fonts, y, { t: cer.when, size: 40, color: colors.text, maxLines: 1 }, wide);
    y = drawRun(ctx, fonts, y, { t: { text: cer.venue, lang: "fr" }, size: 38, color: colors.text, maxLines: 1, gap: 36 }, wide);
  }

  return { archBottom: fixedArchBottom || archBottom, end: y };
}

/** Millimetres to PDF points. */
const MM = 72 / 25.4;

/**
 * A5 PDF with the card image on the full page (pdf-lib loaded only when asked). With `bleed`, the picture runs 3 mm
 * past the cut on every side: readers and home printers show the A5 card, print shops find the bleed.
 */
export async function cardPdf(canvas: HTMLCanvasElement, title: string, bleed = false): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const { A5_POINTS } = await import("./layout");
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setCreator("Babna");
  const jpg = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", 0.92));
  const img = await pdf.embedJpg(await jpg.arrayBuffer());
  const m = bleed ? 3 * MM : 0;
  const width = A5_POINTS.width + m * 2;
  const height = A5_POINTS.height + m * 2;
  const page = pdf.addPage([width, height]);
  page.drawImage(img, { x: 0, y: 0, width, height });
  if (bleed) {
    page.setBleedBox(0, 0, width, height);
    page.setTrimBox(m, m, A5_POINTS.width, A5_POINTS.height);
    page.setCropBox(m, m, A5_POINTS.width, A5_POINTS.height);
  }
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

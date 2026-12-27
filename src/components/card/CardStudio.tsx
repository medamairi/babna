"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { CardArt } from "@/lib/cards/art";
import { drawArtCard } from "@/lib/cards/art-draw";
import { cardPdf, drawCard } from "@/lib/cards/draw";
import { CARD_HEIGHT, CARD_WIDTH, cardColors, cardContent, type CardLanguage } from "@/lib/cards/layout";
import type { InvitationContent } from "@/lib/content/schemas";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Palette } from "@/lib/templates";

interface Props {
  content: InvitationContent;
  palette: Palette;
  /** CSS font-family values (var(--tf-…)) of the template fonts. */
  fontVars: { display: string; arabic: string; body: string };
  /** The template's own artwork ; without it, the plain card with a QR code. */
  art?: CardArt;
  url: string;
  fileName: string;
  t: Dictionary["card"];
  /** Draft or sample: watermark, no downloads. */
  watermark?: string;
  /** Show the share kit (copy link, WhatsApp, QR PNG). */
  share?: boolean;
  compact?: boolean;
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/**
 * Loads a font for the canvas by its first family only: next/font lists a local fallback (Arial) after it, and on a
 * phone without that font (Android) the whole load fails at once and the card was drawn in the wrong lettering.
 */
function loadFont(style: string, family: string, text: string) {
  return document.fonts.load(`${style} ${family.split(",")[0]}`, text).catch(() => null);
}

/** Canvas needs the real font names behind the CSS variables, and the fonts loaded before it draws. */
async function withRealFonts(art: CardArt, probe: HTMLElement): Promise<CardArt> {
  const own = probe.style.fontFamily;
  const fonts = Object.fromEntries(
    Object.entries(art.fonts).map(([k, v]) => {
      probe.style.fontFamily = v;
      return [k, getComputedStyle(probe).fontFamily];
    }),
  ) as unknown as CardArt["fonts"];
  probe.style.fontFamily = own;
  await Promise.all(
    (
      [
        ["100px", fonts.frDisplay, "Aé&"],
        ["700 100px", fonts.arDisplay, "بب"],
        ["500 50px", fonts.frText, "Aé"],
        ["600 50px", fonts.frText, "Aé"],
        ["50px", fonts.frDate, "Aé1"],
        ["50px", fonts.arText, "بب"],
        ["700 50px", fonts.arText, "بب"],
        ["50px", fonts.verse, "بب"],
      ] as const
    ).map(([style, family, text]) => loadFont(style, family, text)),
  );
  return { ...art, fonts };
}

export function CardStudio({ content, palette, fontVars, art, url, fileName, t, watermark, share, compact }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const probes = useRef<Record<"display" | "arabic" | "body", HTMLSpanElement | null>>({ display: null, arabic: null, body: null });
  const both = content.languages.length > 1;
  const [lang, setLang] = useState<CardLanguage>(both ? "both" : content.languages[0]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);


  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (art) {
        const drawn = await withRealFonts(art, probes.current.body!);
        if (cancelled || !canvas.current) return;
        await drawArtCard(canvas.current, content, lang, drawn, { watermark });
        if (!cancelled) setReady(true);
        return;
      }
      const families = {
        display: getComputedStyle(probes.current.display!).fontFamily,
        arabic: getComputedStyle(probes.current.arabic!).fontFamily,
        body: getComputedStyle(probes.current.body!).fontFamily,
      };
      await Promise.all(
        (
          [
            ["150px", families.display],
            ["60px", families.arabic],
            ["500 44px", families.body],
            ["600 50px", families.body],
          ] as const
        ).map(([style, family]) => loadFont(style, family, "Aa بب")),
      );
      if (cancelled || !canvas.current) return;
      const ctx = canvas.current.getContext("2d")!;
      await drawCard(ctx, cardContent(content, lang, url), url, cardColors(palette), families, { watermark });
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [content, lang, url, palette, art, watermark]);

  async function png() {
    canvas.current!.toBlob((b) => b && download(b, `${fileName}.png`), "image/png");
  }
  async function pdf() {
    setBusy(true);
    try {
      let page = canvas.current!;
      if (art) {
        // The print file carries 3 mm more of the artwork on each side, for the cut
        page = document.createElement("canvas");
        await drawArtCard(page, content, lang, await withRealFonts(art, probes.current.body!), { bleed: true });
      }
      download(await cardPdf(page, fileName, Boolean(art)), `${fileName}.pdf`);
    } finally {
      setBusy(false);
    }
  }
  async function qrPng() {
    const dataUrl = await QRCode.toDataURL(url, { width: 1024, margin: 2, color: { dark: cardColors(palette).text } });
    download(await (await fetch(dataUrl)).blob(), `${fileName}-qr.png`);
  }
  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const btn = "rounded-full border border-nuit/15 bg-surface px-4 py-2 text-sm font-medium hover:border-bleu disabled:opacity-50";
  return (
    <div className={compact ? "" : "grid gap-8 md:grid-cols-[minmax(0,420px)_1fr]"}>
      <div aria-hidden className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0">
        <span ref={(el) => void (probes.current.display = el)} style={{ fontFamily: fontVars.display }}>Aa</span>
        <span ref={(el) => void (probes.current.arabic = el)} style={{ fontFamily: fontVars.arabic }}>بب</span>
        <span ref={(el) => void (probes.current.body = el)} style={{ fontFamily: fontVars.body }}>Aa</span>
      </div>
      <canvas
        ref={canvas}
        width={CARD_WIDTH}
        height={CARD_HEIGHT}
        role="img"
        aria-label={t.alt}
        className={`w-full rounded-xl bg-surface shadow-xl shadow-nuit/10 transition-opacity ${ready ? "opacity-100" : "opacity-0"}`}
        style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}
      />
      {!compact && (
        <div className="space-y-6">
          {both && (
            <fieldset>
              <legend className="text-sm font-medium">{t.language}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["both", "fr", "ar"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    aria-pressed={lang === l}
                    className={`rounded-full px-4 py-2 text-sm ${lang === l ? "bg-nuit text-on-accent" : "border border-nuit/15 bg-surface"}`}
                  >
                    {t.languages[l]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {!watermark && (
            <div>
              <p className="text-sm font-medium">{t.download}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={pdf} disabled={!ready || busy}>
                  {t.pdf}
                </button>
                <button type="button" className={btn} onClick={png} disabled={!ready}>
                  {t.png}
                </button>
              </div>
              <p className="mt-2 text-xs text-nuit/60">{t.printHint}</p>
            </div>
          )}
          {share && !watermark && (
            <div>
              <p className="text-sm font-medium">{t.share}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={copy}>
                  {copied ? t.copied : t.copy}
                </button>
                <a className={btn} href={`https://wa.me/?text=${encodeURIComponent(`${t.whatsappText} ${url}`)}`} target="_blank" rel="noopener noreferrer">
                  {t.whatsapp}
                </a>
                <button type="button" className={btn} onClick={qrPng}>
                  {t.qr}
                </button>
              </div>
              <p dir="ltr" className="mt-3 break-all text-sm text-bleu">{url}</p>
            </div>
          )}
          {watermark && <p className="text-sm text-nuit/70">{t.afterPayment}</p>}
        </div>
      )}
    </div>
  );
}

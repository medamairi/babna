/**
 * Server stand-in for pdf-lib (next.config.ts aliases it here outside the browser). The printable card's PDF is
 * made in the host's browser only (`cardPdf`), but the lazy import still put pdf-lib and its
 * compressed standard fonts (~170 KiB gzip) in the Worker bundle, which the free plan caps at 3 MiB.
 */
export const PDFDocument = {
  create(): never {
    throw new Error("pdf-lib is browser-only in Babna");
  },
};

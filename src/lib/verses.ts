/**
 * Quran verses a host can place at the top of a wedding or engagement invitation (Signature templates).
 * Text: Uthmani script from the Noble Qur'an Encyclopedia (quranenc.com), via the npm package quran-json 3.1.2,
 * copied verbatim. Never edit these strings by hand. Shown with the Amiri Quran font; the reference uses
 * Western digits like every number on Babna.
 */
export const BISMILLAH = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";

export const VERSES = {
  "rum-21": {
    text: "وَمِنۡ ءَايَٰتِهِۦٓ أَنۡ خَلَقَ لَكُم مِّنۡ أَنفُسِكُمۡ أَزۡوَٰجٗا لِّتَسۡكُنُوٓاْ إِلَيۡهَا وَجَعَلَ بَيۡنَكُم مَّوَدَّةٗ وَرَحۡمَةًۚ إِنَّ فِي ذَٰلِكَ لَأٓيَٰتٖ لِّقَوۡمٖ يَتَفَكَّرُونَ",
    surah: { fr: "Ar-Rum", ar: "الروم" },
    ayah: 21,
  },
  "dhariyat-49": {
    text: "وَمِن كُلِّ شَيۡءٍ خَلَقۡنَا زَوۡجَيۡنِ لَعَلَّكُمۡ تَذَكَّرُونَ",
    surah: { fr: "Adh-Dhariyat", ar: "الذاريات" },
    ayah: 49,
  },
  "furqan-74": {
    text: "وَٱلَّذِينَ يَقُولُونَ رَبَّنَا هَبۡ لَنَا مِنۡ أَزۡوَٰجِنَا وَذُرِّيَّـٰتِنَا قُرَّةَ أَعۡيُنٖ وَٱجۡعَلۡنَا لِلۡمُتَّقِينَ إِمَامًا",
    surah: { fr: "Al-Furqan", ar: "الفرقان" },
    ayah: 74,
  },
  "naba-8": { text: "وَخَلَقۡنَٰكُمۡ أَزۡوَٰجٗا", surah: { fr: "An-Naba", ar: "النبأ" }, ayah: 8 },
} as const;

export type VerseKey = keyof typeof VERSES;
export const VERSE_KEYS = Object.keys(VERSES) as [VerseKey, ...VerseKey[]];

/** "Sourate Ar-Rum · verset 21" / "سورة الروم · الآية 21". */
export function verseReference(key: VerseKey, locale: "fr" | "ar"): string {
  const v = VERSES[key];
  return locale === "ar" ? `سورة ${v.surah.ar} · الآية ${v.ayah}` : `Sourate ${v.surah.fr} · verset ${v.ayah}`;
}

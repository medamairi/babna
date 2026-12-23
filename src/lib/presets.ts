import type { EventTypeKey } from "@/lib/content/schemas";

/**
 * Ready-made lines the host can pick in the editor (Dec 10 2026, after Far7a's darija presets): warm French and
 * Tunisian Arabic, filled in both languages at once and editable afterwards. Content, not UI: both languages
 * are always given, whatever the editor's language.
 */
export interface Preset {
  key: string;
  fr: string;
  ar: string;
}

export const MESSAGE_PRESETS: Partial<Record<EventTypeKey, Preset[]>> = {
  wedding: [
    {
      key: "classic",
      fr: "ont la joie de vous convier au mariage de leurs enfants",
      ar: "يتشرّفون بدعوتكم لحضور حفل زفاف أبنائهم",
    },
    {
      key: "warm",
      fr: "notre joie ne sera complète qu'avec vous : venez partager ce grand jour",
      ar: "فرحتنا ما تكملش من غيركم، نستناوكم باش نفرحو مع بعضنا",
    },
    {
      key: "henna",
      fr: "ont le plaisir de vous inviter à la soirée du henné de leur fille",
      ar: "يستدعيوكم لسهرة حنّة بنتهم، حضوركم يزيدها بهجة",
    },
    {
      key: "hammam",
      fr: "vous invitent au hammam de la mariée, entre femmes, dans la joie",
      ar: "تتشرّف العايلة بدعوتكم لحمّام العروسة، نتلمّو و نفرحو",
    },
  ],
  engagement: [
    {
      key: "classic",
      fr: "ont le plaisir de vous annoncer les fiançailles de leurs enfants",
      ar: "يسعدهم يعلموكم بخطوبة أولادهم و يستناو حضوركم",
    },
    {
      key: "warm",
      fr: "seraient heureux de vous compter parmi eux pour la lecture de la Fatiha",
      ar: "يسعدنا تكونو معانا في قراية الفاتحة",
    },
  ],
  birthday: [
    {
      key: "classic",
      fr: "fête son anniversaire et compte sur toi !",
      ar: "يحتفل بعيد ميلادو و يستنّاك!",
    },
  ],
};

export const DRESS_PRESETS: Preset[] = [
  { key: "evening", fr: "Tenue de soirée", ar: "لباس سهرة" },
  { key: "traditional", fr: "Tenue traditionnelle tunisienne bienvenue", ar: "اللباس التقليدي التونسي مرحّب به" },
  { key: "light", fr: "Couleurs claires : ivoire, beige, doré", ar: "ألوان فاتحة: عاجي، بيج، ذهبي" },
];

export const GIFT_PRESETS: Preset[] = [
  { key: "presence", fr: "Votre présence est notre plus beau cadeau.", ar: "حضوركم هو أحلى هدية لينا." },
  {
    key: "envelope",
    fr: "Une urne sera à votre disposition dans la salle.",
    ar: "سيكون في القاعة صندوق مخصّص للهدايا.",
  },
];

export const NOTICE_PRESETS: Preset[] = [
  {
    key: "noKids",
    fr: "Pour que chacun profite pleinement de la soirée, nous vous remercions de venir sans enfants.",
    ar: "باش الكل يتهنّى بالسهرة، نطلبو منكم ما تجيبوش الصغار. ربي يخلّيهوملكم.",
  },
  {
    key: "arrival",
    fr: "Merci d'arriver à l'heure : le cortège commence dès l'accueil des invités.",
    ar: "نرجوكم تجيو في الوقت، الزفّة تبدا كيف يكمل استقبال الضيوف.",
  },
  {
    key: "parking",
    fr: "Un parking gardé est à votre disposition devant la salle.",
    ar: "فمّا مأوى سيارات محروس قدّام القاعة.",
  },
  {
    key: "gift",
    fr: "Votre présence est notre plus beau cadeau.",
    ar: "حضوركم هو أحلى هدية لينا.",
  },
];

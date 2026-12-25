import type { Locale } from "@/lib/i18n/config";
import type { TemplateDefinition } from "./types";

/** Arabic names of the templates on offer (the registry holds the French ones). A new template needs a line here. */
const ARABIC_NAMES: Record<string, string> = {
  SG1: "ورود بيضاء",
  SG2: "ماغنوليا",
  SG3: "زهر البرتقال",
  SG4: "فاوانيا",
  SG5: "ياسمين",
  SG8: "أفق",
  SG9: "غالا",
  SG10: "زمرّد",
  SG11: "عنّابي",
  SG12: "وردة حمراء",
  SG13: "القصر",
  SG14: "سيدي بوسعيد",
  SG15: "جربة",
  SG16: "الصحراء",
  SG17: "الدار",
  SG20: "ليلة الحنّة",
  SG22: "علبة الخاتم",
  SG25: "مخمل",
  SG26: "إطار المتحف",
  SG27: "رخام وذهب",
  SG28: "الساحل الإيطالي",
  SG29: "خزف أزرق",
  SG30: "بوهيمي",
  SG31: "حديقة تحت الزجاج",
  SG32: "باب الورود",
  SG33: "مشربية",
  SG34: "بوابة الحديقة",
  SG35: "باب البالونات",
  SG36: "أطفئ الشموع",
  SG37: "رسالة في قارورة",
  SG38: "بروكار ذهبي",
  SG39: "شاطئ الصباح",
  SG40: "شاطئ الغروب",
  SG41: "شاطئ الليل",
  SG42: "ختم منتصف الليل",
  SG43: "غرزة القلب",
  SG44: "بخطّ القلم",
};

/** Name of a template in the visitor's language. */
export function templateName(t: Pick<TemplateDefinition, "code" | "name">, locale: Locale): string {
  return (locale === "ar" && ARABIC_NAMES[t.code]) || t.name;
}

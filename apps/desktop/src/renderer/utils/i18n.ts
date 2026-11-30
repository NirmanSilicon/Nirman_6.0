/**
 * Extensible localization module for DocuReady Desktop.
 * Supports English (en), Hindi (hi), and Odia (or) with clean fallback to English.
 */

export type SupportedLanguage = "en" | "hi" | "or";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "or", label: "Odia", nativeLabel: "ଓଡ଼ିଆ" },
];

const TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    "mode.single_document": "Single Document Check",
    "mode.grouped_documents": "Grouped Document Check",
    "mode.welfare_scheme": "Welfare Schemes Catalogue",
    "workflow.upload": "Upload",
    "workflow.identify": "Identify",
    "workflow.validate": "Validate",
    "workflow.review": "Review",
    "workflow.report": "Prepare Report",
    "status.PASS": "Pass",
    "status.FAIL": "Fail",
    "status.REVIEW": "Human Review",
    "status.UNCERTAIN": "Uncertain",
    "status.NOT_APPLICABLE": "Not Applicable",
    "intake.drop_hint": "Drag and drop PDF, PNG, JPG, or ZIP files here",
    "intake.clear_session": "Clear All Session Data",
    "intake.replace_doc": "Replace Document",
    "privacy.badge": "Local Processing · Ephemeral Workspace",
  },
  hi: {
    "mode.single_document": "एकल दस्तावेज़ जाँच",
    "mode.grouped_documents": "समूह दस्तावेज़ जाँच",
    "mode.welfare_scheme": "कल्याण योजना सूची",
    "workflow.upload": "अपलोड",
    "workflow.identify": "पहचान",
    "workflow.validate": "सत्यापन",
    "workflow.review": "समीक्षा",
    "workflow.report": "रिपोर्ट तैयार करें",
    "status.PASS": "उत्तीर्ण",
    "status.FAIL": "असफल",
    "status.REVIEW": "मानव समीक्षा",
    "status.UNCERTAIN": "अनिश्चित",
    "status.NOT_APPLICABLE": "लागू नहीं",
    "intake.drop_hint": "PDF, PNG, JPG या ZIP फ़ाइलें यहाँ खींचें और छोड़ें",
    "intake.clear_session": "सत्र डेटा साफ़ करें",
    "intake.replace_doc": "दस्तावेज़ बदलें",
    "privacy.badge": "स्थानीय प्रसंस्करण · अस्थायी कार्यक्षेत्र",
  },
  or: {
    "mode.single_document": "ଏକକ ଦସ୍ତାବିଜ୍ ଯାଞ୍ଚ",
    "mode.grouped_documents": "ଦଳଗତ ଦସ୍ତାବିଜ୍ ଯାଞ୍ଚ",
    "mode.welfare_scheme": "କଲ୍ୟାଣ ଯୋଜନା ତାଲିକା",
    "workflow.upload": "ଅପଲୋଡ୍",
    "workflow.identify": "ଚିହ୍ନଟ",
    "workflow.validate": "ଯାଞ୍ଚ",
    "workflow.review": "ସମୀକ୍ଷା",
    "workflow.report": "ରିପୋର୍ଟ ପ୍ରସ୍ତୁତ",
    "status.PASS": "ଉତ୍ତୀର୍ଣ୍ଣ",
    "status.FAIL": "ବିଫଳ",
    "status.REVIEW": "ମାନବ ସମୀକ୍ଷା",
    "status.UNCERTAIN": "ଅନିଶ୍ଚିତ",
    "status.NOT_APPLICABLE": "ପ୍ରଯୁଜ୍ୟ ନୁହେଁ",
    "intake.drop_hint": "PDF, PNG, JPG କିମ୍ବା ZIP ଫାଇଲ୍ ଏଠାରେ ଛାଡ଼ନ୍ତୁ",
    "intake.clear_session": "ସେସନ୍ ତଥ୍ୟ ସଫା କରନ୍ତୁ",
    "intake.replace_doc": "ଦସ୍ତାବିଜ୍ ବଦଳାନ୍ତୁ",
    "privacy.badge": "ସ୍ଥାନୀୟ ପ୍ରକ୍ରିୟାକରଣ · ଅସ୍ଥାୟୀ କାର୍ଯ୍ୟକ୍ଷେତ୍ର",
  },
};

export function registerLanguageTranslations(
  lang: string,
  entries: Record<string, string>
): void {
  const key = lang as SupportedLanguage;
  TRANSLATIONS[key] = { ...(TRANSLATIONS[key] || {}), ...entries };
}

export function t(key: string, lang: SupportedLanguage = "en"): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}

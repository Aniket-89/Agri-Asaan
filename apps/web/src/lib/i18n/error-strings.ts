import type { Locale } from "./config";

// Words for the error and "not found" pages. Kept apart from the main
// dictionaries because error pages are client components: importing the full
// English and Hindi dictionaries would add them to every page's download.
export type ErrorStrings = {
  errorTitle: string;
  errorText: string;
  retry: string;
  home: string;
  notFoundTitle: string;
  notFoundText: string;
  reference: string;
};

export const ERROR_STRINGS = {
  en: {
    errorTitle: "Something went wrong",
    errorText: "This page could not load just now. Try again, or go back to the home screen.",
    retry: "Try again",
    home: "Go to home",
    notFoundTitle: "Page not found",
    notFoundText:
      "This page does not exist or has moved. Check the link, or go back to the home screen.",
    reference: "Reference: {digest}",
  },
  hi: {
    errorTitle: "कुछ गड़बड़ हो गई",
    errorText: "यह पेज अभी लोड नहीं हो सका। फिर से कोशिश करें, या होम पर वापस जाएँ।",
    retry: "फिर से कोशिश करें",
    home: "होम पर जाएँ",
    notFoundTitle: "पेज नहीं मिला",
    notFoundText: "यह पेज मौजूद नहीं है या कहीं और चला गया है। लिंक जाँचें, या होम पर वापस जाएँ।",
    reference: "संदर्भ: {digest}",
  },
} satisfies Record<Locale, ErrorStrings>;

export function errorStringsFor(lang: unknown): { locale: Locale; strings: ErrorStrings } {
  const locale: Locale = lang === "hi" ? "hi" : "en";
  return { locale, strings: ERROR_STRINGS[locale] };
}

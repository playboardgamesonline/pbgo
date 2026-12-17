import type { LegalLocale } from "@/lib/legal-pages"

// The words of the frame of a legal page (`LegalView`), in each language its texts are written in (`LEGAL_LOCALES`). The texts themselves are `lib/legal/`, and the titles of the three pages are
// the footer's (`CHROME_TEXTS[locale].legal`), so that a page is named the same in its footer and in its head.

export type LegalWords = {
  /** The label of the side menu that lists the three pages. */
  legal: string
  /** The label of the list of the sections of the page. */
  onThisPage: string
  /** Before the day the text last changed: "Last updated 17 December 2026". */
  updated: string
  /** The title of the few lines at the top of a page that say the essentials. */
  /** The line of a text that the owner has not validated yet. */
  draft: string
  /** The way of writing a day: the language's own. */
  dateLocale: string
}

export const LEGAL_WORDS: Record<LegalLocale, LegalWords> = {
  en: { legal: "Legal", onThisPage: "On this page", updated: "Last updated", draft: "Draft: this text may still change.", dateLocale: "en-GB" },
  fr: { legal: "Informations légales", onThisPage: "Sur cette page", updated: "Dernière mise à jour le", draft: "Brouillon : ce texte peut encore changer.", dateLocale: "fr-FR" },
  es: { legal: "Información legal", onThisPage: "En esta página", updated: "Última actualización:", draft: "Borrador: este texto aún puede cambiar.", dateLocale: "es-ES" },
  de: { legal: "Rechtliches", onThisPage: "Auf dieser Seite", updated: "Zuletzt aktualisiert:", draft: "Entwurf: Dieser Text kann sich noch ändern.", dateLocale: "de-DE" },
  zh: { legal: "法律信息", onThisPage: "本页内容", updated: "最后更新：", draft: "草稿：本文仍可能更改。", dateLocale: "zh-CN" },
  ja: { legal: "法的情報", onThisPage: "このページの内容", updated: "最終更新：", draft: "下書き：この文章は今後変更される可能性があります。", dateLocale: "ja-JP" },
  ru: { legal: "Правовая информация", onThisPage: "На этой странице", updated: "Последнее обновление:", draft: "Черновик: этот текст ещё может измениться.", dateLocale: "ru-RU" },
  ar: { legal: "معلومات قانونية", onThisPage: "في هذه الصفحة", updated: "آخر تحديث:", draft: "مسودة: قد يتغيّر هذا النص.", dateLocale: "ar" },
  bn: { legal: "আইনি তথ্য", onThisPage: "এই পেজে", updated: "সর্বশেষ হালনাগাদ:", draft: "খসড়া: এই লেখা এখনো বদলাতে পারে।", dateLocale: "bn-BD" },
  hi: { legal: "क़ानूनी जानकारी", onThisPage: "इस पेज पर", updated: "अंतिम अपडेट:", draft: "मसौदा: यह टेक्स्ट अभी बदल सकता है।", dateLocale: "hi-IN" },
  pt: { legal: "Informações legais", onThisPage: "Nesta página", updated: "Última atualização:", draft: "Rascunho: este texto ainda pode mudar.", dateLocale: "pt-BR" },
  ko: { legal: "법적 정보", onThisPage: "이 페이지의 내용", updated: "최종 업데이트:", draft: "초안: 이 내용은 아직 바뀔 수 있습니다.", dateLocale: "ko-KR" },
}

/** The day a text last changed, in the language of the page: "17 December 2026", "17 décembre 2026". */
export const legalDate = (iso: string, locale: LegalLocale) =>
  new Intl.DateTimeFormat(LEGAL_WORDS[locale].dateLocale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`))

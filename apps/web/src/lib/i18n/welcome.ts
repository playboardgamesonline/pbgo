import type { SiteLocale } from "./locales"

// The words of the first page of a new account (`/me/welcome`, `WelcomeForm`) in each language of the hub. Its other fields have the words of the Edit profile window (`EDIT_PROFILE_TEXTS`), and its button those of a game's page.

export type WelcomeTexts = {
  /** The title of the page, over the picture, and the name of its tab. */
  title: string
}

export const WELCOME_TEXTS: Record<SiteLocale, WelcomeTexts> = {
  en: {
    title: "Take your seat at the table",
  },
  fr: {
    title: "Installe-toi à la table",
  },
  es: {
    title: "Toma asiento en la mesa",
  },
  de: {
    title: "Setz dich an den Tisch",
  },
  zh: {
    title: "入座吧",
  },
  ja: {
    title: "テーブルにつこう",
  },
  ru: {
    title: "Займи место за столом",
  },
  ar: {
    title: "خذ مكانك على الطاولة",
  },
  bn: {
    title: "টেবিলে তোমার জায়গা নাও",
  },
  hi: {
    title: "टेबल पर अपनी जगह लो",
  },
  pt: {
    title: "Sente-se à mesa",
  },
  ko: {
    title: "테이블에 앉아요",
  },
}

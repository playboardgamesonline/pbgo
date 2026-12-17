import type { LegalDoc } from "@/components/legal-text"
import type { LegalDocId, LegalLocale } from "@/lib/legal-pages"
import { PRIVACY_EN } from "./privacy.en"
import { PRIVACY_FR } from "./privacy.fr"
import { TERMS_EN } from "./terms.en"
import { TERMS_FR } from "./terms.fr"
import { PRIVACY_AR, TERMS_AR } from "./words.ar"
import { PRIVACY_BN, TERMS_BN } from "./words.bn"
import { PRIVACY_DE, TERMS_DE } from "./words.de"
import { PRIVACY_ES, TERMS_ES } from "./words.es"
import { PRIVACY_HI, TERMS_HI } from "./words.hi"
import { PRIVACY_JA, TERMS_JA } from "./words.ja"
import { PRIVACY_KO, TERMS_KO } from "./words.ko"
import { PRIVACY_PT, TERMS_PT } from "./words.pt"
import { PRIVACY_RU, TERMS_RU } from "./words.ru"
import { PRIVACY_ZH, TERMS_ZH } from "./words.zh"

/** The texts of the legal pages, in each language they are written in (`LEGAL_LOCALES`). */
export const LEGAL_TEXTS: Record<LegalDocId, Record<LegalLocale, LegalDoc>> = {
  privacy: { en: PRIVACY_EN, fr: PRIVACY_FR, es: PRIVACY_ES, de: PRIVACY_DE, zh: PRIVACY_ZH, ja: PRIVACY_JA, ru: PRIVACY_RU, ar: PRIVACY_AR, bn: PRIVACY_BN, hi: PRIVACY_HI, pt: PRIVACY_PT, ko: PRIVACY_KO },
  terms: { en: TERMS_EN, fr: TERMS_FR, es: TERMS_ES, de: TERMS_DE, zh: TERMS_ZH, ja: TERMS_JA, ru: TERMS_RU, ar: TERMS_AR, bn: TERMS_BN, hi: TERMS_HI, pt: TERMS_PT, ko: TERMS_KO },
}

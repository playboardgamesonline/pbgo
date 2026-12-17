import type { LegalDoc } from "@/components/legal-text"
import type { LegalDocId, LegalLocale } from "@/lib/legal-pages"
import { COOKIES_EN } from "./cookies.en"
import { COOKIES_FR } from "./cookies.fr"
import { PRIVACY_EN } from "./privacy.en"
import { PRIVACY_FR } from "./privacy.fr"
import { TERMS_EN } from "./terms.en"
import { TERMS_FR } from "./terms.fr"

/** The texts of the three legal pages, in each language they are written in (`LEGAL_LOCALES`). */
export const LEGAL_TEXTS: Record<LegalDocId, Record<LegalLocale, LegalDoc>> = {
  privacy: { en: PRIVACY_EN, fr: PRIVACY_FR },
  cookies: { en: COOKIES_EN, fr: COOKIES_FR },
  terms: { en: TERMS_EN, fr: TERMS_FR },
}

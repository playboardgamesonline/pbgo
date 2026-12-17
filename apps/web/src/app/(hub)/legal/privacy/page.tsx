import { LegalView, legalMetadata } from "@/components/legal-page"

// The page in English; the other languages it is written in are `(hub)/intl/[lang]/legal/[doc]`. What it says: `lib/legal/privacy.en.tsx`
export const metadata = legalMetadata("privacy", "en")

export default function PrivacyPolicy() {
  return <LegalView doc="privacy" locale="en" />
}

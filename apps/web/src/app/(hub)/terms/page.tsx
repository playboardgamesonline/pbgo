import { LegalView, legalMetadata } from "@/components/legal-page"

// The page in English; the other languages it is written in are `(hub)/intl/[lang]/terms`. What it says: `lib/legal/terms.en.tsx`
export const metadata = legalMetadata("terms", "en")

export default function TermsOfService() {
  return <LegalView doc="terms" locale="en" />
}

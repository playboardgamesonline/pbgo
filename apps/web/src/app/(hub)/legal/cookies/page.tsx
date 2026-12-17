import { LegalView, legalMetadata } from "@/components/legal-page"

// The page in English; the other languages it is written in are `(hub)/intl/[lang]/legal/[doc]`. What it says: `lib/legal/cookies.en.tsx`
export const metadata = legalMetadata("cookies", "en")

export default function CookiePolicy() {
  return <LegalView doc="cookies" locale="en" />
}

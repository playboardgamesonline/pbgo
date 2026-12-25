"use client"

import Link from "next/link"
import { useAuthTexts, useChromeTexts } from "@/lib/i18n/site-locale"

/**
 * The line under the sign-in and the sign-up that says that going on accepts the Terms of Use and the Privacy Policy, each a link to its page, in the page's language, in the words of the visitor ("I accept"), and, where an account is made (`age`), that they confirm being old enough.
 */
export function AcceptTerms({ age = false }: { age?: boolean }) {
  const words = useAuthTexts()
  const [before, between, after] = words.accept
  const { legal } = useChromeTexts()
  return (
    <>
      {before}
      <Link href="/terms" className="underline underline-offset-4">
        {legal.termsOfUse}
      </Link>
      {between}
      <Link href="/privacy" className="underline underline-offset-4">
        {legal.privacyPolicy}
      </Link>
      {age ? words.signUp.age : after}
    </>
  )
}

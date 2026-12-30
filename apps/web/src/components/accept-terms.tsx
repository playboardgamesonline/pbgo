"use client"

import { HoverLink as Link } from "@/components/hover-link"
import { useAuthTexts, useChromeTexts } from "@/lib/i18n/site-locale"

/**
 * The line at the foot of the login, and of the window that offers an account at a table, that says that going on accepts the Terms of Use and the Privacy Policy, each a link to its page, in the page's language and in the words of the visitor ("I accept"), and that they confirm being old enough: the same step makes an account.
 */
export function AcceptTerms() {
  const words = useAuthTexts()
  const [before, between] = words.accept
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
      {words.login.age}
    </>
  )
}

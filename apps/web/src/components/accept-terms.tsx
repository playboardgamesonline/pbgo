"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { useAuthTexts, useChromeTexts } from "@/lib/i18n/site-locale"

/**
 * The line under the sign-in and the sign-up that says that going on accepts the Terms of Service and the Privacy Policy, each a link to its page (in English: the legal pages have no other language yet),
 * in the page's language, then what `children` adds (the sign-up's minimum age).
 */
export function AcceptTerms({ flow, children }: { flow: "signIn" | "signUp"; children?: ReactNode }) {
  const [before, between, after] = useAuthTexts().accept[flow]
  const { legal } = useChromeTexts()
  return (
    <>
      {before}
      <Link href="/terms" className="underline underline-offset-4">
        {legal.termsOfService}
      </Link>
      {between}
      <Link href="/privacy" className="underline underline-offset-4">
        {legal.privacyPolicy}
      </Link>
      {after}
      {children}
    </>
  )
}

import type { Metadata } from "next"
import { SignupView } from "@/components/signup-view"
import { AUTH_TEXTS } from "@/lib/i18n/auth"
import { localizedPath } from "@/lib/i18n/locales"
import { localeOfParams } from "@/lib/i18n/params"

// The sign-up in another language (`/fr/signup`…): the same page as `/signup` (`SignupView`), per request and out of the search engines like it.

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/signup">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return { title: AUTH_TEXTS[locale].signUp.metaTitle, robots: { index: false, follow: false }, alternates: { canonical: localizedPath("/signup", locale) } }
}

export default async function LocalizedSignupPage({ params, searchParams }: PageProps<"/intl/[lang]/signup">) {
  const [locale, { next, error }] = await Promise.all([localeOfParams(params), searchParams])
  return <SignupView next={typeof next === "string" ? next : undefined} error={typeof error === "string" ? error : undefined} locale={locale} />
}

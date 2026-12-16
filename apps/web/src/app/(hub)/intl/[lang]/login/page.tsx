import type { Metadata } from "next"
import { LoginView } from "@/components/login-view"
import { AUTH_TEXTS } from "@/lib/i18n/auth"
import { localizedPath } from "@/lib/i18n/locales"
import { localeOfParams } from "@/lib/i18n/params"

// The sign-in in another language (`/fr/login`…): the same page as `/login` (`LoginView`), per request and out of the search engines like it.

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/login">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return { title: AUTH_TEXTS[locale].signIn.metaTitle, robots: { index: false, follow: false }, alternates: { canonical: localizedPath("/login", locale) } }
}

export default async function LocalizedLoginPage({ params, searchParams }: PageProps<"/intl/[lang]/login">) {
  const [locale, { next, error }] = await Promise.all([localeOfParams(params), searchParams])
  return <LoginView next={typeof next === "string" ? next : undefined} error={typeof error === "string" ? error : undefined} locale={locale} />
}

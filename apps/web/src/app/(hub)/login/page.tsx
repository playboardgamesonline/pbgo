import type { Metadata } from "next"
import { LoginView } from "@/components/login-view"
import { AUTH_TEXTS } from "@/lib/i18n/auth"

export const metadata: Metadata = {
  title: AUTH_TEXTS.en.login.name,
  robots: { index: false, follow: false },
  alternates: { canonical: "/login" },
}

/** The login in English (`LoginView`; `/fr/login`… is `intl/[lang]/login`). `?next=` is the page to go back to, `?error=` what went wrong before the visitor came back (`LoginProblem`). */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  return <LoginView next={next} error={error} locale="en" />
}

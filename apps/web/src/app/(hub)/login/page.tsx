import type { Metadata } from "next"
import { LoginView } from "@/components/login-view"

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
  alternates: { canonical: "/login" },
}

/** The sign-in in English (`LoginView`; `/fr/login`… is `intl/[lang]/login`). `?next=` is the page to go back to, `?error=` a sign-in that did not work or a closed account. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  return <LoginView next={next} error={error} locale="en" />
}

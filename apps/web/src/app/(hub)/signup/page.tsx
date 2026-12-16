import type { Metadata } from "next"
import { SignupView } from "@/components/signup-view"

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
  alternates: { canonical: "/signup" },
}

/** The sign-up in English (`SignupView`; `/fr/signup`… is `intl/[lang]/signup`). `?next=` is the page to go back to, `?error=confirm` a link of the e-mail that did not work. */
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  return <SignupView next={next} error={error} locale="en" />
}

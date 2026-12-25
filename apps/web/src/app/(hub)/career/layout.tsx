import type { ReactNode } from "react"
import { requireAccount } from "@pbgo/accounts/server"
import { MemberLocale } from "@/lib/i18n/member-locale"

export { generateMetadata } from "../me/layout"

/** The frame of the member's career, a page of their account with an address of its own: a visitor who is not signed in is sent to the sign-in and comes back to it (the proxy does it first), and its words are in the language the member picked, as under `/me`. */
export default async function CareerLayout({ children }: Readonly<{ children: ReactNode }>) {
  await requireAccount("/career")
  return <MemberLocale>{children}</MemberLocale>
}

import type { ReactNode } from "react"
import { MemberSpace } from "@/components/member-space"

/** What is drawn over the page the member is on under `/me`: their space on a phone (`MemberSpace`), with their profile and their settings, and the window of the settings on a wider screen. */
export default function MemberOverlayLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <MemberSpace>{children}</MemberSpace>
}

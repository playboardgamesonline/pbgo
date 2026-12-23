import type { ReactNode } from "react"
import { CreateSheet } from "@/components/create-sheet"

/** The sheet that opens a table, over the page the visitor is on, when a link of the site leads to `/game/<slug>/new`: it comes up at the press, and what it holds follows (`loading.tsx`). */
export default function CreateSheetLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <CreateSheet over>{children}</CreateSheet>
}

import type { ReactNode } from "react"
import { CreateSheet } from "@/components/create-sheet"
import { localeOfParams } from "@/lib/i18n/params"
import { SiteLocaleProvider } from "@/lib/i18n/site-locale"

/** The sheet that opens a table in another language, over the page the visitor is on, when a link of the site leads to `/fr/game/<slug>/new`. The slot is outside the pages of that language, so it gives the language to what it draws itself. */
export default async function TranslatedCreateSheetLayout({ children, params }: Readonly<{ children: ReactNode; params: Promise<{ lang: string }> }>) {
  return (
    <SiteLocaleProvider locale={await localeOfParams(params)}>
      <CreateSheet over>{children}</CreateSheet>
    </SiteLocaleProvider>
  )
}

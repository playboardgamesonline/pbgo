import type { Metadata } from "next"
import { TablesView } from "@/components/tables-view"

// The tables are read per request: they come and go by the minute. The page stays out of the search engines, as a list of tables that are gone by the time it is found has nothing to say to them
export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Tables", alternates: { canonical: "/tables" }, robots: { index: false } }

/** The Tables tab in English (`TablesView`; `/fr/tables`… is `intl/[lang]/tables`). */
export default function TablesPage() {
  return <TablesView locale="en" />
}

import type { Metadata } from "next"
import { TournamentsView } from "@/components/tournaments-view"

// Nothing to list yet: it stays out of the search engines until it has something to say
export const metadata: Metadata = { title: "Tournaments", alternates: { canonical: "/tournaments" }, robots: { index: false } }

export default function TournamentsPage() {
  return <TournamentsView locale="en" />
}

import type { Metadata } from "next"
import { SHELF_PAGES, SHELVES } from "@pbgo/catalog/shelves"
import { shelfMetadata, ShelfView } from "@/components/shelf-view"

// The page of a shelf of the home in English, `/games/<theme>`: the page itself is `ShelfView`, written once for every language (`/fr/games/<theme>`: `app/(hub)/intl/[lang]/games/[theme]`).
// Static, rebuilt with the catalog every ten minutes, like `/games`.

export const revalidate = 600
export const dynamicParams = false

export function generateStaticParams() {
  return SHELVES.map((id) => ({ theme: SHELF_PAGES[id].slug }))
}

export async function generateMetadata({ params }: PageProps<"/games/[theme]">): Promise<Metadata> {
  return shelfMetadata((await params).theme, "en")
}

export default async function ShelfPage({ params }: PageProps<"/games/[theme]">) {
  return <ShelfView theme={(await params).theme} locale="en" />
}

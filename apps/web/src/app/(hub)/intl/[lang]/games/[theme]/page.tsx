import type { Metadata } from "next"
import { SHELF_PAGES, SHELVES } from "@pbgo/catalog/shelves"
import { shelfMetadata, ShelfView } from "@/components/shelf-view"
import { localeOfParams } from "@/lib/i18n/params"

// The page of a shelf of the home in another language (`/fr/games/cooperative`…): the same page as `/games/<theme>` (`ShelfView`), its slug kept in English.

export const revalidate = 600
export const dynamicParams = false

export function generateStaticParams() {
  return SHELVES.map((id) => ({ theme: SHELF_PAGES[id].slug }))
}

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/games/[theme]">): Promise<Metadata> {
  return shelfMetadata((await params).theme, await localeOfParams(params))
}

export default async function LocalizedShelfPage({ params }: PageProps<"/intl/[lang]/games/[theme]">) {
  return <ShelfView theme={(await params).theme} locale={await localeOfParams(params)} />
}

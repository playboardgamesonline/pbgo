import type { Metadata } from "next"
import { SharedGameView, sharedGameMetadata } from "@/components/shared-game-view"
import { localeOfParams } from "@/lib/i18n/params"

// A shared game in another language (`/fr/share/<slug>/<id>`…): the English one is `(hub)/share/[slug]/[id]/page.tsx`

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/share/[slug]/[id]">): Promise<Metadata> {
  const { slug, id } = await params
  return sharedGameMetadata(slug, id, await localeOfParams(params))
}

export default async function SharedGamePage({ params }: PageProps<"/intl/[lang]/share/[slug]/[id]">) {
  const { slug, id } = await params
  return <SharedGameView slug={slug} id={id} locale={await localeOfParams(params)} />
}

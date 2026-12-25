import type { Metadata } from "next"
import { SharedGameView, sharedGameMetadata } from "@/components/shared-game-view"

export function generateMetadata({ params }: PageProps<"/share/[slug]/[id]">): Promise<Metadata> {
  return params.then(({ slug, id }) => sharedGameMetadata(slug, id, "en"))
}

/** `/share/<slug>/<id>`: a finished game that a player shared, where the link of their post leads (each other language: `(hub)/intl/[lang]/share/[slug]/[id]`). For 30 days, never indexed. */
export default async function SharedGamePage({ params }: PageProps<"/share/[slug]/[id]">) {
  const { slug, id } = await params
  return <SharedGameView slug={slug} id={id} locale="en" />
}

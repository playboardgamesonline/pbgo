import "server-only"
import { pictureUrl } from "@pbgo/catalog"
import { getCatalog } from "@pbgo/catalog/server"
import { linkPreview } from "@pbgo/core/server/link-preview"

/**
 * The preview of the links to a game (`@pbgo/core/server/link-preview`), made from its cover in the platform's Sanity project. Null for a game that the catalog does not list or that has no cover, and when the cover cannot be had.
 */
export async function gamePreview(slug: string): Promise<Buffer | null> {
  const { entries } = await getCatalog()
  const entry = entries.find((each) => each.slug === slug)
  const cover = entry && pictureUrl(entry.game, "cover")
  if (!cover) return null
  try {
    const response = await fetch(cover, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await linkPreview(new Uint8Array(await response.arrayBuffer()), entry.game.coverFocus)
  } catch (error) {
    console.error("The preview of the game could not be made", slug, error)
    return null
  }
}

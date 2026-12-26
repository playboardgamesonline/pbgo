import "server-only"
import { ROLE_KEYS, type RoleKey } from "@the-werewolves-of-millers-hollow/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { getCatalog } from "./catalog"

const isRole = (key: string | null | undefined): key is RoleKey => key != null && (ROLE_KEYS as readonly string[]).includes(key)

/**
 * The catalog given to the board: the face of each character and the back of the cards, from the game's Sanity project. A picture it does not have is `null` and the board shows a stand-in that names what is missing. A character whose key is not one the
 * engine knows is left out.
 */
export async function getClientCatalog({ game: module, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as they are: a canvas that paints a picture must not depend on the format the image CDN would pick for the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, roles } = await getCatalog(sanity)
    const faces = { ...MISSING_CATALOG.faces }
    for (const role of roles) if (isRole(role.key)) faces[role.key] = url(role.image)
    return { faces, backUrl: url(game?.cardBack) }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}

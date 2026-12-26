import "server-only"
import { ROLE_KEYS, type RoleKey } from "@the-werewolves-of-millers-hollow/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { translate } from "@pbgo/core/lib/i18n"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { getCatalog } from "./catalog"

const isRole = (key: string | null | undefined): key is RoleKey => key != null && (ROLE_KEYS as readonly string[]).includes(key)

/**
 * The catalog given to the board: the face, the name and the effect of each character and the back of the cards, from the game's Sanity project. A picture it does not have is `null` and the board shows a stand-in that names what is missing. A character whose key is not one the
 * engine knows is left out.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as they are: a canvas that paints a picture must not depend on the format the image CDN would pick for the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, roles } = await getCatalog(sanity)
    const faces = { ...MISSING_CATALOG.faces }
    const hints = { ...MISSING_CATALOG.hints }
    for (const role of roles) {
      if (!isRole(role.key)) continue
      faces[role.key] = url(role.image)
      const title = translate(role.name, locale)?.trim()
      const text = translate(role.effect, locale)?.trim()
      hints[role.key] = title && text ? { title, text } : null
    }
    return { faces, backUrl: url(game?.cardBack), motifUrl: url(game?.tableMotif), hints }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}

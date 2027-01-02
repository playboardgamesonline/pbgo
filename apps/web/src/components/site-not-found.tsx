import type { Metadata } from "next"
import { NotFoundMessage } from "@/components/not-found-message"
import { SITE_NAME } from "@/site"

export const siteNotFoundMetadata: Metadata = { title: `Page not found · ${SITE_NAME}`, robots: { index: false, follow: false } }

/**
 * The 404 of the site, in the platform's look and the visitor's language (`NotFoundMessage`). Rendered by `app/global-not-found.tsx` (URLs that match no route) and, for a
 * slug that is not a game, by `app/[game]/not-found.tsx` (through `site-not-found-page.tsx`), with no navbar, and by `app/(hub)/not-found.tsx` under the one of the hub (`bar`).
 */
export function SiteNotFound({ bar = false }: { bar?: boolean }) {
  return <NotFoundMessage bar={bar} />
}

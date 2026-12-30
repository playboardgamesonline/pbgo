/** Public origin of the site (hub and games): `NEXT_PUBLIC_SITE_URL`, else the production domain. No trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://playboardgamesonline.app").replace(/\/+$/, "")

/** Path of a game's page on the hub: `/game/<slug>`. A game has no home of its own: `/<slug>` shows it. */
export const gamePath = (slug: string) => `/game/${slug}`

/** What the address of a game's page ends with when the page is to look for a table by itself, as a press of its Play button does */
export const SEARCH_HASH = "#play"

/** Path of a game's page that starts looking for a table as it opens: where a player whose others have all left goes on to. */
export const searchPath = (slug: string) => `${gamePath(slug)}${SEARCH_HASH}`

/** Path of the hub's page of a table that waits for players: `/game/<slug>/<code>`, where the table's invitation link `/<slug>/game/<code>` leads. */
export const tablePath = (slug: string, code: string) => `/game/${slug}/${code}`

/**
 * Where a player is taken once they sit at a table: the lobby, `/game/<slug>/<code>`, while the table waits, and its board, `/<slug>/game/<code>`, as soon as it has begun (the join that takes the last seat begins a table: `status` is then `starting`).
 * The one place that says it, for the Join button of every list of tables and for the plus of a free seat.
 */
export const seatedPath = (slug: string, code: string, status: string) => (status === "lobby" ? tablePath(slug, code) : `/${slug}/game/${code}`)

/**
 * Where a player goes on to once their game is over, from the "Continue" of the end screen: a member's home, `/play`, and a guest's the public home, `/` (a guest has no home of their own, and `/play` would send them there). The one place that says
 * where a finished game leads, so that it can lead somewhere else (the group a player is in) without the screen changing.
 */
export const continuePath = (member: boolean) => (member ? "/play" : "/")

/** Absolute URL of a game: its page on the hub, `<SITE_URL>/game/<slug>`. */
export const gameUrl = (slug: string) => `${SITE_URL}${gamePath(slug)}`

/** Id of the share image (`generateImageMetadata` of `app/[game]/opengraph-image.tsx`), so its URL is known. */
export const SHARE_IMAGE_ID = "share"

/** Path of a game's share image: `/<slug>/opengraph-image/share`. */
export const shareImagePath = (slug: string) => `/${slug}/opengraph-image/${SHARE_IMAGE_ID}`

/** Absolute URL of a game's share image. */
export const shareImageUrl = (slug: string) => `${SITE_URL}${shareImagePath(slug)}`

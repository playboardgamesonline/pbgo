import type { MetadataRoute } from "next"
import { PREFIXED_LOCALES } from "@/lib/i18n/locales"
import { SITE_URL } from "@/site"

/**
 * robots.txt of playboardgamesonline.app (hub and games). The games' API, the gamemaster, previews and tables are never
 * crawled, nor is `/ingest/`, the analytics proxy, nor the sign-in, the sign-up and the pages of an account (`/login`, `/signup`, `/logout`, `/auth/`, `/me`, `/settings`, the settings' alias over a game's screen) nor the member's career (`/career`) and home (`/play`, that address alone and not what starts with it, where a signed-in visitor is sent from `/`) nor the public profiles (`/player/`, PLT-39). The one door left open in `/api/` is `/api/catalog/`, the icons of the games and of
 * their publishers, and the old addresses of the games' pictures, which now lead to the image CDN of the platform's Sanity project: the
 * share image of a game's page used to be one of them, and Facebook, X and the like keep the links they have seen and fetch them as
 * crawlers (the longest rule wins, so it beats `/api/`). A game has no home of its own (`/<slug>` shows its hub page). The hub's game pages (`/game/<slug>`) stay
 * crawlable even when not indexable yet: their `noindex` meta keeps them out of results, and a crawler has to fetch the page to read it. A table on the hub
 * (`/game/<slug>/<code>`, the platform's page of a table that waits for players) is never crawled, like the tables of the games (`/<slug>/game/<code>`).
 * The rule of the games' tables (any first segment, then `game/`) also matches a game's page in another language (`/fr/game/trio`), so each
 * language opens its own (`/fr/game/`: the longest rule wins, so it beats the tables' rule), while a table under a language
 * (`/fr/game/trio/<code>`) stays shut: the rule with a segment after `game/` is longer still.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/api/catalog/", ...PREFIXED_LOCALES.map((locale) => `/${locale}/game/`)], disallow: ["/api/", "/ingest/", "/gamemaster", "/login", "/signup", "/*/login", "/*/signup", "/logout", "/auth/", "/me", "/settings", "/career", "/play$", "/player/", "/*/preview", "/*/game/", "/game/*/", "/*/game/*/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

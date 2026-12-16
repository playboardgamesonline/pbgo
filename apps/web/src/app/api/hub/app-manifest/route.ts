import type { MetadataRoute } from "next"
import { PLATFORM_THEME_COLOR } from "@pbgo/ui/theme"
import { SITE_DESCRIPTION, SITE_NAME } from "@/site"

// The web app of the whole platform (its PWA): what a phone installs when a visitor adds the site to their home screen, from any page, the hub's or a game's. One app for every game, so that a player who installed it moves from
// the hub to a table and back in the same window with no bar of the browser (on an iPhone, the only way to play with no bar at all: Safari has no full screen for a page). `start_url` is the front page: a signed-in member is sent on
// to their home by the proxy. The orientation is left free: the hub reads in portrait, a board asks to be turned sideways itself (`DesktopOnly`).
export const dynamic = "force-static"

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/",
    name: SITE_NAME,
    short_name: "PBGO",
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: PLATFORM_THEME_COLOR,
    theme_color: PLATFORM_THEME_COLOR,
    icons: [
      { src: "/api/hub/app-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/api/hub/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/api/hub/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } })
}

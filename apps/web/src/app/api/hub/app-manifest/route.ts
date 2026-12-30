import type { MetadataRoute } from "next"
import { PLATFORM_THEME_COLOR } from "@pbgo/ui/theme"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/site"

// The web app of the whole platform (its PWA): what a phone installs when a visitor adds the site to their home screen, from any page, the hub's or a game's. One app for every game, so that a player who installed it moves from
// the hub to a table and back in the same window with no bar of the browser (on an iPhone, the only way to play with no bar at all: Safari has no full screen for a page). `start_url` is the member's home, with no detour by the front page: a visitor who is
// not signed in is sent to the front page by the proxy. The orientation is left free: the hub reads in portrait, a board asks to be turned sideways itself (`DesktopOnly`).
// No service worker: Chrome and Edge no longer ask for one to install a site, and one would only risk serving an old page or an old table. The footer and the account menu offer the install (`@/components/install-app`).
export const dynamic = "force-static"

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/",
    name: SITE_NAME,
    short_name: "PBGO",
    description: SITE_DESCRIPTION,
    lang: "en",
    dir: "ltr",
    categories: ["games", "entertainment"],
    start_url: "/play",
    scope: "/",
    display: "standalone",
    background_color: PLATFORM_THEME_COLOR,
    theme_color: PLATFORM_THEME_COLOR,
    icons: [
      { src: "/api/hub/app-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/api/hub/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/api/hub/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // The app itself, so that a Chromium browser tells a page of the site that it is installed already (`navigator.getInstalledRelatedApps`), which hides the offer to install it (`useInstallApp`)
    related_applications: [{ platform: "webapp", url: `${SITE_URL}/api/hub/app-manifest` }],
    // What a long press on the app's icon (Android) or a right click on it (Windows, macOS from Chrome) opens
    shortcuts: [
      { name: "Games", url: "/games", icons: [{ src: "/api/hub/app-icon/192", sizes: "192x192", type: "image/png" }] },
      { name: "Tables", url: "/tables", icons: [{ src: "/api/hub/app-icon/192", sizes: "192x192", type: "image/png" }] },
    ],
  }
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=86400, s-maxage=31536000" } })
}

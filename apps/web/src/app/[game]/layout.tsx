// Geist for the platform's own pieces inside a game page (the cookie banner): it only downloads where a `.platform` element uses it
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import { Analytics } from "@vercel/analytics/next"
import type { Metadata, Viewport } from "next"
import { AnalyticsProvider } from "@pbgo/analytics/client"
import { AppShell } from "@pbgo/core/components/app-shell"
import { GameAidsProvider } from "@pbgo/core/components/game/aids"
import { BetaProvider } from "@pbgo/core/components/game/beta-feedback"
import { AppToaster } from "@pbgo/core/components/toaster"
import { loadAudio } from "@pbgo/core/lib/audio-server"
import { OG_LOCALES } from "@pbgo/core/lib/i18n"
import { gameTitleIn } from "@pbgo/core/lib/game-name"
import { getLocale } from "@pbgo/core/lib/locale-server"
import { fontFaceCss, googleFontsHref, siteTitle, themeStyle } from "@pbgo/core/lib/settings"
import { loadSettings } from "@pbgo/core/lib/settings-server"
import { gameUrl, SITE_URL } from "@pbgo/core/lib/site-url"
import { loadSkin } from "@pbgo/core/lib/skin-server"
import { isBetaGame } from "@pbgo/games/registry"
import { GameRuntime } from "@pbgo/games/runtime"
import { TooltipProvider } from "@pbgo/ui/game/tooltip"
import { GameDockProvider } from "@/components/game-dock"
import { APP_STARTUP_IMAGES } from "@/lib/app-splash"
import { siteNotFoundMetadata } from "@/components/site-not-found"
import { findGameOf } from "@/lib/game"
import { TRANSLATION_GUARD_SCRIPT } from "@/lib/translation-guard"

export async function generateMetadata({ params }: LayoutProps<"/[game]">): Promise<Metadata> {
  const game = await findGameOf(params)
  if (!game) return siteNotFoundMetadata
  const [settings, locale] = await Promise.all([loadSettings(game), getLocale()])
  const { AUTHOR, GOOGLE_SITE_VERIFICATION, KEYWORDS } = game.binding
  // No description in Sanity: the tags are left out (Launch › Content lists it), never filled with a copy kept in the code
  const description = settings.description || undefined
  const title = siteTitle(gameTitleIn(game, settings.title, locale))
  const url = gameUrl(game.slug)
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s · ${title}` },
    description,
    applicationName: title,
    keywords: KEYWORDS && [...KEYWORDS],
    authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
    creator: AUTHOR.name,
    category: "games",
    alternates: { canonical: url },
    openGraph: { type: "website", locale: OG_LOCALES[locale], url, siteName: title, title, description },
    twitter: { card: "summary_large_image", title, description },
    robots: game.indexable
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: false },
    formatDetection: { telephone: false, email: false, address: false },
    verification: GOOGLE_SITE_VERIFICATION ? { google: GOOGLE_SITE_VERIFICATION } : undefined,
    icons: {
      icon: [{ url: `/${game.slug}/icons/favicon`, type: "image/png", sizes: "64x64" }],
      apple: [{ url: "/api/hub/app-icon/180", type: "image/png", sizes: "180x180" }],
    },
    // The platform's one web app, as on the hub: a phone that installs it from a board gets the whole platform, not one game (the game's own manifest, `/<slug>/manifest.webmanifest`, is still served)
    manifest: "/api/hub/app-manifest",
    appleWebApp: { capable: true, title: "PBGO", statusBarStyle: "black-translucent", startupImage: APP_STARTUP_IMAGES },
    // Next writes only `mobile-web-app-capable`; Safari still looks for its own name before it shows a launch screen
    other: { "apple-mobile-web-app-capable": "yes" },
  }
}

export async function generateViewport({ params }: LayoutProps<"/[game]">): Promise<Viewport> {
  const game = await findGameOf(params)
  if (!game) return {}
  const { theme } = await loadSettings(game)
  return { themeColor: theme.background, colorScheme: "dark" }
}

/**
 * Root layout of a game's pages (`/<slug>/...`): its theme and fonts (admin › Visual), its client runtime (styles,
 * binding: only this game's code is loaded) and the shared shell (sound, toolbar, small screens).
 *
 * `modal` is the window that a link of the site opens over the board (the settings, at `/settings/<section>`: `@modal`, `docs/routing.md`); a game's layout draws it itself, since the hub's own window cannot cross into another root layout.
 *
 * A slug that is not a game must not `notFound()` here: nothing sits above a root layout to catch it, and Next answers
 * with its own default 404 page. This layout renders a bare shell instead, every page of the slug calls `notFound()`
 * (`gameOf`), and `./not-found.tsx` fills the shell with the site's 404 (status 404, noindex).
 */
export default async function GameLayout({ children, modal, params }: LayoutProps<"/[game]">) {
  const game = await findGameOf(params)
  if (!game) {
    return (
      <html lang="en" suppressHydrationWarning>
        <body>{children}</body>
      </html>
    )
  }
  const [settings, skin, sounds] = await Promise.all([loadSettings(game), loadSkin(game), loadAudio(game)])
  const fonts = googleFontsHref([settings.files.fontBody ? null : settings.bodyFont, settings.files.fontDisplay ? null : settings.displayFont])
  const fontFaces = fontFaceCss(settings.files)
  return (
    <html lang={skin.locale} className="h-full antialiased" style={{ ...themeStyle(settings), backgroundColor: settings.theme.background, colorScheme: "dark" } as React.CSSProperties}>
      <head>
        {/* A board stays standing when the browser translates the page (the game's words are in four languages, so Edge and Chrome offer it to everybody else) */}
        <script dangerouslySetInnerHTML={{ __html: TRANSLATION_GUARD_SCRIPT }} />
        {fontFaces && <style dangerouslySetInnerHTML={{ __html: fontFaces }} />}
        {fonts && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            <link rel="stylesheet" href={fonts} />
          </>
        )}
      </head>
      <body className="flex min-h-full flex-col bg-background">
        <GameRuntime slug={game.slug}>
          <AppShell settings={settings} skin={skin} sounds={sounds}>
            <GameAidsProvider aids={game.aids}>
              <BetaProvider beta={isBetaGame(game.slug)}>
                <GameDockProvider>
                  <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
                </GameDockProvider>
              </BetaProvider>
            </GameAidsProvider>
          </AppShell>
          {modal}
          <AppToaster />
        </GameRuntime>
        <Analytics />
        {/* PostHog and the cookie banner (off without a configuration, and on a game's preview pages, which are the gamemaster's) */}
        <AnalyticsProvider />
      </body>
    </html>
  )
}

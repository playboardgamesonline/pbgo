import type { NextConfig } from "next"
import { CONFIG, INGEST_PATH } from "@pbgo/analytics/config"
import { GAMES } from "@pbgo/games/registry"
import { INTL_FOLDER, PREFIXED_LOCALES } from "./src/lib/i18n/locales"

/** The slugs of the registry as a path-to-regexp alternative: `skyjo|trio|6-nimmt|…`. */
const SLUGS = GAMES.map((game) => game.slug).join("|")

/** The languages of the hub's pages that have a prefix, as a path-to-regexp alternative: `fr|es|de|…`. */
const LANGS = PREFIXED_LOCALES.join("|")

/**
 * PostHog behind the site's own domain (PLT-52): the browser talks to `/ingest`, so a blocker that lists PostHog's hosts does not
 * cut the statistics off and no request leaves for a third-party domain. Only with a valid key and host (`@pbgo/analytics/config`):
 * without them `/ingest` is not a route at all. PostHog's scripts and remote config come from its assets host, everything else
 * (events, recordings) from its ingest host. The order matters: the first match wins.
 */
const INGEST_REWRITES = CONFIG
  ? [
      { source: `${INGEST_PATH}/static/:path*`, destination: `${CONFIG.assetsHost}/static/:path*` },
      { source: `${INGEST_PATH}/array/:path*`, destination: `${CONFIG.assetsHost}/array/:path*` },
      { source: `${INGEST_PATH}/:path*`, destination: `${CONFIG.ingestHost}/:path*` },
    ]
  : []

/**
 * The only Next.js app: the hub (`/`, `/legal`), every game of the registry under `/<slug>` and the gamemaster, the back
 * office of all of them, under `/gamemaster`.
 * Workspace packages ship TypeScript sources, compiled by Next: the shared ones, then each game's binding and engine.
 */
const nextConfig: NextConfig = {
  transpilePackages: [
    "@pbgo/accounts",
    "@pbgo/analytics",
    "@pbgo/catalog",
    "@pbgo/core",
    "@pbgo/docs",
    "@pbgo/engine-kit",
    "@pbgo/games",
    "@pbgo/studio-kit",
    "@pbgo/table",
    "@pbgo/ui",
    ...GAMES.flatMap((game) => [`@pbgo-game/${game.slug}`, `@${game.slug}/engine`]),
  ],
  // Which deployment an analytics event comes from (production, preview or development), inlined at build time so the browser
  // knows it too. Outside Vercel there is no VERCEL_ENV: a local run is "development".
  env: { NEXT_PUBLIC_APP_ENV: process.env.VERCEL_ENV ?? "development" },
  // PostHog's endpoints end with a slash (`/ingest/e/`): the default redirect would strip it before the rewrite and break them.
  // It applies to the whole site: `/legal/` now answers like `/legal` instead of redirecting, and every page's canonical URL
  // (`alternates.canonical`, the sitemap) is an explicit string without the slash, so search engines still see one address.
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  experimental: {
    // app/global-not-found.tsx: the hub, the games and the gamemaster have separate root layouts
    globalNotFound: true,
  },
  async redirects() {
    return [
      // Each game used to have its own admin at /<slug>/admin: old links and bookmarks land in the gamemaster. The bare URL
      // goes straight to the first page (Identity), so it costs one redirect instead of two.
      { source: `/:game(${SLUGS})/admin`, destination: "/gamemaster/:game/identity", permanent: true },
      { source: `/:game(${SLUGS})/admin/:path+`, destination: "/gamemaster/:game/:path+", permanent: true },
      // What's New was a page of the navbar and is now a section of About
      { source: "/whats-new", destination: "/news", permanent: true },
      // The privacy policy and the terms are at /privacy and /terms (2026-12-17), and the cookie policy is a section of the privacy policy: their addresses under /legal lead there
      { source: "/legal/privacy", destination: "/privacy", permanent: false },
      { source: "/legal/terms", destination: "/terms", permanent: false },
      { source: "/legal/cookies", destination: "/privacy#cookies", permanent: false },
      // The settings open on their first section, and the Profile section was folded into Account. These are redirects of the server and not of a page: the settings are a window, which a page that redirects while it is drawn would leave open under the next one
      { source: "/me/settings", destination: "/me/settings/account", permanent: false },
      { source: "/me/settings/profile", destination: "/me/settings/account", permanent: true },
      // The member's own pages: the profile is at /me/profile, and the games they finished became their career. `/me` stays a temporary redirect, since it is the address of the whole account area
      { source: "/me", destination: "/me/profile", permanent: false },
      { source: "/me/games", destination: "/career", permanent: true },
      // The career left /me and the member's home is named for what it is for (2026-12-24): the links that were shared, the e-mails and the installed apps (their start page) lead on. The query goes with them, and the browser keeps the anchor
      { source: "/me/career", destination: "/career", permanent: true },
      { source: "/home", destination: "/play", permanent: true },
      // There is one way in, the login (the owner, 2026-12-26): the sign-up's address leads to it in every language, with its query (`next`, `error`)
      { source: "/signup", destination: "/login", permanent: true },
      { source: `/:lang(${LANGS})/signup`, destination: "/:lang/login", permanent: true },
      // The folder the pages in another language are served from is no address of its own: `/intl/fr/games` is `/fr/games` (the rewrite below serves the one from the other)
      { source: `/${INTL_FOLDER}/:lang(${LANGS})`, destination: "/:lang", permanent: true },
      { source: `/${INTL_FOLDER}/:lang(${LANGS})/:path*`, destination: "/:lang/:path*", permanent: true },
    ]
  },
  async rewrites() {
    return {
      // The previews of Setup (iframes) are served below /gamemaster, where the session cookie is sent, but they are pages of the
      // game and render in its layout and skin: /gamemaster/<slug>/preview/game → app/[game]/preview/[kind]. Before the files,
      // or the gamemaster's own /gamemaster/[game]/[[...section]] page would answer first.
      beforeFiles: [
        { source: `/gamemaster/:game(${SLUGS})/preview/:kind(game|play)`, destination: "/:game/preview/:kind" },
        // The gamemaster watching a table (its Live page): the game's own board, in its layout, under /gamemaster where the session is sent
        { source: `/gamemaster/:game(${SLUGS})/watch/:code([A-Za-z0-9]+)`, destination: "/:game/preview/watch?code=:code" },
        // The platform is the door of the games (PLT-106): a game has no home of its own, its address shows its page on the hub, where a table is opened, joined and started. A rewrite, not a redirect: the address stays
        // `/<slug>` and the page (its canonical is `/game/<slug>`) is the hub's, in the hub's root layout. Every slug of the registry, a game that is not playable here included: its page says "Coming soon", and its tables
        // and API still answer 404. In `beforeFiles`, so that nothing of the `[game]` segment answers for the slug
        { source: `/:game(${SLUGS})`, destination: "/game/:game" },
        // The hub's pages in another language (docs/routing.md, "The languages of the hub"): `/fr/games` is served by `app/(hub)/intl/[lang]/games`, one page file for every language, since a `[lang]`
        // segment at the root would clash with the games' `[game]`. The address stays `/fr/games`. A page with no version in a language answers the hub's 404
        { source: `/:lang(${LANGS})`, destination: `/${INTL_FOLDER}/:lang` },
        { source: `/:lang(${LANGS})/:path*`, destination: `/${INTL_FOLDER}/:lang/:path*` },
        // Before the files too, or `/ingest/...` would be read as the `[game]` route of a game called "ingest".
        ...INGEST_REWRITES,
      ],
    }
  },
  async headers() {
    // The gamemaster is never indexed. `/gamemaster/:path*` also matches `/gamemaster` itself.
    return [
      { source: "/gamemaster/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // A browser asks for the icon again at each page without this; a new icon has a new address (`?v=`)
      { source: "/favicon.ico", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ]
  },
}

export default nextConfig

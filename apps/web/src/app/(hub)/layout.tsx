import type { Metadata, Viewport } from "next"
import { AnalyticsProvider } from "@pbgo/analytics/client"
import { Toaster } from "@pbgo/ui/platform/sonner"
import { PLATFORM_THEME_COLOR } from "@pbgo/ui/theme"
import "../globals.css"
import { DisplaySync } from "@/components/display-sync"
import { LanguageSync } from "@/components/language-sync"
import { PartySync } from "@/components/party-sync"
import { PlatformSurvey } from "@/components/platform-survey"
import { PlatformDocument } from "@/components/platform-document"
import { PresenceBeat } from "@/components/presence-beat"
import { MemberIdentity } from "@/components/member-identity"
import { SearchSync } from "@/components/search-sync"
import { SiteHeader } from "@/components/site-header"
import { TermsUpdate } from "@/components/terms-update"
import { APP_STARTUP_IMAGES } from "@/lib/app-splash"
import { SHARE_IMAGE } from "@/lib/share-image"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/site"

// The hub's icon, `public/favicon.ico`, named in the head of every hub page: a search engine looks for it there. Google keeps an icon under its address and reads a changed file again only after days or weeks, so a replaced file gets a new `v`, which is a new address (and only then: Google asks for an address that stays).
const SITE_ICON = "/favicon.ico?v=3"
const APP_ICON = "/api/hub/app-icon/180"
const APP_MANIFEST = "/api/hub/app-manifest"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} · Your favorite board games in your browser, free, no download`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  icons: { icon: SITE_ICON, apple: [{ url: APP_ICON, sizes: "180x180", type: "image/png" }] },
  // The platform's web app, the one a phone installs from any page (`/api/hub/app-manifest`)
  manifest: APP_MANIFEST,
  // The launch screens of an iPhone or an iPad, black, which Safari needs to open the app on anything but white (`@/lib/app-splash`)
  appleWebApp: { capable: true, title: "PBGO", statusBarStyle: "black-translucent", startupImage: APP_STARTUP_IMAGES },
  // Next writes only `mobile-web-app-capable`; Safari still looks for its own name before it shows a launch screen
  other: { "apple-mobile-web-app-capable": "yes" },
  // The picture a link to the site unfurls with (`@/lib/share-image`), large: a page that has a picture of its own (a game's) names it instead
  openGraph: { type: "website", siteName: SITE_NAME, url: SITE_URL, images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", images: [SHARE_IMAGE] },
}

export const viewport: Viewport = { themeColor: PLATFORM_THEME_COLOR, colorScheme: "dark" }

/**
 * Root layout of the hub pages (`/`, `/games`, `/game/<slug>`, `/tables`, `/tournaments`, `/pricing`, `/about`, `/legal`, `/docs`).
 * Each game has its own root layout, `app/[game]/layout.tsx`.
 * The analytics are mounted here and not in `PlatformDocument`, which the gamemaster uses too: it never reports. So is the navbar
 * (`SiteHeader`): mounted once, it stays from one page to the next, and it draws nothing on the pages that have none (the sign-in and the sign-up,
 * which are a page of their own, the pages of a doc, which have a side menu of their own, the 404). `LanguageSync` and `DisplaySync` are mounted once too: they keep the device of a signed-in visitor in the language, the motion and the transparency of their account. So is `PresenceBeat`, which tells the server that a signed-in member has the site open (the players online), `SearchSync`, which keeps the search of a visitor who pressed Play alive and takes them to the table that begins, and `PartySync`, which sits a member down at the table that their group's leader opened for the group and takes everybody to its board when it begins. So is `PlatformSurvey`, which now and then asks a signed-in member how they like the platform, in the bottom right corner, and `TermsUpdate`, the card (a window once they apply) that asks them to accept new terms. So is `MemberIdentity`, which ties the analytics of a signed-in member who accepted the banner to their account (the feature flags that target one). So is the toaster, which says what went wrong when a table could not be opened, joined or started.
 * `modal` is the window that a link of the site opens over the page the visitor is on (the settings: `@modal`).
 */
export default function HubLayout({ children, modal }: Readonly<{ children: React.ReactNode; modal: React.ReactNode }>) {
  return (
    <PlatformDocument>
      <SiteHeader />
      <LanguageSync />
      <DisplaySync />
      <PresenceBeat />
      <SearchSync />
      <PartySync />
      <PlatformSurvey />
      <TermsUpdate />
      {children}
      {modal}
      <Toaster />
      <AnalyticsProvider />
      <MemberIdentity />
    </PlatformDocument>
  )
}

"use client"

import { Fragment, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useAccount } from "@pbgo/accounts/client"
import { findGame } from "@pbgo/games/registry"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { Navbar, NavbarBack, NavbarBrand, NavbarEnd, NavbarMenu, NavbarMenuItem, NavbarMenuSeparator, NavbarSeparator, NavbarStart, NavbarTab, NavbarTabs } from "@pbgo/ui/platform/navbar"
import { cn } from "@pbgo/ui/utils"
import { NewGameNotice } from "@/components/new-game-notice"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { hrefIn, localeOfPath, localizedPath } from "@/lib/i18n/locales"
import { SiteLocaleProvider, useCookieLocale } from "@/lib/i18n/site-locale"
import { SiteSocial } from "@/components/site-social"
import { PRICING_OPEN, SITE_NAME } from "@/site"

/**
 * The tabs of the navbar, in order, each with the page it leads to and its `group`: the ones for playing, then the member's own (Profile and Career, for a visitor who is signed in: a visitor who is not has no page of the kind), then the ones about the site,
 * with a hairline between the groups (`NavbarSeparator`). The home is the logo's, not a tab's. The tabs about the site leave the bar under `lg` and the member's own under `xl` (they would not fit between the logo and the dock of the account, which is wide
 * when a member's friends are in games: `TAB_ROOM`): the ones for playing stay, and the account menu leads to the member's own pages. The Pricing tab is drawn only while the page is open (`PRICING_OPEN`, which it is not for now).
 * Their words are the page's language (`CHROME_TEXTS`); a tab whose page is written in that language leads to it (Games and About: `/fr/games`, `/fr/about`), the others to the English page (`hrefIn`).
 */
const TABS = [
  { id: "games", href: "/games", group: "play" },
  { id: "tables", href: "/tables", group: "play" },
  { id: "tournaments", href: "/tournaments", group: "play" },
  { id: "profile", href: "/me/profile", group: "member" },
  { id: "career", href: "/me/career", group: "member" },
  { id: "whatsNew", href: "/changelog", group: "about" },
  { id: "about", href: "/about", group: "about" },
  { id: "pricing", href: "/pricing", group: "about" },
] as const

import { Cards01Icon, MeetingRoomIcon, HierarchySquare05Icon, Home01Icon, Medal01Icon } from "@hugeicons/core-free-icons"
const MOCK_TABS = [["games", Cards01Icon], ["tables", MeetingRoomIcon], ["tournaments", HierarchySquare05Icon], ["career", Medal01Icon]] as const
const SITE_TABS = TABS.filter((tab) => tab.id !== "pricing" || PRICING_OPEN)

/** From which width the tabs of a group are drawn: the ones for playing always, the ones about the site from `lg`, the member's own from `xl`. */
const TAB_ROOM = { play: undefined, about: "max-lg:hidden", member: "max-xl:hidden" } as const

/** What the bar marks as current: a tab, or the logo (`home`, the front page, which no tab leads to), or nothing (`account`, `player`, `docs`, `legal`: pages that have the bar and no tab). */
type SiteCurrent = (typeof TABS)[number]["id"] | "home" | "account" | "player" | "docs" | "legal"

/**
 * The address the bar reads. Once Vercel has regenerated the front page in the background, the server renders it at `/index` (the route in the page's flight data
 * is `["", "index"]`, not `["", ""]`) while the browser reads `/`: read as it comes, the regenerated HTML has no bar, the browser draws one, and React throws a
 * hydration error (#418) on every load of the front page. The server and the browser both read `/`.
 */
/** The pages written in the member's own language, whatever their address (`memberLocale`): their home, their account and a player's profile. */
const MEMBER_PAGE = /^\/(home|me|player|settings)(\/|$)/

const addressOf = (pathname: string) => (pathname === "/index" ? "/" : pathname)

/** Whether the address is a game's page on the hub: `/game/<slug>`, or `/<slug>`, the game's own address, which shows the same page (a rewrite, PLT-106). */
const isGamePage = (pathname: string) => pathname.startsWith("/game/") || findGame(pathname.replace(/^\/|\/$/g, "")) !== null

/** Whether the address is the page of a shelf of games, `/games/party`: under the Games tab, with the way back to the games like a game's page. */
const isShelfPage = (pathname: string) => pathname.startsWith("/games/")

/**
 * What the bar marks as current on a page of the hub, from its address: the logo on the front page, a tab on the page of that tab (Profile and Career on the member's own pages, `/me/profile` and `/me/career`), Games on a
 * game's page on the hub (`/game/<slug>`, or `/<slug>`), and nothing on the other pages of an account (`/me`: the settings, when their address is the page), a public profile (`/player/<nickname>-<tag>`), the way into the docs (`/docs`) and the legal pages (`/privacy`, `/terms` and `/legal`, in the languages they are written in), which have the bar and no tab; the changelog (`/changelog`, in every language) and the news (`/news`, `/news/<slug>`) are the What's new tab, and the page of a shelf (`/games/party`) marks Games. `null` on a
 * page that has no bar (the sign-in and the sign-up, which are a page of their own with the logo alone (`AuthShell`), the pages of a doc, which have a side menu of their own, the 404).
 */
function currentOf(pathname: string): SiteCurrent | null {
  if (pathname === "/" || pathname === "/home") return "home"
  if (pathname === "/me" || pathname.startsWith("/me/")) return SITE_TABS.find((tab) => tab.href === pathname)?.id ?? "account"
  if (pathname.startsWith("/player/")) return "player"
  if (pathname === "/docs") return "docs"
  if (pathname === "/legal" || pathname === "/privacy" || pathname === "/terms") return "legal"
  if (isGamePage(pathname) || isShelfPage(pathname)) return "games"
  if (pathname === "/news" || pathname.startsWith("/news/")) return "whatsNew"
  return SITE_TABS.find((tab) => tab.href === pathname)?.id ?? null
}

/**
 * The navbar of the hub's own pages (the home, the pages of the tabs and a game's page), fixed to the top of the window in two rounded-square
 * containers kept apart, on the edges of the window: the logo and the tabs on the left, the account on the right, with nothing drawn between
 * them. A game's page has a third, the way back to the games, an island of its own at the left of the first one (`NavbarBack`, from `sm`). A page leaves `pt-navbar` under it, and an anchor
 * that lands under it has `scroll-mt-navbar`.
 * The hub's layout mounts it once, and it reads the address to know what is current: the page does not say. That is what lets the fill behind
 * the current item glide from one to the next when the visitor goes from page to page, which a bar that every page drew again could not do.
 * The account is on the right: Sign in (to `/login`, which brings the visitor back to this page) and Let's play (to the sign-up, `/signup?next=/games`: a visitor who is not signed in has no account yet, and the new account lands on the games), or, once the
 * browser has read a session, the dock of their friends (`SiteSocial`: one container that is a bar, with the games their friends are in, their picture and the button of the panel, and that grows into a side panel, with the friends, the messages and the requests).
 * The server renders every page as if nobody were signed in, so the static pages stay static; while the browser has not read its session the two buttons keep
 * their place but are not drawn, so a signed-in visitor never sees them flash. The member's tabs (Profile and Career) come with the dock, once the browser has read a session: the bar the server drew has none, as it has no account.
 */
export function SiteHeader() {
  const address = addressOf(usePathname())
  // The settings are a window over the page the visitor was on, and the address is then the settings': while it is open the bar keeps what that page marks (the state is adjusted while rendering, not in an effect)
  const [under, setUnder] = useState(address)
  const settings = address.startsWith("/me/settings")
  if (!settings && under !== address) setUnder(address)
  // A page under a language's prefix (`/fr/about`, `/fr/game/skyjo`) has the bar in that language, and the bar reads the rest of its address as the English page's
  const { locale: addressLocale, path: pathname } = localeOfPath(settings ? under : address)
  // The member's own pages keep one address and are in the language they picked (`memberLocale`), and so is the bar over them
  const deviceLocale = useCookieLocale()
  const locale = MEMBER_PAGE.test(pathname) || settings ? deviceLocale : addressLocale
  const t = CHROME_TEXTS[locale]
  const current = currentOf(pathname)
  const account = useAccount()
  if (current === null) return null
  const hidden = account.status === "loading" ? "invisible" : undefined
  // The tabs the visitor has: the member's own are for a signed-in visitor alone
  const tabs = SITE_TABS.filter((tab) => tab.group !== "member" || account.status === "signed-in")
  // A game's page and a shelf's have the way back to the games in an island of its own, at the left of the first one, from `sm`: on a phone the bar has no room for it next to the dock, and the head of the page has the way back itself
  const back = isGamePage(pathname) || isShelfPage(pathname)

  return (
    <>
      <NewGameNotice pathname={pathname} />
      <Navbar className="fixed inset-x-0 top-0 z-40">
        <div className="flex min-w-0 items-center gap-2">
          {back && (
            <NavbarBack asChild className="max-sm:hidden">
              <Link href={hrefIn("/games", locale)} aria-label={t.backToGames} title={t.backToGames}>
                <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
              </Link>
            </NavbarBack>
          )}
          <NavbarStart>
            <NavbarBrand asChild current={current === "home"} className="hidden">
              <Link href={hrefIn("/", locale)} aria-label={SITE_NAME}>
                <Logo className="h-6" />
              </Link>
            </NavbarBrand>
            {/* On a phone the tabs have no room in the bar: the logo unrolls them, after the front page, every one of them whatever the width */}
            <NavbarMenu
              label={t.mainNav}
              items={
                <>
                  <NavbarMenuItem asChild current={current === "home"}>
                    <Link href={hrefIn("/", locale)}>{t.home}</Link>
                  </NavbarMenuItem>
                  {tabs.map((tab, index) => {
                    const previous = tabs[index - 1]
                    return (
                      <Fragment key={tab.id}>
                        {(!previous || previous.group !== tab.group) && <NavbarMenuSeparator />}
                        <NavbarMenuItem asChild current={tab.id === current}>
                          <Link href={hrefIn(tab.href, locale)}>{t.tabs[tab.id]}</Link>
                        </NavbarMenuItem>
                      </Fragment>
                    )
                  })}
                </>
              }
            >
              <Logo className="h-6" />
            </NavbarMenu>
            <NavbarTabs aria-label={t.mainNav}>
              <NavbarTab asChild current={current === "home"}>
                <Link href={hrefIn("/", locale)} aria-label="Home" className={current === "home" ? "gap-2" : "w-10 justify-center px-0"}>
                  <HugeiconsIcon icon={Home01Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
                  {current === "home" && "Home"}
                </Link>
              </NavbarTab>
              {MOCK_TABS.map(([id, glyph, name]: readonly [string, any, string?]) => (
                <NavbarTab key={id} asChild current={id === current}>
                  <Link href={hrefIn(SITE_TABS.find((tab) => tab.id === id)!.href, locale)} aria-label={name ?? t.tabs[id as "tables"]} className={id === current ? "gap-2" : "w-10 justify-center px-0"}>
                    {glyph === "games" ? <GamesGlyph /> : <HugeiconsIcon icon={glyph} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />}
                    {id === current && (name ?? t.tabs[id as "tables"])}
                  </Link>
                </NavbarTab>
              ))}
              {false && tabs.map((tab, index) => {
                const previous = tabs[index - 1]
                // Between two groups, a hairline; the one after the member's tabs goes with them, so that where they are not drawn the first one stands between the tabs for playing and the ones about the site
                return (
                  <Fragment key={tab.id}>
                    {previous && previous.group !== tab.group && <NavbarSeparator className={cn("max-lg:hidden", previous.group === "member" && "max-xl:hidden")} />}
                    <NavbarTab asChild current={tab.id === current} className={TAB_ROOM[tab.group]}>
                      <Link href={hrefIn(tab.href, locale)}>{t.tabs[tab.id]}</Link>
                    </NavbarTab>
                  </Fragment>
                )
              })}
            </NavbarTabs>
          </NavbarStart>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {account.status === "signed-in" ? (
            <SiteLocaleProvider locale={locale}>
              <SiteSocial account={account.account} />
            </SiteLocaleProvider>
          ) : (
            <NavbarEnd>
              <Button variant="ghost" size="lg" className={hidden} asChild>
                <Link href={`${hrefIn("/login", locale)}?next=${encodeURIComponent(localizedPath(pathname, locale))}`}>{t.signIn}</Link>
              </Button>
              <Button size="lg" className={hidden} asChild>
                <Link href={`${hrefIn("/signup", locale)}?next=${encodeURIComponent(hrefIn("/games", locale))}`}>{t.letsPlay}</Link>
              </Button>
            </NavbarEnd>
          )}
        </div>
      </Navbar>
    </>
  )
}

function GamesGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs><mask id="games-glyph"><rect width="24" height="24" fill="#fff" /><path d="M3 21.2V16l2-3.8-2.6-1.4.4-2.6 4.8-5.2 6.4 1.6.8 16.6Z" fill="#000" stroke="none" /><rect x="12.2" y="13.7" width="8.6" height="8.6" rx="2" fill="#000" stroke="none" /></mask></defs>
      <g mask="url(#games-glyph)"><rect x="11.6" y="3" width="8.6" height="12" rx="1.6" transform="rotate(14 15.9 9)" /></g>
      <path d="M16.7 10.9c-1.3-.5-2.3-1.3-2.1-2.3.1-.7.9-1 1.5-.6.3-.6 1-.8 1.5-.4.7.6.2 1.8-.9 3.3Z" />
      <path d="M3.5 20.5h9.5" /><path d="M5 20.5c0-2.4 1-3.7 2.6-4.9.9-.7 1.1-1.6.6-2.2-.5-.5-1.4-.4-2.2 0-.9.4-1.9.1-2.4-.6l-.3-.5c-.3-.5-.2-1.2.2-1.7l2.7-3.4C7 5.9 8.1 5.3 9.4 5.3L9 3.6c2.6.4 4.6 2.6 4.6 5.3l.1 3.9" />
      <rect x="13.5" y="15" width="6" height="6" rx="1.4" />
    </svg>
  )
}

"use client"

import { Fragment, useState, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { ArrowLeft02Icon, Cards01Icon, PlayIcon, Medal01Icon, MeetingRoomIcon, TrophyIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { useFeatureFlag } from "@pbgo/analytics/client"
import { WELCOME_PATH } from "@pbgo/accounts"
import { useAccount } from "@pbgo/accounts/client"
import { findGame } from "@pbgo/games/registry"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { Navbar, NavbarBack, NavbarBrand, NavbarEnd, NavbarIconTab, NavbarMenu, NavbarMenuItem, NavbarMenuSeparator, NavbarSeparator, NavbarStart, NavbarTab, NavbarTabBar, NavbarTabBarItem, NavbarTabs } from "@pbgo/ui/platform/navbar"
import { cn } from "@pbgo/ui/utils"
import { HoverLink } from "@/components/hover-link"
import { NewGameNotice } from "@/components/new-game-notice"
import { AUTH_TEXTS } from "@/lib/i18n/auth"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { hrefIn, localeOfPath, localizedPath, type SiteLocale } from "@/lib/i18n/locales"
import { SiteLocaleProvider, useCookieLocale } from "@/lib/i18n/site-locale"
import { SPACE_PATH, useSayPageUnder } from "@/lib/member-space"
import { SETTINGS_PATH } from "@/lib/settings-paths"
import { SiteSearch } from "@/components/site-search"
import { NavSearchButton } from "@/components/site-search-buttons"
import { SiteSocial } from "@/components/site-social"
import { PRICING_OPEN, SITE_NAME } from "@/site"

/**
 * The tabs of the navbar, in order, each with the page it leads to and its `group`: the ones for playing, then the member's own (Profile and Career, for a visitor who is signed in: a visitor who is not has no page of the kind), then the ones about the site,
 * with a hairline between the groups (`NavbarSeparator`). They are the bar of a visitor who is not signed in, and the rows of the logo's menu on a phone; a member's bar is `MEMBER_TABS`. The home is the logo's, not a tab's. The tabs about the site leave the bar under `lg` and the member's own under `xl` (they would not fit between the logo and the dock of the account, which is wide
 * when a member's friends are in games: `TAB_ROOM`): the ones for playing stay, and the account menu leads to the member's own pages. The Pricing tab is drawn only while the page is open (`PRICING_OPEN`, which it is not for now).
 * Their words are the page's language (`CHROME_TEXTS`); a tab whose page is written in that language leads to it (Games and About: `/fr/games`, `/fr/about`), the others to the English page (`hrefIn`).
 */
const TABS = [
  { id: "games", href: "/games", group: "play" },
  { id: "tables", href: "/tables", group: "play" },
  { id: "tournaments", href: "/tournaments", group: "play" },
  { id: "profile", href: "/me/profile", group: "member" },
  { id: "career", href: "/career", group: "member" },
  { id: "whatsNew", href: "/changelog", group: "about" },
  { id: "about", href: "/about", group: "about" },
  { id: "pricing", href: "/pricing", group: "about" },
] as const

const SITE_TABS = TABS.filter((tab) => tab.id !== "pricing" || PRICING_OPEN)

/**
 * The bar of a signed-in member, from `md`: the home, which is where they play and says so ("Play"), and the tabs for playing and their career as icons, the one of the page they are on written out beside its icon (`NavbarIconTab`), and no logo (the home is the first tab). Their profile is their picture in the dock,
 * and what's new and About are in the account menu and the footer. A phone has the logo's menu, with every tab, whoever the visitor is.
 */
const MEMBER_TABS: readonly { id: "home" | "games" | "tables" | "tournaments" | "career"; href: string; icon: IconSvgElement }[] = [
  { id: "home", href: "/play", icon: PlayIcon },
  { id: "games", href: "/games", icon: Cards01Icon },
  { id: "tables", href: "/tables", icon: MeetingRoomIcon },
  { id: "tournaments", href: "/tournaments", icon: TrophyIcon },
  { id: "career", href: "/career", icon: Medal01Icon },
]

/** From which width the tabs of a group are drawn: the ones for playing always, the ones about the site from `lg`, the member's own from `xl`. */
const TAB_ROOM = { play: undefined, about: "max-lg:hidden", member: "max-xl:hidden" } as const

/** What the bar marks as current: a tab, or the logo (`home`, the front page, which no tab leads to), or nothing (`account`, `player`, `share`, `docs`, `legal`: pages that have the bar and no tab). */
type SiteCurrent = (typeof TABS)[number]["id"] | "home" | "account" | "player" | "share" | "docs" | "legal"

/**
 * The address the bar reads. Once Vercel has regenerated the front page in the background, the server renders it at `/index` (the route in the page's flight data
 * is `["", "index"]`, not `["", ""]`) while the browser reads `/`: read as it comes, the regenerated HTML has no bar, the browser draws one, and React throws a
 * hydration error (#418) on every load of the front page. The server and the browser both read `/`.
 */
/** The pages written in the member's own language, whatever their address (`memberLocale`): their home, their account and a player's profile. */
const MEMBER_PAGE = /^\/(play|career|me|player|settings)(\/|$)/

const addressOf = (pathname: string) => (pathname === "/index" ? "/" : pathname)

/** Whether the address is a game's page on the hub: `/game/<slug>`, or `/<slug>`, the game's own address, which shows the same page (a rewrite, PLT-106). */
const isGamePage = (pathname: string) => pathname.startsWith("/game/") || findGame(pathname.replace(/^\/|\/$/g, "")) !== null

/** Whether the address is the page of a shelf of games, `/games/party`: under the Games tab, with the way back to the games like a game's page. */
const isShelfPage = (pathname: string) => pathname.startsWith("/games/")

/**
 * What the bar marks as current on a page of the hub, from its address: the logo on the front page, a tab on the page of that tab (Profile and Career on the member's own pages, `/me/profile` and `/career`), Games on a
 * game's page on the hub (`/game/<slug>`, or `/<slug>`), and nothing on the other pages of an account (`/me`: the settings, when their address is the page), a public profile (`/player/<nickname>-<tag>`), a shared game (`/share/<slug>/<id>`), the way into the docs (`/docs`) and the legal pages (`/privacy`, `/terms` and `/legal`, in the languages they are written in), which have the bar and no tab; the changelog (`/changelog`, in every language) and the news (`/news`, `/news/<slug>`) are the What's new tab, and the page of a shelf (`/games/party`) marks Games. `null` on a
 * page that has no bar (the sign-in, the sign-up and the first page of a new account, which are a page of their own with the logo alone (`AuthShell`), the pages of a doc, which have a side menu of their own, the 404).
 */
function currentOf(pathname: string): SiteCurrent | null {
  if (pathname === "/" || pathname === "/play") return "home"
  if (pathname === WELCOME_PATH) return null
  if (pathname === "/me" || pathname.startsWith("/me/")) return SITE_TABS.find((tab) => tab.href === pathname)?.id ?? "account"
  if (pathname.startsWith("/player/")) return "player"
  if (pathname.startsWith("/share/")) return "share"
  if (pathname === "/docs") return "docs"
  if (pathname === "/legal" || pathname === "/privacy" || pathname === "/terms") return "legal"
  if (isGamePage(pathname) || isShelfPage(pathname)) return "games"
  if (pathname === "/news" || pathname.startsWith("/news/")) return "whatsNew"
  return SITE_TABS.find((tab) => tab.href === pathname)?.id ?? null
}

function subscribeToScroll(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true })
  return () => window.removeEventListener("scroll", listener)
}

/**
 * The page's black behind a member's top row on a phone, once the page has scrolled: whole at the very top of the screen and thinner all the way down to a little under the row, with no line where it starts, so that what scrolls dissolves on its way up and no longer mixes
 * with the words of the row (the friends' capsules, the search field). It starts 6rem above the page, since an iPhone also draws what scrolls behind its status bar, over the top of what is fixed. At the top of a page there is nothing under the row and it is not drawn, so the
 * art of a game's head stays whole.
 */
function PhoneTopFade() {
  const scrolled = useSyncExternalStore(subscribeToScroll, () => window.scrollY > 8, () => false)
  return (
    <div
      aria-hidden="true"
      data-slot="phone-top-fade"
      className={cn("pointer-events-none fixed inset-x-0 -top-24 z-30 h-56 bg-[linear-gradient(to_bottom,var(--background)_6rem,color-mix(in_oklab,var(--background)_96%,transparent)_8.5rem,color-mix(in_oklab,var(--background)_84%,transparent)_10.5rem,color-mix(in_oklab,var(--background)_40%,transparent)_12.5rem,transparent)] transition-opacity duration-slow ease-standard md:hidden", !scrolled && "opacity-0")}
    />
  )
}

/**
 * A member's tabs (`MEMBER_TABS`): the icons of the bar or, with `foot`, the bar at the foot of a phone. The tab they press is the current one at once, and its page comes when it answers: it holds until the address changes (the state is adjusted while rendering). The state is here and not in the
 * header, so that a press draws the tabs again and nothing else.
 */
function MemberTabs({ address, current, locale, foot = false }: { address: string; current: SiteCurrent; locale: SiteLocale; foot?: boolean }) {
  const t = CHROME_TEXTS[locale]
  const [pressed, setPressed] = useState<{ id: SiteCurrent; from: string } | null>(null)
  if (pressed && pressed.from !== address) setPressed(null)
  const shown = pressed?.id ?? current
  const Tab = foot ? NavbarTabBarItem : NavbarIconTab
  const items = MEMBER_TABS.map((tab) => (
    <Tab key={tab.id} asChild current={tab.id === shown} icon={tab.icon} label={tab.id === "home" ? t.play : t.tabs[tab.id]}>
      <HoverLink
        href={hrefIn(tab.href, locale)}
        onClick={(event) => {
          // A press that opens another tab or window of the browser leaves this page where it is
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) setPressed({ id: tab.id, from: address })
        }}
      />
    </Tab>
  ))
  return foot ? <NavbarTabBar aria-label={t.mainNav}>{items}</NavbarTabBar> : items
}

/**
 * The navbar of the hub's own pages (the home, the pages of the tabs and a game's page), fixed to the top of the window in capsule
 * containers kept apart, on the edges of the window: the logo and the tabs on the left, the search at the right, just before the account (`NavSearchButton`, which opens the window of the search, `SiteSearch`), the account on the right, with nothing drawn between
 * them. A game's page has a third, the way back to the games, an island of its own at the left of the first one (`NavbarBack`, from `sm`). A page leaves `pt-navbar` under it, and an anchor
 * that lands under it has `scroll-mt-navbar`.
 * The hub's layout mounts it once, and it reads the address to know what is current: the page does not say. That is what lets the fill behind
 * the current item glide from one to the next when the visitor goes from page to page, which a bar that every page drew again could not do.
 * The account is on the right: two buttons, Login (to `/login`, which brings the visitor back to this page) and Let's play (to `/login` too, which makes an account as well, and lands on the games), or, once the
 * browser has read a session, the dock of their friends (`SiteSocial`: one container that is a bar, with the games their friends are in, their picture and the button of the panel, and that grows into a side panel, with the friends, the messages and the requests).
 * The server renders every page as if nobody were signed in, so the static pages stay static; while the browser has not read its session the two buttons keep
 * their place but are not drawn, so a signed-in visitor never sees them flash. A member's tabs (`MEMBER_TABS`, icons) come with the dock, once the browser has read a session: the bar the server drew is a visitor's, as it has no account.
 */
export function SiteHeader() {
  const address = addressOf(usePathname())
  // The settings are a window over the page the visitor was on, and so is a member's space on a phone, and the address is then theirs: while one is open the bar keeps what that page marks (the state is adjusted while rendering, not in an effect)
  const [under, setUnder] = useState(address)
  const settings = address.startsWith(SETTINGS_PATH) || address.startsWith(SPACE_PATH)
  if (!settings && under !== address) setUnder(address)
  useSayPageUnder(under)
  // A page under a language's prefix (`/fr/about`, `/fr/game/skyjo`) has the bar in that language, and the bar reads the rest of its address as the English page's
  const { locale: addressLocale, path: pathname } = localeOfPath(settings ? under : address)
  // The member's own pages keep one address and are in the language they picked (`memberLocale`), and so is the bar over them
  const deviceLocale = useCookieLocale()
  const locale = MEMBER_PAGE.test(pathname) || settings ? deviceLocale : addressLocale
  const t = CHROME_TEXTS[locale]
  const current = currentOf(pathname)
  const account = useAccount()
  // A member's hub on a phone, behind the flag of the app (`webAppInstall`): the tabs at the foot of the screen (`NavbarTabBar`) in place of the logo's menu
  const appMode = useFeatureFlag("webAppInstall")
  if (current === null) return null
  const hidden = account.status === "loading" ? "invisible" : undefined
  // The tabs the visitor has: the member's own are for a signed-in visitor alone
  const tabs = SITE_TABS.filter((tab) => tab.group !== "member" || account.status === "signed-in")
  // A member's bar is the icons of `MEMBER_TABS` from `md`; a visitor who is not signed in, or whose session the browser has not read yet, has the tabs written out after the logo
  const member = account.status === "signed-in"
  // A game's page and a shelf's have the way back to the games in an island of its own, at the left of the first one, from `sm`: on a phone the bar has no room for it next to the dock, and the head of the page has the way back itself
  const back = isGamePage(pathname) || isShelfPage(pathname)

  return (
    <>
      <NewGameNotice pathname={pathname} locale={locale} />
      {/* On a phone a game's page has one bar, its own (`GamePhoneBar`), which has the sign-in of a visitor who has no account */}
      <Navbar className={cn("fixed inset-x-0 top-0 z-40", member && appMode && "max-md:[&>div]:px-3", !member && "max-md:[body:has([data-slot=game-phone-bar])_&]:hidden")}>
        <div className="flex items-center gap-2 max-md:min-w-0">
          {back && (
            <NavbarBack asChild className={cn("max-sm:hidden", member && appMode && isGamePage(pathname) && "max-md:hidden")}>
              <HoverLink href={hrefIn("/games", locale)} aria-label={t.backToGames} title={t.backToGames}>
                <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
              </HoverLink>
            </NavbarBack>
          )}
          <NavbarStart className={cn(member && appMode && "max-md:hidden")}>
            {/* A member's bar has no logo: it is not the current item there, or its fill, which nobody sees, would take the one of the Play tab (they are one element, `layoutId`) */}
            <NavbarBrand asChild current={current === "home" && !member} className={cn("max-md:hidden", member && "hidden")}>
              <HoverLink href={hrefIn("/", locale)} aria-label={SITE_NAME}>
                <Logo className="h-6" />
              </HoverLink>
            </NavbarBrand>
            {/* On a phone the tabs have no room in the bar: the logo unrolls them, after the front page, every one of them whatever the width */}
            <NavbarMenu
              className={cn(member && appMode && "max-md:hidden")}
              label={t.mainNav}
              items={
                <>
                  <NavbarMenuItem asChild current={current === "home"}>
                    <HoverLink href={hrefIn("/", locale)}>{t.home}</HoverLink>
                  </NavbarMenuItem>
                  {tabs.map((tab, index) => {
                    const previous = tabs[index - 1]
                    return (
                      <Fragment key={tab.id}>
                        {(!previous || previous.group !== tab.group) && <NavbarMenuSeparator />}
                        <NavbarMenuItem asChild current={tab.id === current}>
                          <HoverLink href={hrefIn(tab.href, locale)}>{t.tabs[tab.id]}</HoverLink>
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
              {member && <MemberTabs address={address} current={current} locale={locale} />}
              {!member && tabs.map((tab, index) => {
                const previous = tabs[index - 1]
                // Between two groups, a hairline; the one after the member's tabs goes with them, so that where they are not drawn the first one stands between the tabs for playing and the ones about the site
                return (
                  <Fragment key={tab.id}>
                    {previous && previous.group !== tab.group && <NavbarSeparator className={cn("max-lg:hidden", previous.group === "member" && "max-xl:hidden")} />}
                    <NavbarTab asChild current={tab.id === current} className={TAB_ROOM[tab.group]}>
                      <HoverLink href={hrefIn(tab.href, locale)}>{t.tabs[tab.id]}</HoverLink>
                    </NavbarTab>
                  </Fragment>
                )
              })}
            </NavbarTabs>
          </NavbarStart>
        </div>
        <SiteLocaleProvider locale={locale}>
          <NavSearchButton />
        </SiteLocaleProvider>
        <div className={cn("flex shrink-0 items-center gap-2", member && appMode && "max-md:min-w-0 max-md:flex-1")}>
          {account.status === "signed-in" ? (
            <SiteLocaleProvider locale={locale}>
              {/* On a phone a game's page has its own bar in the app (`GamePhoneBar`: the way back, the favourite and the menu) */}
              <SiteSocial account={account.account} phone={appMode} phoneRow={!isGamePage(pathname)} searchField={pathname === "/games"} />
            </SiteLocaleProvider>
          ) : (
            <NavbarEnd>
              <Button variant="ghost" size="lg" className={hidden} asChild>
                <HoverLink href={`${hrefIn("/login", locale)}?next=${encodeURIComponent(localizedPath(pathname, locale))}`}>{AUTH_TEXTS[locale].login.name}</HoverLink>
              </Button>
              <Button size="lg" className={hidden} asChild>
                <HoverLink href={`${hrefIn("/login", locale)}?next=${encodeURIComponent(hrefIn("/games", locale))}`}>{t.letsPlay}</HoverLink>
              </Button>
            </NavbarEnd>
          )}
        </div>
      </Navbar>
      <SiteLocaleProvider locale={locale}>
        <SiteSearch />
      </SiteLocaleProvider>
      {member && appMode && <PhoneTopFade />}
      {/* A game's page has its own bar there: Play and the rules (`GameFootBar`) */}
      {member && appMode && !isGamePage(pathname) && <MemberTabs address={address} current={current} locale={locale} foot />}
    </>
  )
}

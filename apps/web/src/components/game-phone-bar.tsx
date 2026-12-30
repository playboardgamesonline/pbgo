"use client"

import { HoverLink as Link } from "@/components/hover-link"
import { ArrowLeft02Icon, BookOpen01Icon, ExternalLinkIcon, InformationCircleIcon, Login03Icon, Medal01Icon, MoreHorizontalIcon, Notification01Icon, Share03Icon, Store01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import type { AgeRefusal } from "@pbgo/accounts"
import { useAccount } from "@pbgo/accounts/client"
import { trackClient, useFeatureFlag } from "@pbgo/analytics/client"
import { DropdownMenuItem, DropdownMenuSeparator } from "@pbgo/ui/platform/dropdown-menu"
import { FavoriteMarkIcon } from "@pbgo/ui/platform/favorite-mark"
import { Navbar, NavbarAction, NavbarActionBar, NavbarActionMenu, NavbarIsland, NavbarMainAction } from "@pbgo/ui/platform/navbar"
import { toast } from "@pbgo/ui/platform/sonner"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { consentIn, GAME_ALERT_CONSENTS } from "@pbgo/core/lib/consents"
import { HEAD_ACTION } from "@/lib/head-action"
import { AUTH_TEXTS } from "@/lib/i18n/auth"
import { GAME_MENU_TEXTS } from "@/lib/i18n/game-menu"
import { hrefIn, localizedPath } from "@/lib/i18n/locales"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import type { GameRulebook } from "@/lib/game-page"
import { useGameAlert } from "@/lib/use-game-alert"
import { useFavorite } from "./game-favorite-mark"
import { PlayButton } from "./play-button"
import type { PlaySetup } from "./play-sheet"

// A game's page on a phone, the way a native app has it, has two bars. At its top, a round button that goes back to the games at the left, and at the right one capsule with the favourite of a member (`FavoriteAction`) and the menu of the game, which the capsule turns into (`NavbarActionMenu`). It is fixed (`GamePhoneBar`, under
// `md`): for a visitor who is not signed in, in place of the site's bar, whose sign-in is then a row of the menu (`SiteHeader` leaves when this bar is there, by its `data-slot`), and for a member behind the flag `web-app-install`, in place of the row of their picture, their friends and the offer to install. A member without the
// flag keeps the site's bar, which has their dock, and has the same two islands at the top of the head, which go with the page (`GamePhoneRow`, under `sm`). At its foot (`GameFootBar`), for everybody, in place of a member's tabs: Play (`PlayButton`, which opens the sheet of the three kinds of play, `PlaySheet`), or, for a game to come, a bell that asks to be told when
// it is live (`AlertAction`), and, a round button of its own beside it, the rules, which open the rulebook in the visitor's language, else the first one the game has. The menu has share, the member's own games of it (when they finished one) and the other sites: each publisher's and BoardGameGeek's, each only when the Studio has it.
// The buttons of the head are not drawn on a phone.

export type GameMenuProps = {
  slug: string
  name: string
  live: boolean
  /** What the visitor has to do before they may play this game, when it asks for an age (`PlayButton`). */
  refusal: AgeRefusal | null
  /** The visitor's language first. */
  rulebooks: readonly GameRulebook[]
  publisherSites: readonly { name: string; href: string }[]
  bgg: string | null
  /** The visitor has finished a game of it: their history has something to show. */
  played: boolean
  signedIn: boolean
}

/** Whether the bar of the page is this one: a visitor who is not signed in (or whose session the browser has not read yet, as the server draws the page), and a member behind the flag. */
function useAppBar(): boolean {
  const flag = useFeatureFlag("webAppInstall")
  return useAccount().status !== "signed-in" || flag
}

export function GamePhoneBar(props: GameMenuProps) {
  if (!useAppBar()) return null
  return (
    <div data-slot="game-phone-bar" className="contents">
      <Navbar className="fixed inset-x-0 top-0 z-40 md:hidden [&>div]:px-3">
        <Islands {...props} />
      </Navbar>
    </div>
  )
}

export function GamePhoneRow(props: GameMenuProps) {
  // Under the fixed bar, a little room that keeps the logo away from it
  if (useAppBar()) return <div aria-hidden="true" className="h-4 sm:hidden" />
  return (
    <div className="mt-2 flex items-center justify-between sm:hidden">
      <Islands {...props} />
    </div>
  )
}

/** The foot of the page on a phone: a large button, Play or the bell of a game to come, and beside it a round one, the rules. */
export function GameFootBar({ slug, name, live, refusal, rulebooks, signedIn, setup }: GameMenuProps & { setup: PlaySetup }) {
  const page = useGamePageTexts()
  const [rulebook] = rulebooks
  return (
    <NavbarActionBar>
      {live ? <PlayButton bar setup={setup} slug={slug} name={name} refusal={refusal} label={page.play} /> : <AlertAction slug={slug} signedIn={signedIn} />}
      {rulebook && (
        <NavbarIsland>
          <NavbarAction asChild aria-label={page.rules} title={page.rules}>
            <a href={rulebook.href} target="_blank" rel="noopener noreferrer" lang={rulebook.language} onClick={() => trackClient("rules_opened", { game: slug })}>
              <HugeiconsIcon icon={BookOpen01Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
            </a>
          </NavbarAction>
        </NavbarIsland>
      )}
    </NavbarActionBar>
  )
}

function Islands({ slug, name, publisherSites, bgg, played, signedIn }: GameMenuProps) {
  const locale = useSiteLocale()
  const page = useGamePageTexts()
  const t = GAME_MENU_TEXTS[locale]
  const linkCopied = useUiWords().social.linkCopied
  // Whether the menu has rows under share, besides the way in
  const rows = (signedIn && played) || publisherSites.length > 0 || bgg !== null

  // The phone's own share sheet, else the address is copied. A sheet the visitor closes is not a failure
  const share = async () => {
    const url = `${window.location.origin}${localizedPath(`/game/${slug}`, locale)}`
    if (navigator.share) {
      try {
        await navigator.share({ title: name, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success(linkCopied)
    } catch {
      toast.error(t.shareFailed)
    }
  }

  return (
    <>
      <NavbarIsland>
        <NavbarAction asChild aria-label={page.backLabel}>
          <Link href={hrefIn("/games", locale)}>
            <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
          </Link>
        </NavbarAction>
      </NavbarIsland>
      <NavbarIsland>
        {signedIn && <FavoriteAction slug={slug} />}
        <NavbarActionMenu
          trigger={
            <NavbarAction aria-label={t.more}>
              <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} className="size-5" aria-hidden="true" />
            </NavbarAction>
          }
        >
          <DropdownMenuItem className="py-2.5" onSelect={() => void share()}>
            <HugeiconsIcon icon={Share03Icon} strokeWidth={2} aria-hidden="true" />
            {t.share}
          </DropdownMenuItem>
          {rows && <DropdownMenuSeparator />}
          {signedIn && played && (
            <DropdownMenuItem asChild className="py-2.5">
              <Link href={`/career?game=${slug}#history`}>
                <HugeiconsIcon icon={Medal01Icon} strokeWidth={2} aria-hidden="true" />
                {t.history}
              </Link>
            </DropdownMenuItem>
          )}
          {publisherSites.map((site) => (
            <SiteRow key={site.href} href={site.href} icon={Store01Icon} label={t.publisher(site.name)} />
          ))}
          {bgg && <SiteRow href={bgg} icon={InformationCircleIcon} label={t.bgg} />}
          {/* This bar stands for the site's, where a visitor who is not signed in finds the way in */}
          {!signedIn && (
            <>
              {rows && <DropdownMenuSeparator />}
              <DropdownMenuItem asChild className="py-2.5">
                <Link href={`${hrefIn("/login", locale)}?next=${encodeURIComponent(localizedPath(`/game/${slug}`, locale))}`}>
                  <HugeiconsIcon icon={Login03Icon} strokeWidth={2} aria-hidden="true" />
                  {AUTH_TEXTS[locale].login.name}
                </Link>
              </DropdownMenuItem>
            </>
          )}
        </NavbarActionMenu>
      </NavbarIsland>
    </>
  )
}

/**
 * The bell of a game to come, where a live game has Play: a press asks for the e-mail of its launch, the same alert and state as the big button of the head (`useGameAlert`). A member's press is the whole of it: the bell turns into a tick, a message says so, and a second press takes it back.
 * A guest leaves their address, in the field that opens under the big button, so the page goes there.
 */
function AlertAction({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const t = useGamePageTexts()
  const locale = useSiteLocale()
  const { on, pending, press } = useGameAlert(slug, signedIn)
  const asked = signedIn && on === true

  const ask = async () => {
    if (!signedIn) {
      if (!on) await press()
      document.getElementById(HEAD_ACTION)?.scrollIntoView({ block: "center" })
      return
    }
    const problem = await press()
    if (problem) toast.error(problem)
    else if (!asked) toast.success(t.willEmail, { description: consentIn(GAME_ALERT_CONSENTS, locale) })
  }

  return (
    <NavbarMainAction quiet={asked} title={asked ? t.soonStop : undefined} aria-pressed={signedIn ? asked : undefined} disabled={on === null || pending} data-cta="game_alert" data-cta-game={slug} onClick={() => void ask()}>
      <HugeiconsIcon icon={asked ? Tick02Icon : Notification01Icon} strokeWidth={2} className="size-5 shrink-0" aria-hidden="true" />
      <span className="truncate">{asked ? t.willEmail : t.notifyLive}</span>
    </NavbarMainAction>
  )
}

/** The favourite of a member: the mark, filled when the game is one of theirs, a press adding or removing it. Nothing when the favourites cannot be read. */
function FavoriteAction({ slug }: { slug: string }) {
  const { status, on, label, toggle } = useFavorite(slug)
  if (status === "none") return null
  return (
    <NavbarAction aria-label={label} title={label} aria-pressed={on} disabled={status === "unknown"} onClick={() => void toggle()}>
      <FavoriteMarkIcon on={on} className="size-5" />
    </NavbarAction>
  )
}

/** A row that leads to another site, in a new tab, as its arrow says. */
function SiteRow({ icon, label, ...props }: Omit<React.ComponentProps<"a">, "children"> & { icon: IconSvgElement; label: string; "data-cta"?: string; "data-cta-game"?: string }) {
  return (
    <DropdownMenuItem asChild className="py-2.5">
      <a target="_blank" rel="noopener noreferrer" {...props}>
        <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" />
        <span className="truncate">{label}</span>
        <HugeiconsIcon icon={ExternalLinkIcon} strokeWidth={2} className="ml-auto text-muted-foreground" aria-hidden="true" />
      </a>
    </DropdownMenuItem>
  )
}

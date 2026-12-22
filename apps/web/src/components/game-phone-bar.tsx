"use client"

import Link from "next/link"
import { ArrowLeft02Icon, BookOpen01Icon, ExternalLinkIcon, InformationCircleIcon, Medal01Icon, MoreHorizontalIcon, Share03Icon, ShoppingBag01Icon, Store01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import type { AgeRefusal } from "@pbgo/accounts"
import { useAccount } from "@pbgo/accounts/client"
import { trackClient, useFeatureFlag } from "@pbgo/analytics/client"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@pbgo/ui/platform/dropdown-menu"
import { FavoriteStarIcon } from "@pbgo/ui/platform/favorite-star"
import { Navbar, NavbarAction, NavbarIsland } from "@pbgo/ui/platform/navbar"
import { toast } from "@pbgo/ui/platform/sonner"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { GAME_MENU_TEXTS } from "@/lib/i18n/game-menu"
import { hrefIn, localizedPath } from "@/lib/i18n/locales"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import type { GameRulebook } from "@/lib/game-page"
import { useFavorite } from "./game-favorite-star"
import { PlayButton } from "./play-button"

// The top of a game's page on a phone, the way a native app has it: a round button that goes back to the games at the left, and at the right one capsule with Play (the menu of the big button, `PlayButton`; a game to come has none) and the menu of the game. In the installed app's look (a member, behind the flag
// `web-app-install`) it is the bar of the page, fixed, in place of the row of the member's picture, their friends and the offer to install (`GamePhoneBar`, under `md`). Anybody else keeps the site's bar, which has the sign-in, and has the same two islands at the top of the head,
// which go with the page (`GamePhoneRow`, under `sm`: from there the navbar has the way back and the row of buttons has the star).
// The menu starts with three tiles side by side, the rules, the favourite (a member) and share, then has a row each for the member's own games of it (when they finished one) and the other sites: each publisher's, the shop's page and BoardGameGeek's, each only when the
// Studio has it. The rules open the rulebook in the visitor's language, else the first one the game has. The buttons of the head have neither the rules nor the star on a phone.

export type GameMenuProps = {
  slug: string
  name: string
  live: boolean
  /** What the visitor has to do before they may play this game, when it asks for an age (`PlayButton`). */
  refusal: AgeRefusal | null
  /** The visitor's language first. */
  rulebooks: readonly GameRulebook[]
  publisherSites: readonly { name: string; href: string }[]
  shop: string | null
  bgg: string | null
  /** The visitor has finished a game of it: their history has something to show. */
  played: boolean
  signedIn: boolean
}

/** Whether the page has the bar of the app: a signed-in member, behind the flag. */
function useAppBar(): boolean {
  const flag = useFeatureFlag("webAppInstall")
  return useAccount().status === "signed-in" && flag
}

export function GamePhoneBar(props: GameMenuProps) {
  if (!useAppBar()) return null
  return (
    <Navbar className="fixed inset-x-0 top-0 z-40 md:hidden [&>div]:px-3">
      <Islands {...props} />
    </Navbar>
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

function Islands({ slug, name, live, refusal, rulebooks, publisherSites, shop, bgg, played, signedIn }: GameMenuProps) {
  const locale = useSiteLocale()
  const page = useGamePageTexts()
  const t = GAME_MENU_TEXTS[locale]
  const linkCopied = useUiWords().social.linkCopied
  const [rulebook] = rulebooks
  const rows = (signedIn && played) || publisherSites.length > 0 || shop !== null || bgg !== null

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
        {live && <PlayButton compact slug={slug} name={name} refusal={refusal} label={page.play} />}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <NavbarAction aria-label={t.more}>
              <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} className="size-5" aria-hidden="true" />
            </NavbarAction>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={10} className="w-72 max-w-[calc(100vw-1.5rem)]">
            <div className="flex">
              {rulebook && (
                <DropdownMenuItem asChild className={TILE}>
                  <a href={rulebook.href} target="_blank" rel="noopener noreferrer" onClick={() => trackClient("rules_opened", { game: slug })}>
                    <HugeiconsIcon icon={BookOpen01Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
                    {page.rules}
                  </a>
                </DropdownMenuItem>
              )}
              {signedIn && <FavoriteTile slug={slug} text={t.favorite} />}
              <DropdownMenuItem className={TILE} onSelect={() => void share()}>
                <HugeiconsIcon icon={Share03Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
                {t.share}
              </DropdownMenuItem>
            </div>
            {rows && <DropdownMenuSeparator />}
            {signedIn && played && (
              <DropdownMenuItem asChild className="py-2.5">
                <Link href={`/me/career?game=${slug}`}>
                  <HugeiconsIcon icon={Medal01Icon} strokeWidth={2} aria-hidden="true" />
                  {t.history}
                </Link>
              </DropdownMenuItem>
            )}
            {publisherSites.map((site) => (
              <SiteRow key={site.href} href={site.href} icon={Store01Icon} label={t.publisher(site.name)} />
            ))}
            {shop && <SiteRow href={shop} icon={ShoppingBag01Icon} label={page.buy} data-cta="buy" data-cta-game={slug} />}
            {bgg && <SiteRow href={bgg} icon={InformationCircleIcon} label={t.bgg} />}
          </DropdownMenuContent>
        </DropdownMenu>
      </NavbarIsland>
    </>
  )
}

/** A tile at the top of the menu: its icon over its word, the tiles sharing the width. */
const TILE = "min-w-0 flex-1 flex-col justify-center gap-1.5 px-1 py-3 text-center"

/** The favourite of a member: the star, filled when the game is one of theirs. The menu stays open, so that the star is seen to change. Nothing when the favourites cannot be read. */
function FavoriteTile({ slug, text }: { slug: string; text: string }) {
  const { status, on, label, toggle } = useFavorite(slug)
  if (status === "none") return null
  return (
    <DropdownMenuItem
      className={TILE}
      aria-label={label}
      disabled={status === "unknown"}
      onSelect={(event) => {
        event.preventDefault()
        void toggle()
      }}
    >
      {/* A row under the pointer turns everything in it white, the drawing of the star included: the red is put on both */}
      <FavoriteStarIcon on={on} className={on ? "size-5 text-piece-red! *:text-piece-red!" : "size-5"} />
      {text}
    </DropdownMenuItem>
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

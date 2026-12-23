"use client"

import { Download04Icon, ExternalLinkIcon, InformationCircleIcon, Logout03Icon, Medal01Icon, Settings02Icon, SparklesIcon, UserIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { initialsOf, PROVIDER_NAMES, type Account } from "@pbgo/accounts"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@pbgo/ui/platform/dropdown-menu"
import { PresenceDot } from "@pbgo/ui/platform/friends-panel"
import { InstallAppDialog, useInstallApp } from "@/components/install-app"
import { OwnName } from "@/components/own-name"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { INSTALL_TEXTS } from "@/lib/i18n/install"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { hrefIn } from "@/lib/i18n/locales"
import { GAME_SETTINGS_PATH, SETTINGS_PATH } from "@/lib/settings-paths"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** The icon at the start of a row of the menu */
const RowIcon = ({ icon }: { icon: typeof UserIcon }) => <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" className="size-4 shrink-0" />

type Place = { side: "bottom" | "left"; align: "start" | "end"; sideOffset: number; alignOffset: number }

/** Under the picture, to its end */
const UNDER: Place = { side: "bottom", align: "end", sideOffset: 4, alignOffset: 0 }

/**
 * The menu of the account, which opens from its trigger (`children`: a button, the visitor's picture): at the top, their picture, big, with the dot of their presence, their name with its tag (`OwnName`) and the
 * word that says it, then, each with its icon, the pages of their account, a section of the site (What's new, the changelog, About in the installed app, which has no footer, and the row that installs the web app, where the browser can: `useInstallApp`) and Sign out. Sign out is a form that posts to `/logout`, never a link: nothing but a click may end a session. It opens under the picture, to its
 * end, in the bar of the navbar; and, where the picture is the head of a side panel that is open (`beside`: what the panel is, a selector the trigger is inside of), it opens beside the panel instead, to
 * its left, overlapping it by 16px (the edge of what the panel holds) and 12px under its top, as the Riot Client's does. Where it goes is read as it opens: the panel is where it is then.
 *
 * On the screen of a game (`game`: the rows of the game, which core draws, see `HudMenu`) they come first, under the head and above the pages of the account, which then open in a new tab: a click on one must not take the
 * visitor away from the table they are playing at. The settings are the exception: they open as a window over the board, at the address that the games' window answers (`GAME_SETTINGS_PATH`), and closing it leaves the board as it was.
 */
export function AccountMenu({ account, beside, game, onFriends, onLeave, children }: { account: Account; beside?: string; game?: ReactNode; /** Opens the panel of the friends: a row of its own where the bar has no button for it (the screen of a game on a phone) */ onFriends?: () => void; /** The menu is in the member's own space on a phone (`SideView`), which says who they are: the menu has no head, and a page picked closes the space, even the page they are on */ onLeave?: () => void; children: ReactNode }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const locale = useSiteLocale()
  const t = SETTINGS_TEXTS[locale]
  const [place, setPlace] = useState<Place>(UNDER)
  // The offer to install the web app, where the browser can (`useInstallApp`): its window, where the browser has none, is drawn outside the menu, which closes as it opens
  const { way: installable, install } = useInstallApp()
  const [installHelp, setInstallHelp] = useState(false)

  function onOpenChange(next: boolean) {
    if (!next) return
    const button = trigger.current
    const panel = beside && button ? button.closest(beside) : null
    if (!button || !panel) return setPlace(UNDER)
    const at = button.getBoundingClientRect()
    const box = panel.getBoundingClientRect()
    setPlace({ side: "left", align: "start", sideOffset: at.left - box.left - 16, alignOffset: box.top - at.top + 12 })
  }

  // On the screen of a game the pages of the account open in a new tab, and say so
  const away = game ? ({ target: "_blank", rel: "noopener noreferrer" } as const) : {}
  const arrow = game ? <HugeiconsIcon icon={ExternalLinkIcon} strokeWidth={2} aria-hidden="true" className="ml-auto size-3.5 text-muted-foreground" /> : null

  return (
    <>
      <DropdownMenu onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild ref={trigger}>
          {children}
        </DropdownMenuTrigger>
        <DropdownMenuContent side={place.side} align={place.align} sideOffset={place.sideOffset} alignOffset={place.alignOffset} className="w-72">
          {!onLeave && (
            <>
              <DropdownMenuLabel className="flex flex-col items-start gap-3 px-2 pt-2 pb-1.5">
                <Avatar size="xl">
                  {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" referrerPolicy="no-referrer" />}
                  <AvatarFallback>{initialsOf(account.nickname)}</AvatarFallback>
                  <PresenceDot status="online" />
                </Avatar>
                <span className="flex max-w-full flex-col gap-0.5">
                  <OwnName account={account} className="text-base text-foreground" />
                  <span className="truncate text-xs">{t.menu.online}</span>
                  <span className="truncate text-xs">{account.email ?? (account.provider ? t.menu.signedInWith(PROVIDER_NAMES[account.provider]) : t.menu.demo)}</span>
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          {game && (
            <>
              {game}
              <DropdownMenuSeparator />
            </>
          )}
          {onFriends && (
            <DropdownMenuItem onSelect={onFriends}>
              <RowIcon icon={UserMultipleIcon} />
              {PROFILE_TEXTS[locale].friends}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href="/me/profile" {...away} onClick={onLeave}>
              <RowIcon icon={UserIcon} />
              {t.menu.profile}
              {arrow}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/me/career" {...away} onClick={onLeave}>
              <RowIcon icon={Medal01Icon} />
              {t.menu.career}
              {arrow}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`${game ? GAME_SETTINGS_PATH : SETTINGS_PATH}/account`} onClick={onLeave}>
              <RowIcon icon={Settings02Icon} />
              {t.settings}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={hrefIn("/changelog", locale)} {...away} onClick={onLeave}>
              <RowIcon icon={SparklesIcon} />
              {CHROME_TEXTS[locale].tabs.whatsNew}
              {arrow}
            </Link>
          </DropdownMenuItem>
          {/* The installed app has no footer, and a member's bar has no About tab: the page is reached from here */}
          <DropdownMenuItem asChild className="hidden standalone:flex">
            <Link href={hrefIn("/about", locale)} {...away} onClick={onLeave}>
              <RowIcon icon={InformationCircleIcon} />
              {CHROME_TEXTS[locale].tabs.about}
              {arrow}
            </Link>
          </DropdownMenuItem>
          {installable && (
            <DropdownMenuItem onSelect={async () => (await install()) || setInstallHelp(true)}>
              <RowIcon icon={Download04Icon} />
              {INSTALL_TEXTS[locale].action}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <form action="/logout" method="post">
            <DropdownMenuItem asChild>
              <button type="submit" className="w-full">
                <RowIcon icon={Logout03Icon} />
                {t.signOut}
              </button>
            </DropdownMenuItem>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
      <InstallAppDialog way={installable} open={installHelp} onOpenChange={setInstallHelp} locale={locale} />
    </>
  )
}

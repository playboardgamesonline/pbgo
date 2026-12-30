"use client"

import { HoverLink as Link } from "@/components/hover-link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { CreditCardIcon, Idea01Icon, Logout01Icon, LockIcon, Notification01Icon, PaletteIcon, TranslationIcon, UniversalAccessCircleIcon, UserIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@pbgo/ui/utils"
import { SPACE_ROW, SpaceRowContent, SpaceRows } from "@/components/space-rows"
import { GAME_SETTINGS_PATH, SETTINGS_PATH } from "@/lib/settings-paths"
import { BILLING_OPEN, NOTIFICATIONS_OPEN } from "@/site"
import { SETTINGS_TEXTS, type SettingsTexts } from "@/lib/i18n/settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** A section of the settings: its name in the address, what it is called, its icon, and whether it exists for now (`open`, which a section that is hidden says is false: no entry here, and its address shows the 404 page). */
type Section = { slug: Exclude<keyof SettingsTexts["nav"], "experience">; icon: typeof UserIcon; open?: boolean }

/**
 * The sections of the settings, in two groups, in the owner's order. The first is the member and their account: who they are and how they get in, and who sees what and what is kept; what they pay (`BILLING_OPEN`) and what reaches them
 * (`NOTIFICATIONS_OPEN`) have their place between the two and are hidden for now. The second, under a quiet label of its own, is how the site is for them, whoever they are: how it looks, what makes it easier to use, the helpers of the games, its language and its
 * clock. Sign out ends the list, the way the sidebar of the apps the owner pointed to ends.
 */
const GROUPS: readonly { label: "experience" | null; sections: readonly Section[] }[] = [
  {
    label: null,
    sections: [
      { slug: "account", icon: UserIcon },
      { slug: "billing", icon: CreditCardIcon, open: BILLING_OPEN },
      { slug: "notifications", icon: Notification01Icon, open: NOTIFICATIONS_OPEN },
      { slug: "privacy", icon: LockIcon },
    ],
  },
  {
    label: "experience",
    sections: [
      { slug: "appearance", icon: PaletteIcon },
      { slug: "accessibility", icon: UniversalAccessCircleIcon },
      { slug: "helpers", icon: Idea01Icon },
      { slug: "language", icon: TranslationIcon },
    ],
  },
]

/**
 * The way from one section of the settings to the next, the sidebar of the settings window: a column at the left from `md`, a row that scrolls sideways above the section on a phone (with no scrollbar, and never up or down), the current one lit
 * (`aria-current`). The second group starts under its label in the column and after a hairline in the row, and Sign out, a form that posts to `/logout` (nothing but a click may end a session), is the last item, at the foot of the column.
 * Each section is a page of its own, so that a link (the e-mail that confirms a new address) can lead straight to it; they are links and not `Tabs`, and they replace the entry of the history instead of adding one, so that closing the window
 * goes back to the page it opened over. On a phone the row is wider than the screen, so it is scrolled to bring the current section to its middle when a page opens (the row itself, never the page).
 */
export function SettingsNav({ className }: { className?: string }) {
  const pathname = usePathname()
  // Over a game's screen the window is at the alias, and its sections too: a link to the settings' own address would be answered by the hub's window, which leaves the game's page
  const base = pathname.startsWith(`${GAME_SETTINGS_PATH}/`) ? GAME_SETTINGS_PATH : SETTINGS_PATH
  const row = useRef<HTMLElement>(null)
  const t = SETTINGS_TEXTS[useSiteLocale()]
  useEffect(() => {
    const nav = row.current
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return
    nav.scrollTo({ left: nav.scrollLeft + current.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - current.offsetWidth) / 2 })
  }, [pathname])
  const item = "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm whitespace-nowrap transition-colors duration-fast outline-none focus-visible:ring-3 focus-visible:ring-ring/30 max-md:focus-visible:ring-inset"
  return (
    <nav ref={row} aria-label={t.settings} className={cn("flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] md:flex-col md:overflow-visible [&::-webkit-scrollbar]:hidden", className)}>
      {GROUPS.map((group, index) => (
        <div key={group.label ?? index} className="contents">
          {index > 0 && <span aria-hidden="true" className="mx-2 my-2 w-px shrink-0 bg-border md:hidden" />}
          {group.label && <p className="hidden px-3 pt-6 pb-1 text-sm text-muted-foreground md:block">{t.nav[group.label]}</p>}
          {group.sections.filter((section) => section.open !== false).map((section) => {
            const href = `${base}/${section.slug}`
            const current = pathname.startsWith(href)
            return (
              <Link
                key={section.slug}
                href={href}
                replace
                aria-current={current ? "page" : undefined}
                className={cn(item, "text-muted-foreground hover:bg-muted/50 hover:text-foreground", current && "bg-muted text-foreground")}
              >
                <HugeiconsIcon icon={section.icon} strokeWidth={2} className="size-4 shrink-0" aria-hidden="true" />
                {t.nav[section.slug]}
              </Link>
            )
          })}
        </div>
      ))}
      <span aria-hidden="true" className="mx-2 my-2 w-px shrink-0 bg-border md:hidden" />
      <form action="/logout" method="post" className="contents">
        <button type="submit" className={cn(item, "cursor-pointer text-destructive hover:bg-destructive/10 md:mt-auto")}>
          <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} className="size-4 shrink-0" aria-hidden="true" />
          {t.signOut}
        </button>
      </form>
    </nav>
  )
}

/**
 * The same sections as a screen of the member's space on a phone (`/me/space/settings`), between their profile and a section: a card of rows for each group, then Sign out in a card of its own. A row opens its section as the next screen, so it adds an entry to the history and going back leads here.
 */
export function SettingsList() {
  const t = SETTINGS_TEXTS[useSiteLocale()]
  return (
    <nav aria-label={t.settings} className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(--spacing(8)+env(safe-area-inset-bottom))]">
      {GROUPS.map((group, index) => (
        <SpaceRows key={group.label ?? index} label={group.label ? t.nav[group.label] : undefined}>
          {group.sections.filter((section) => section.open !== false).map((section) => (
            <Link key={section.slug} href={`${SETTINGS_PATH}/${section.slug}`} scroll={false} className={SPACE_ROW}>
              <SpaceRowContent icon={section.icon} label={t.nav[section.slug]} />
            </Link>
          ))}
        </SpaceRows>
      ))}
      <form action="/logout" method="post">
        <SpaceRows>
          <button type="submit" className={cn(SPACE_ROW, "text-destructive")}>
            <SpaceRowContent icon={Logout01Icon} label={t.signOut} leads={false} />
          </button>
        </SpaceRows>
      </form>
    </nav>
  )
}

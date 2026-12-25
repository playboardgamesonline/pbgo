"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { UserMultipleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { GuestMenu } from "@pbgo/core/components/game/game-menu"
import type { HudMenu } from "@pbgo/core/components/game/hud-dock"
import { Button } from "@pbgo/ui/platform/button"
import { FriendsButton } from "@pbgo/ui/platform/friends-bar"
import { Separator } from "@pbgo/ui/platform/separator"
import { SocialDock, SocialDockIdentity } from "@pbgo/ui/platform/social-dock"
import { SocialPanelToggle } from "@pbgo/ui/platform/social-panel"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { hrefIn } from "@/lib/i18n/locales"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { useSiteLocale } from "@/lib/i18n/site-locale"
import { SOCIAL_TEXTS } from "@/lib/i18n/social"
import { useGamePanel } from "@/lib/game-panel"

/**
 * The social dock of a visitor who is not signed in, on the screen of a game: the same pill as a member's (`SiteSocial`), the friends at the left, a line, then their picture, which opens the menu of the game. A guest has no friends to see, so the
 * button is its icon alone and the panel it opens says what an account gives and leads to the sign-in, which comes back to this table: the seat is the browser's cookie and is still theirs. On a phone the dock is the picture alone, whose menu has a row that opens the panel.
 */
export function GuestSocial({ menu, name }: { menu: HudMenu; name: string }) {
  const locale = useSiteLocale()
  const t = SOCIAL_TEXTS[locale]
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const { pictureOnly, openWidth, margin } = useGamePanel(true)
  const toggle = useRef<HTMLButtonElement>(null)
  const friends = useRef<HTMLButtonElement>(null)
  // The panel is opened by the friends and closed by a button that is there only while it is open: the focus goes from one to the other
  const show = () => {
    setOpen(true)
    requestAnimationFrame(() => toggle.current?.focus())
  }
  const fold = () => {
    setOpen(false)
    requestAnimationFrame(() => friends.current?.focus())
  }
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[data-slot="dropdown-menu-content"], [data-slot="dialog-content"]')) fold()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <SocialDock
      open={open}
      pictureOnly={pictureOnly}
      toggleWhenOpen
      openWidth={openWidth}
      margin={margin}
      games={
        <>
          <FriendsButton ref={friends} friends={[]} aria-expanded={open} onClick={show} />
          <Separator orientation="vertical" className="mr-2 data-vertical:h-6 data-vertical:self-center" />
        </>
      }
      profile={
        <GuestMenu menu={menu} name={name} align={open ? "start" : "end"} friends={pictureOnly && !open ? { label: PROFILE_TEXTS[locale].friends, onOpen: show } : undefined}>
          <SocialDockIdentity>
            <span className="ph-mask truncate text-lg leading-tight font-strong text-foreground">{name}</span>
            <span className="truncate text-xs text-muted-foreground">{t.online}</span>
          </SocialDockIdentity>
        </GuestMenu>
      }
      toggle={<SocialPanelToggle ref={toggle} open={open} aria-controls="social-panel" onClick={() => (open ? fold() : show())} />}
    >
      <div id="social-panel" className="flex h-full flex-col items-center justify-center gap-6 px-8 pb-14 text-center">
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-muted text-foreground">
          <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} className="size-6" />
        </span>
        <div className="flex flex-col gap-2">
          <p className="font-heading text-lg text-foreground">{t.guestTitle}</p>
          <p className="text-sm text-balance text-muted-foreground">{t.guestText}</p>
        </div>
        <Button asChild size="lg">
          {/* A plain link: the sign-in is the hub's, another root layout */}
          <a href={`${hrefIn("/login", locale)}?next=${encodeURIComponent(pathname)}`}>{CHROME_TEXTS[locale].signIn}</a>
        </Button>
      </div>
    </SocialDock>
  )
}

"use client"

import { createContext, useContext, useState, type MouseEvent, type ReactNode } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { usePathname, useRouter } from "next/navigation"
import { Settings02Icon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { motion } from "motion/react"
import { SPRING_SHEET } from "@pbgo/ui/motion"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { SideView } from "@pbgo/ui/platform/side-view"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { directionOf } from "@/lib/i18n/locales"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { SiteLocaleProvider, useCookieLocale } from "@/lib/i18n/site-locale"
import { getPageUnder, SPACE_PATH, SPACE_SETTINGS_PATH, useMemberPhone, useSocialOffer } from "@/lib/member-space"
import { SETTINGS_PATH } from "@/lib/settings-paths"

/** The screens of the space, from the first to the last: each opens from the one before it. */
type Screen = "profile" | "settings" | "section"

const InSpaceContext = createContext(false)

/** Whether what is drawn is in the member's space on a phone, which has the frame of the settings: they draw no window of their own there (`SettingsModal`). */
export const useInSpace = () => useContext(InSpaceContext)

const screenOf = (pathname: string): Screen | null => {
  if (pathname === SPACE_PATH) return "profile"
  if (pathname === SPACE_SETTINGS_PATH) return "settings"
  return pathname.startsWith(`${SETTINGS_PATH}/`) ? "section" : null
}

/**
 * The member's own space on a phone, over the page they are on: one view that comes from the right (`SideView`) with three screens, one behind the other: their profile (`/me/space`, from their picture), the list of the sections of their settings (`/me/space/settings`, from the button at the top right of the profile) and a section (`/me/settings/**`, from the list, or from any link of the site). The profile has their friends and messages beside that button.
 * It is the layout of the `@modal` slot over both addresses, so it stays while the member goes from one screen to the other, the new one coming in from its side. Going back leads to the screen they came from, and out of the space from the one it opened on. The view leaves first and the address follows, as with a table's sheet (`CreateSheet`).
 * On a wider window it draws what it is given as it is: the settings are their own window there, and the two other screens draw nothing.
 */
export function MemberSpace({ children }: { children: ReactNode }) {
  const router = useRouter()
  const phone = useMemberPhone()
  const locale = useCookieLocale()
  const screen = screenOf(usePathname())
  const social = useSocialOffer()
  // The screens that are open, the last one in view: each is an entry of the history that the space added. Closed, it keeps the ones it had, which it shows while it leaves
  const [open, setOpen] = useState<{ screens: readonly Screen[]; inView: Screen | null; from: "end" | "start" | null }>({ screens: screen ? [screen] : [], inView: screen, from: null })
  const [closing, setClosing] = useState(false)
  if (open.inView !== screen) {
    if (screen === null) {
      setOpen({ ...open, inView: null })
      setClosing(false)
    } else {
      const before = open.inView === null ? [] : open.screens
      const at = before.indexOf(screen)
      setOpen({ screens: at < 0 ? [...before, screen] : before.slice(0, at + 1), inView: screen, from: before.length === 0 ? null : at < 0 ? "end" : "start" })
    }
  }

  if (!phone) return screen === "section" ? children : null

  const back = () => (open.screens.length > 1 ? router.back() : setClosing(true))
  const closed = () => {
    if (screen !== null) window.history.go(-open.screens.length)
  }
  // A link to the very page that is under the space closes it: Next never ends a navigation that leads to the page a slot was opened over
  const follow = (event: MouseEvent) => {
    const link = (event.target as Element).closest("a")
    if (!link || link.origin !== window.location.origin || link.search || link.pathname !== getPageUnder()) return
    event.preventDefault()
    event.stopPropagation()
    setClosing(true)
  }
  // The address may have moved on while the view leaves: it keeps the screen it had
  const view = screen ?? open.screens.at(-1) ?? "profile"

  return (
    <SiteLocaleProvider locale={locale}>
      <SideView
        open={screen !== null && !closing}
        onClose={back}
        onClosed={closed}
        title={view === "profile" ? SETTINGS_TEXTS[locale].menu.profile : SETTINGS_TEXTS[locale].settings}
        // A section has its own title, at its head
        showTitle={view === "settings"}
        backLabel={GAME_PAGE_TEXTS[locale].back}
        action={
          view === "profile" && (
            <div className="flex items-center gap-2">
              {social && (
                <Button variant="secondary" size="icon-lg" className="relative size-12 rounded-full" aria-label={PROFILE_TEXTS[locale].friends} onClick={social.open}>
                  <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} className="size-5.5" />
                  {social.waiting > 0 && (
                    <Badge variant="notification" className="absolute -top-1 -right-1">
                      {social.waiting}
                    </Badge>
                  )}
                </Button>
              )}
              <Button asChild variant="secondary" size="icon-lg" className="size-12 rounded-full">
                <Link href={SPACE_SETTINGS_PATH} scroll={false} aria-label={SETTINGS_TEXTS[locale].settings}>
                  <HugeiconsIcon icon={Settings02Icon} strokeWidth={2} className="size-5.5" />
                </Link>
              </Button>
            </div>
          )
        }
      >
        {/* The view is drawn outside the page, whose language and direction it says again */}
        <div lang={locale} dir={directionOf(locale)} onClickCapture={follow} className="flex min-h-0 flex-1 flex-col">
          <InSpaceContext.Provider value={true}>
            <motion.div
              key={view}
              className="flex min-h-0 flex-1 flex-col"
              initial={open.from ? { x: open.from === "end" ? "40%" : "-40%", opacity: 0 } : false}
              animate={{ x: 0, opacity: 1 }}
              transition={SPRING_SHEET}
            >
              {children}
            </motion.div>
          </InSpaceContext.Provider>
        </div>
      </SideView>
    </SiteLocaleProvider>
  )
}

/** A screen of the space while it is asked for. A wider window, where the settings are a window of their own, shows nothing. */
export function SpaceLoading() {
  if (!useInSpace()) return null
  return (
    <div className="flex flex-1 items-center justify-center text-muted-foreground">
      <Spinner className="size-6" />
    </div>
  )
}

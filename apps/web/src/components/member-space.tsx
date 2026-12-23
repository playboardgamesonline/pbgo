"use client"

import { createContext, useContext, useState, type MouseEvent, type ReactNode } from "react"
import Link from "next/link"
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
import { getPageUnder, SPACE_PATH, useMemberPhone, useSocialOffer } from "@/lib/member-space"
import { SETTINGS_PATH } from "@/lib/settings-paths"

type Screen = "profile" | "settings"

const InSpaceContext = createContext(false)

/** Whether what is drawn is in the member's space on a phone, which has the frame of the settings: they draw no window of their own there (`SettingsModal`). */
export const useInSpace = () => useContext(InSpaceContext)

const screenOf = (pathname: string): Screen | null => (pathname === SPACE_PATH ? "profile" : pathname.startsWith(`${SETTINGS_PATH}/`) ? "settings" : null)

/**
 * The member's own space on a phone, over the page they are on: one view that comes from the right (`SideView`) with two screens, their profile (`/me/space`, from their picture) and their settings (`/me/settings/**`, from the button at the top right of the profile, or from any link of the site). The profile has their friends and messages beside that button.
 * It is the layout of the `@modal` slot over both addresses, so it stays while the member goes from one screen to the other, the new one coming in from its side. Going back from the settings leads to the profile when they came from it, and out of the space else. The view leaves first and the address follows, as with a table's sheet (`CreateSheet`).
 * On a wider window it draws what it is given as it is: the settings are their own window there, and the space has no page (the profile takes its place).
 */
export function MemberSpace({ children }: { children: ReactNode }) {
  const router = useRouter()
  const phone = useMemberPhone()
  const locale = useCookieLocale()
  const screen = screenOf(usePathname())
  const social = useSocialOffer()
  const [shown, setShown] = useState<{ screen: Screen | null; fromProfile: boolean; moved: boolean }>({ screen, fromProfile: false, moved: false })
  const [closing, setClosing] = useState(false)
  if (shown.screen !== screen) {
    setShown({ screen, fromProfile: screen === "settings" && shown.screen === "profile", moved: shown.screen !== null && screen !== null })
    if (screen === null) setClosing(false)
  }

  if (!phone) return screen === "profile" ? null : children

  const back = () => (screen === "settings" && shown.fromProfile ? router.back() : setClosing(true))
  // The entries of the history that the space added: one, or two for the settings opened from the profile (their sections replace one another)
  const closed = () => {
    if (screen !== null) window.history.go(shown.fromProfile ? -2 : -1)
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
  const settings = (screen ?? shown.screen) === "settings"

  return (
    <SiteLocaleProvider locale={locale}>
      <SideView
        open={screen !== null && !closing}
        onClose={back}
        onClosed={closed}
        title={settings ? SETTINGS_TEXTS[locale].settings : SETTINGS_TEXTS[locale].menu.profile}
        showTitle={settings}
        backLabel={GAME_PAGE_TEXTS[locale].back}
        action={
          !settings && (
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
                <Link href={`${SETTINGS_PATH}/account`} scroll={false} aria-label={SETTINGS_TEXTS[locale].settings}>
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
              key={settings ? "settings" : "profile"}
              className="flex min-h-0 flex-1 flex-col"
              initial={shown.moved ? { x: settings ? "40%" : "-40%", opacity: 0 } : false}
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

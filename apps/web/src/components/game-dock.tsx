"use client"

import type { ReactNode } from "react"
import { useAccount } from "@pbgo/accounts/client"
import { HudDockProvider, type HudMenu } from "@pbgo/core/components/game/hud-dock"
import { GuestSocial } from "@/components/guest-social"
import { SiteSocial } from "@/components/site-social"
import { SiteLocaleProvider, useCookieLocale } from "@/lib/i18n/site-locale"

/**
 * The dock of the visitor's social panel at the top right of a game's screen, the one the hub's navbar has, whose picture opens the menu of the game (core's `HudMenu`: its sound, its setup, its rules, the way out…) above the pages of
 * their account, which keeps their language, their cookies and the legal notice (`site` is not drawn). A visitor who is not signed in has the same dock (`GuestSocial`), with those three in the menu and, in the panel, the way to sign in. While the browser has not read its session the place is kept and nothing is drawn, so that a signed-in visitor never sees the bar change.
 */
function GameDock({ menu, guest }: { menu: HudMenu; guest: string }) {
  const account = useAccount()
  // A game's screen has one address for every language: the dock is in the one the visitor picked, which the cookie keeps
  const locale = useCookieLocale()
  if (account.status === "loading") return <div aria-hidden="true" className="h-14" />
  return (
    <>
      <SiteLocaleProvider locale={locale}>
        {account.status === "signed-out" ? <GuestSocial menu={menu} name={guest} /> : <SiteSocial account={account.account} game={menu.game} />}
      </SiteLocaleProvider>
      {menu.windows}
    </>
  )
}

/** Gives core the dock of the app for the screens of a game (`HudDockProvider`), mounted by the layout of the games. */
export function GameDockProvider({ children }: { children: ReactNode }) {
  return <HudDockProvider value={GameDock}>{children}</HudDockProvider>
}

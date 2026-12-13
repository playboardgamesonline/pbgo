import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { BrowserNotificationsRow } from "@/components/browser-notifications-row"
import { GameAlertsList } from "@/components/game-alerts-list"
import { NewsletterRow } from "@/components/newsletter-row"
import { PreferenceRow } from "@/components/preference-row"
import { SettingsGroup, SettingsPage } from "@/components/settings-page"
import { BROWSER_NOTIFICATIONS_OPEN, NOTIFICATIONS_OPEN } from "@/site"

export const metadata: Metadata = { title: "Notification settings" }

/**
 * The Notifications section of the settings, in two groups: what the site shows (the notice of a game that went live, on the pages of the hub: `notifyNewGames`, kept in the account) and what it e-mails (the games the member asked to be told
 * about when they go live, each with a button that takes it back: `GameAlertsList`, `game_alerts`). The browser notifications of PLT-24 (a game that waits, a friend's invitation) keep their rows for the day they are shown, hidden while
 * `BROWSER_NOTIFICATIONS_OPEN` (`apps/web/src/site.ts`) is false: a switch that changes nothing is not drawn. The newsletter's switch heads the e-mail group (`NewsletterRow`, `marketing_consents`).
 */
export default async function NotificationSettingsPage() {
  if (!NOTIFICATIONS_OPEN) notFound()
  const account = await requireAccount("/me/settings/notifications")
  const demo = isDemoAccount(account)

  return (
    <SettingsPage title="Notifications">
      <SettingsGroup title="On the site">
        <PreferenceRow name="notifyNewGames" title="New games" description="A notice at the top of the page when a game goes live." initial={account.preferences.notifyNewGames} demo={demo} />
      </SettingsGroup>
      <SettingsGroup title="By e-mail">
        <NewsletterRow demo={demo} />
        <GameAlertsList />
      </SettingsGroup>
      {BROWSER_NOTIFICATIONS_OPEN && (
        <SettingsGroup title="In your browser">
          <BrowserNotificationsRow />
          <PreferenceRow name="notifyTurn" title="Your turn" description="A game is waiting for you to play." initial={account.preferences.notifyTurn} demo={demo} />
          <PreferenceRow name="notifyInvites" title="Friend invites" description="A friend invites you to a table." initial={account.preferences.notifyInvites} demo={demo} />
        </SettingsGroup>
      )}
    </SettingsPage>
  )
}

import type { Metadata } from "next"
import Link from "next/link"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { Button } from "@pbgo/ui/platform/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { BlockedPlayers } from "@/components/blocked-players"
import { PreferenceRow } from "@/components/preference-row"
import { SettingsGroup, SettingsPage } from "@/components/settings-page"
import { DEMO_BLOCKED } from "@/lib/demo-data"
import { socialOf } from "@/lib/social-state"
import { CONTACT } from "@/site"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { memberLocale } from "@/lib/i18n/member-locale"

export async function generateMetadata(): Promise<Metadata> {
  return { title: SETTINGS_TEXTS[await memberLocale()].nav.privacy }
}

/**
 * The Data & Privacy section of the settings: what the other players see (the profile is public by default, and the member can hide their game history: PLT-16), the players they blocked (PLT-23: each with the button that lifts the block, read on the server, and the empty state), and
 * their data: the Privacy Policy, and a copy of what is held on them, which is asked for by e-mail as the policy says. The choice to hide the history is kept in the account and copied to the member's profile (PLT-39): the public profile then shows other players no games, records or ranks.
 */
export default async function PrivacySettingsPage() {
  const account = await requireAccount("/me/settings/privacy")
  const demo = isDemoAccount(account)
  const t = SETTINGS_TEXTS[await memberLocale()]
  const blocked = demo ? DEMO_BLOCKED : ((await socialOf(account))?.blocked ?? [])

  return (
    <SettingsPage title={t.nav.privacy}>
      <SettingsGroup title={t.yourProfile}>
        <PreferenceRow
          name="hideHistory"
          title={t.hideHistory}
          description={t.hideHistoryHelp}
          initial={account.preferences.hideHistory}
          demo={demo}
        />
      </SettingsGroup>
      <SettingsGroup title={t.blocked}>
        <BlockedPlayers blocked={blocked} />
      </SettingsGroup>
      <SettingsGroup title={t.yourData}>
        <Item>
          <ItemContent>
            <ItemTitle>{t.privacyPolicy}</ItemTitle>
            <ItemDescription>{t.privacyPolicyHelp}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button asChild variant="outline">
              <Link href="/legal/privacy">{t.read}</Link>
            </Button>
          </ItemActions>
        </Item>
        <Item>
          <ItemContent>
            <ItemTitle>{t.copy}</ItemTitle>
            <ItemDescription>{t.copyHelp}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button asChild variant="outline">
              <a href={`mailto:${CONTACT}?subject=${encodeURIComponent("A copy of my data")}`}>{t.askCopy}</a>
            </Button>
          </ItemActions>
        </Item>
      </SettingsGroup>
    </SettingsPage>
  )
}

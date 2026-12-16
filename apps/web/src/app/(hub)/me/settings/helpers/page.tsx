import type { Metadata } from "next"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { getCatalog } from "@pbgo/catalog/server"
import { aidRowsOf } from "@pbgo/core/lib/aids"
import { findGame } from "@pbgo/games/registry"
import { AidSwitches } from "@/components/aid-switches"
import { SettingsPage } from "@/components/settings-page"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { memberLocale } from "@/lib/i18n/member-locale"

export async function generateMetadata(): Promise<Metadata> {
  return { title: SETTINGS_TEXTS[await memberLocale()].nav.helpers }
}

/**
 * The Helpers section of the settings: every aid of the live games, once each, in one list (card powers, clue memory, ruled-out choices…), worded as concepts, never after a game, each with a switch. A choice is global: every aid is
 * on until the member switches it off, and then it is off in every game that has it, which is why no game is listed (there will be many). The choice is kept on their account (`pbgo_aids_off`) and copied to the device that plays
 * (docs/engine/02-components/37-aids.md). The menu of a game's screen has the same switches, for the aids of that game alone, where a guest finds them too.
 */
export default async function HelpersSettingsPage() {
  const account = await requireAccount("/me/settings/helpers")
  const demo = isDemoAccount(account)
  const t = SETTINGS_TEXTS[await memberLocale()]
  const { entries } = await getCatalog()
  const rows = aidRowsOf(entries.filter((entry) => entry.live).map((entry) => findGame(entry.slug)?.aids))
  return (
    <SettingsPage title={t.nav.helpers}>
      <AidSwitches rows={rows} initial={account.aidsOff ?? []} demo={demo} />
    </SettingsPage>
  )
}

import type { Metadata } from "next"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { getCatalog } from "@pbgo/catalog/server"
import { aidRowsOf } from "@pbgo/core/lib/aids"
import { findGame } from "@pbgo/games/registry"
import { AidSwitches } from "@/components/aid-switches"
import { SettingsPage } from "@/components/settings-page"

export const metadata: Metadata = { title: "Helpers settings" }

/**
 * The Helpers section of the settings: every aid of the live games, once each, in one list (what a card does, above the hand; the notes of Hanabi; the values a Guard can still name…), each with a switch. A choice is global: every aid is
 * on until the member switches it off, and then it is off in every game that has it, which is why no game is listed (there will be many). The choice is kept on their account (`pbgo_aids_off`) and copied to the device that plays
 * (docs/engine/02-components/37-aids.md). The menu of a game's screen has the same switches, for the aids of that game alone, where a guest finds them too.
 */
export default async function HelpersSettingsPage() {
  const account = await requireAccount("/me/settings/helpers")
  const demo = isDemoAccount(account)
  const { entries } = await getCatalog()
  const rows = aidRowsOf(entries.filter((entry) => entry.live).map((entry) => ({ name: entry.game.name, aids: findGame(entry.slug)?.aids, helpers: entry.game.helpers })))
  return (
    <SettingsPage title="Helpers">
      <AidSwitches rows={rows} initial={account.aidsOff ?? []} demo={demo} />
    </SettingsPage>
  )
}

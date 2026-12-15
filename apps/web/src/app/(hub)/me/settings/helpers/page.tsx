import type { Metadata } from "next"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { getCatalog } from "@pbgo/catalog/server"
import { aidRowsOf } from "@pbgo/core/lib/aids"
import { findGame } from "@pbgo/games/registry"
import { AidSwitches, type AidGame } from "@/components/aid-switches"
import { SettingsPage } from "@/components/settings-page"

export const metadata: Metadata = { title: "Helpers settings" }

/**
 * The Helpers section of the settings: the aids of every game that has some (what a card does, above the hand; the notes of Hanabi; the values a Guard can still name…), each with a switch, game by game, in the order of the catalog. Every
 * aid is on until the member switches it off for themselves, in that game only; the choice is kept on their account (`pbgo_aids_off`) and copied to the device that plays (docs/engine/02-components/37-aids.md). The same switches are in the menu
 * of a game's screen, for that game, where a guest finds them too.
 */
export default async function HelpersSettingsPage() {
  const account = await requireAccount("/me/settings/helpers")
  const demo = isDemoAccount(account)
  const { entries } = await getCatalog()
  const games = entries.flatMap((entry): AidGame[] => {
    const rows = aidRowsOf(findGame(entry.slug)?.aids, entry.game.helpers)
    return entry.live && rows.length ? [{ slug: entry.slug, name: entry.game.name, rows }] : []
  })
  return (
    <SettingsPage title="Helpers">
      <AidSwitches games={games} initial={account.aidsOff ?? {}} demo={demo} />
    </SettingsPage>
  )
}

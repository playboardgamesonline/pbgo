"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { AnyProvider } from "@pbgo/accounts"
import { createApi } from "@pbgo/core/lib/api"
import { engineOptionsOf } from "@pbgo/core/lib/table-options"
import { creationSettings } from "@pbgo/core/lib/table-settings"
import type { ExpansionOption, HelperOption, ModeOption } from "@pbgo/ui/platform/lobby-settings"
import { useGamePageTexts } from "@/lib/i18n/site-locale"
import { dropQueue } from "@/lib/matchmaking"
import type { TableDraft } from "@/lib/table-ask"
import { useAgeGate } from "./age-gate"
import { useAccountAsk } from "./create-account-dialog"
import { useSitDown } from "./sit-down"

/** What opening a table of a game needs to know of it, and of the visitor. */
export type OpenTableSetup = {
  /** How many players a lobby may be set for: from the game's least to its most. */
  range: { min: number; max: number }
  expansions: readonly ExpansionOption[]
  helpers: readonly HelperOption[]
  /** The modes of the game, rules a table is played with or without: kept with the expansions as the engine's options. */
  modes?: readonly ModeOption[]
  /** What the sign-in offers, for the window that offers an account to a guest (`useAccountAsk`). None: there are no accounts here, and nobody is asked. */
  providers?: readonly AnyProvider[] | null
}

/**
 * Opens a table of a game for the visitor: the space that sets one first (`TableCreator`) and Custom in the menu of Play, which opens it as a table is by default (`PlayButton`). The game's own route creates it (`POST /api/<slug>/games`) and sits the visitor down, as their account or under the nickname a guest is asked for, with who may join, the speed and the number of
 * players (PLT-21, `creationSettings`); the settings that the game's engine keeps are sent right after it (`engineOptionsOf`), then the page asks again where the visitor sits, which draws their lobby. `ask` offers a guest an account first, then opens; `open` opens at once. Both answer whether the table is open, and `opening` lasts until the page has their lobby. `dialogs` are the windows to draw.
 */
export function useOpenTable(slug: string, signedIn: boolean, { range, expansions, helpers, modes = [], providers = null }: OpenTableSetup) {
  const router = useRouter()
  const t = useGamePageTexts()
  const { ask: askAccount, dialog: accountDialog } = useAccountAsk(slug, signedIn, providers)
  const { guard, demand, fail, dialog: ageDialog } = useAgeGate()
  const { sitDown, dialog: nicknameDialog } = useSitDown(slug, signedIn, t.openTable)
  const [creating, setCreating] = useState(false)
  const [refreshing, startRefresh] = useTransition()

  async function open({ access, seats, settings }: TableDraft, introduce = false): Promise<boolean> {
    const who = await sitDown(introduce)
    if (!who) return false
    setCreating(true)
    try {
      const api = createApi(slug)
      // A game for adults asks for the date of birth when it is missing (PLT-125): the visitor gives it, and the call goes on
      const table = await guard(() => api.create(who, creationSettings(access, settings?.pace ?? "normal", seats, range)))
      // One table at a time: the search they had is over, and the server has left its tables
      dropQueue()
      // What the lobby was set to before it existed: the engine keeps its own options (sent right after the table exists); who may join, the speed and the seats went with the table
      const options = settings ? engineOptionsOf(settings, { expansions: [...expansions.map(({ id }) => id), ...modes.map(({ id }) => id)], helpers: helpers.map(({ id }) => id) }, Object.keys(table.options)) : {}
      if (Object.keys(options).length > 0) await guard(() => api.options(table.code, options)).catch(fail)
      startRefresh(() => router.refresh())
      return true
    } catch (error) {
      fail(error)
      return false
    } finally {
      setCreating(false)
    }
  }

  async function ask(draft: TableDraft): Promise<boolean> {
    const answer = await askAccount(draft)
    return answer !== null && open(draft, answer === "guest")
  }

  const dialogs = (
    <>
      {accountDialog}
      {nicknameDialog}
      {ageDialog}
    </>
  )
  return { ask, open, opening: creating || refreshing, demand, dialogs }
}

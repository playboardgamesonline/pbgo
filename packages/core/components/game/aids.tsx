"use client"

import { createContext, useContext, useEffect, type ReactNode } from "react"
import { sameAidsOff } from "@pbgo/accounts/aids"
import { saveAidsOff, useAccount } from "@pbgo/accounts/client"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { optionHelpKey, optionLabelKey, type OptionValues } from "@pbgo/engine-kit"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Switch } from "@pbgo/ui/platform/switch"
import { isAidOn, isKitAid, KIT_AIDS } from "../../lib/aids"
import { aidsOffNow, keepAidsWith, setAid, useAidsOff, writeDeviceAids } from "../../lib/aids-store"
import { useBinding } from "../../lib/binding-context"
import { useEngineTexts, useText } from "../skin-provider"

const GameAidsContext = createContext<readonly string[]>([])

/** Gives the screen of a game the aids it has (`aids` of its entry in the registry: the kit's it draws, then its own), which the app's layout of a game reads from the registry, since core never reads it. */
export function GameAidsProvider({ aids, children }: { aids: readonly string[] | undefined; children: ReactNode }) {
  return <GameAidsContext.Provider value={aids ?? []}>{children}</GameAidsContext.Provider>
}

/** The aids of the game shown, the kit's first: none outside a game's screen. */
export const useGameAids = () => useContext(GameAidsContext)

/**
 * Keeps the aids of this device and of the member's account the same, each time the browser reads the session: the account wins once it holds a choice, and a device that has choices of a guest gives them to an account that has never
 * held one (a guest who signs up keeps what they switched off). While a member is signed in, a switch pressed in a game is written to their account too (`keepAidsWith`); a guest's, and the demo account's, stay on the device.
 */
export function useAidsSync(): void {
  const state = useAccount()
  useEffect(() => {
    if (state.status !== "signed-in" || isDemoAccount(state.account)) {
      keepAidsWith(null)
      return
    }
    keepAidsWith((off) => void saveAidsOff(off))
    const account = state.account.aidsOff
    const device = aidsOffNow()
    if (account === null) {
      if (device.length > 0) void saveAidsOff(device)
    } else if (!sameAidsOff(account, device)) writeDeviceAids(account)
    return () => keepAidsWith(null)
  }, [state])
}

/**
 * The window of the aids of a game, which the row "Game aids" of the menu of a game's screen opens: a row for each aid of this game only, its name, what it does and a switch, for this player alone. A choice is global: an aid switched
 * off here is off in every game that has it. A game's own aid that the table switched off for everyone (its option) is shown off and cannot be pressed. A member finds every aid of every game in their settings (Helpers).
 */
export function AidsWindow({ open, onOpenChange, options }: { open: boolean; onOpenChange: (open: boolean) => void; options: OptionValues }) {
  const t = useText()
  const { text: words, optional } = useEngineTexts()
  const { GAME } = useBinding()
  const aids = useGameAids()
  const off = useAidsOff()
  const rows = aids.map((id) => {
    if (isKitAid(id)) return { id, label: t(KIT_AIDS[id].labelKey), help: t(KIT_AIDS[id].helpKey), table: true }
    const def = GAME?.options?.[id]
    return { id, label: words(optionLabelKey(id), def?.label), help: optional(optionHelpKey(id), def?.help), table: (options[id] ?? def?.defaultValue) !== false }
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl leading-tight">{t("aidsMenu")}</DialogTitle>
          <DialogDescription>{t("aidsHelp")}</DialogDescription>
        </DialogHeader>
        <ul className="divide-y">
          {rows.map((row) => {
            const id = `aid-${row.id}`
            return (
              <li key={row.id} className="flex items-center justify-between gap-4 py-3">
                <label htmlFor={id} className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm">{row.label}</span>
                  {(row.table ? row.help : t("aidTableOff")) && <span className="text-xs text-muted-foreground">{row.table ? row.help : t("aidTableOff")}</span>}
                </label>
                <Switch id={id} checked={row.table && isAidOn(off, row.id)} disabled={!row.table} onCheckedChange={(on) => setAid(row.id, on)} />
              </li>
            )
          })}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

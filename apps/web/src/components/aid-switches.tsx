"use client"

import { useId, useState } from "react"
import { isAidOn, withAid, type AidsOff } from "@pbgo/accounts/aids"
import { saveAidsOff } from "@pbgo/accounts/client"
import type { AidRow } from "@pbgo/core/lib/aids"
import { writeDeviceAids } from "@pbgo/core/lib/aids-store"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { Label } from "@pbgo/ui/platform/label"
import { Switch } from "@pbgo/ui/platform/switch"
import { SettingsGroup } from "@/components/settings-page"
import { changing, failureOf } from "@/lib/settings-change"
import { aidWords } from "@/lib/i18n/aids"
import { SETTINGS_TEXTS } from "@/lib/i18n/settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The switches of the aids of the games, one list, a row for each aid: what it is called, what it does and a switch, on until the member switches it off, in every game that has it. A choice shows at once, is written to the account (the
 * whole list, `saveAidsOff`) and to this device (`writeDeviceAids`, which the screen of a game open in another tab follows), and goes back, with a sentence, when the account could not be written.
 */
export function AidSwitches({ rows, initial, demo }: { rows: readonly AidRow[]; initial: AidsOff; demo: boolean }) {
  const [off, setOff] = useState<AidsOff>(initial)
  const [error, setError] = useState<string | null>(null)
  const t = SETTINGS_TEXTS[useSiteLocale()]

  async function choose(aid: string, on: boolean) {
    const previous = off
    const next = withAid(off, aid, on)
    setOff(next)
    setError(null)
    writeDeviceAids(next)
    const failure = failureOf(await changing(demo, () => saveAidsOff(next)))
    if (failure) {
      setOff(previous)
      writeDeviceAids(previous)
      setError(failure)
    }
  }

  return (
    <SettingsGroup title={t.inGame} description={t.inGameHelp}>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t.noHelpers}</p>}
      {rows.map((row) => (
        <AidRowItem key={row.id} row={row} on={isAidOn(off, row.id)} onChange={(on) => void choose(row.id, on)} />
      ))}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </SettingsGroup>
  )
}

function AidRowItem({ row, on, onChange }: { row: AidRow; on: boolean; onChange: (on: boolean) => void }) {
  const id = useId()
  const words = aidWords(row, useSiteLocale())
  return (
    <Item>
      <ItemContent>
        <ItemTitle>
          <Label htmlFor={id}>{words.label}</Label>
        </ItemTitle>
        <ItemDescription className="line-clamp-none">{words.description}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Switch id={id} checked={on} onCheckedChange={onChange} />
      </ItemActions>
    </Item>
  )
}

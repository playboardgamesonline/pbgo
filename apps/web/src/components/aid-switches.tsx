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
import { GameThumb } from "@/components/game-record"
import { changing, failureOf } from "@/lib/settings-change"

/** A game whose aids the settings list: its slug, its name and its aids, in English. */
export type AidGame = { slug: string; name: string; rows: AidRow[] }

/**
 * The switches of the aids of every game, game by game: a group for each, under the game's icon and name, and a row for each aid, what it is called, what it does and a switch, on until the member switches it off. A choice shows at once,
 * is written to the account (the whole set, `saveAidsOff`) and to this device (`writeDeviceAids`, which the screen of a game open in another tab follows), and goes back, with a sentence, when the account could not be written.
 */
export function AidSwitches({ games, initial, demo }: { games: readonly AidGame[]; initial: AidsOff; demo: boolean }) {
  const [off, setOff] = useState<AidsOff>(initial)
  const [error, setError] = useState<string | null>(null)

  async function choose(game: string, aid: string, on: boolean) {
    const previous = off
    const next = withAid(off, game, aid, on)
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

  if (games.length === 0) return <p className="text-sm text-muted-foreground">No game has helpers yet.</p>

  return (
    <>
      <p className="-mt-6 text-sm text-muted-foreground">Every helper is on until you switch it off. Your choice holds for you alone, in that game only.</p>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {games.map((game) => (
        <section key={game.slug} aria-label={game.name} className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-sm text-muted-foreground">
            <GameThumb slug={game.slug} name={game.name} className="size-6" />
            {game.name}
          </h3>
          <div className="flex flex-col gap-2">
            {game.rows.map((row) => (
              <AidRowItem key={row.id} row={row} on={isAidOn(off, game.slug, row.id)} onChange={(on) => void choose(game.slug, row.id, on)} />
            ))}
          </div>
        </section>
      ))}
    </>
  )
}

function AidRowItem({ row, on, onChange }: { row: AidRow; on: boolean; onChange: (on: boolean) => void }) {
  const id = useId()
  return (
    <Item>
      <ItemContent>
        <ItemTitle>
          <Label htmlFor={id}>{row.label}</Label>
        </ItemTitle>
        {row.description && <ItemDescription>{row.description}</ItemDescription>}
      </ItemContent>
      <ItemActions>
        <Switch id={id} checked={on} onCheckedChange={onChange} />
      </ItemActions>
    </Item>
  )
}

"use client"

import { useEffect, useSyncExternalStore } from "react"
import { TableCapsule } from "@pbgo/ui/platform/friends-row"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import type { HomeTable } from "@/lib/home-aside"
import { useJoinTable } from "./join-table"

// The open tables of the signed-in home, for the row at the top of a phone's screen (`SiteSocial`): when no friend of the member is connected, the row offers them tables to sit down at instead. The row is the navbar's, mounted
// once by the hub's layout, and the tables are the home's (read on the server, `publicTableRows`), so the home hands them over through this small store while it is on screen (`ShareHomeTables`), and the row reads them
// (`useHomeTables`): on any other page there are none, and the row holds nothing but the friends.

let shared: readonly HomeTable[] = []
const listeners = new Set<() => void>()
const NONE: readonly HomeTable[] = []

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Hands the home's open tables to the row at the top of the screen while the home is on screen. Draws nothing. */
export function ShareHomeTables({ tables }: { tables: readonly HomeTable[] }) {
  useEffect(() => {
    shared = tables
    listeners.forEach((listener) => listener())
    return () => {
      shared = NONE
      listeners.forEach((listener) => listener())
    }
  }, [tables])
  return null
}

/** The open tables the home handed over, the ones the member can sit down at; none on any other page. */
export function useHomeTables(): readonly HomeTable[] {
  return useSyncExternalStore(
    subscribe,
    () => shared,
    () => NONE,
  )
}

/** An open table as a capsule of the row: a press sits the member down at it and takes them there (`useJoinTable`), as the Join button of the home's list does. */
export function OpenTableCapsule({ table, icon }: { table: HomeTable; icon?: string }) {
  const words = useUiWords()
  const { join, joining, dialogs } = useJoinTable(table.game.slug, true)
  return (
    <>
      <TableCapsule
        name={table.game.name}
        icon={icon}
        seated={table.seated}
        seats={table.seats}
        label={`${words.lobby.join}: ${table.game.name}, ${table.seated.length}/${table.seats}`}
        disabled={joining}
        onClick={() => void join(table.code)}
      />
      {dialogs}
    </>
  )
}

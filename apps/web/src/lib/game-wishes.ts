"use client"

import { useEffect, useRef, useState } from "react"
import { isBggId, isWishKey } from "@pbgo/core/lib/game-wishes"
import { gameRequest } from "@pbgo/core/lib/api"

// The games of BoardGameGeek that the visitor would like to play here ("I'm interested", `/api/hub/wishes`). A member's are on their account. A guest's are on their device, with the random key that makes them one person to the count and says nothing of them;
// nothing is kept on a device before a press (`docs/legal.md`).

const WISHES_KEY = "pbgo:wishes"
type Kept = { key: string; games: number[] }

function readKept(): Kept | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(WISHES_KEY) ?? "null") as Partial<Kept> | null
    return kept && isWishKey(kept.key) && Array.isArray(kept.games) ? { key: kept.key, games: kept.games.filter(isBggId) } : null
  } catch {
    return null
  }
}

function keep(kept: Kept) {
  try {
    window.localStorage.setItem(WISHES_KEY, JSON.stringify(kept))
  } catch {
    // A browser that keeps nothing offers the button again on the next visit
  }
}

const toggled = (games: readonly number[], id: number, on: boolean) => (on ? [...games.filter((each) => each !== id), id] : games.filter((each) => each !== id))

/** The games the visitor pressed, and the press of one. They are read once `needed`, when the first game that can be pressed is on the screen. A press shows at once, and is undone when the server could not keep it. */
export function useGameWishes(needed: boolean) {
  const [wanted, setWanted] = useState<readonly number[]>(() => readKept()?.games ?? [])
  const member = useRef<Promise<boolean> | null>(null)
  const busy = useRef(new Set<number>())
  const pressed = useRef(new Set<number>())

  /** Whether the visitor is signed in, and their games read once. */
  function readMember(): Promise<boolean> {
    return (member.current ??= gameRequest<{ member: boolean; games: number[] }>("/api/hub/wishes").then(
      (read) => {
        // What was pressed while it was read stays as it was pressed
        setWanted((now) => [...new Set([...now, ...read.games.filter((id) => !pressed.current.has(id))])])
        return read.member
      },
      () => false,
    ))
  }

  useEffect(() => {
    if (needed) void readMember()
  }, [needed])

  async function press(id: number) {
    if (busy.current.has(id)) return
    busy.current.add(id)
    pressed.current.add(id)
    const on = !wanted.includes(id)
    setWanted((now) => toggled(now, id, on))
    try {
      const signedIn = await readMember()
      const kept = readKept()
      const key = kept?.key ?? (signedIn ? undefined : crypto.randomUUID())
      await gameRequest("/api/hub/wishes", { method: "POST", body: JSON.stringify({ game: id, on, key }) })
      // A member's are on the account: only what this device kept before they signed in is brought up to date
      if (key && (!signedIn || !on)) keep({ key, games: toggled(readKept()?.games ?? [], id, on) })
    } catch {
      setWanted((now) => toggled(now, id, !on))
    } finally {
      busy.current.delete(id)
    }
  }

  return { wanted, press }
}

"use client"

import { holdPlay, releasePlay, startOpeningMoment } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { createContext, type ReactNode, useContext, useEffect, useLayoutEffect, useState } from "react"
import { MOTION_CLOCK } from "../motion/motion"
import { EmergeBody } from "./emerge"
import { openingTimes, type OpeningTimes } from "./opening"
import { TRANSITIONS } from "./settings"

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const now = () => performance.now() / 1000

/**
 * The opening of a table, for the kit's own pieces to play their part with no word from the board: a table drawn behind the start screen (`held` of `Table`) opens when the screen goes. From that moment the camera comes in (`openingIntro`),
 * the plates of the players come out of the cloth one after the other (`Seat`), the draw piles fall down their tower (`Pile`) and the cards dealt wait for everything to be in place (`Zone`). A table that is not drawn behind the start
 * screen (a reload, a game under way) has no opening: everything is where it is at once
 */
export type OpeningClock = {
  /** The table was drawn behind the start screen: it has an opening to play */
  opens: boolean
  /** When the start screen went, in seconds of `performance.now`; null while it is up */
  start: number | null
  /** When each thing of the opening happens, from `start` */
  times: OpeningTimes | null
  /** The pieces that take part, counted as they are drawn behind the start screen: the plates in the order they come, the piles with their cards */
  count: { seats: number; pile: number; tokens: number }
}

const OpeningContext = createContext<OpeningClock | null>(null)

/** The table's clock of its opening, made by `Table` from its `held` */
export function OpeningProvider({ held, children }: { held: boolean; children: ReactNode }) {
  const reduced = usePrefersReducedMotion()
  // what takes part is counted while the start screen is up, before the opening is timed
  const [count] = useState(() => ({ seats: 0, pile: 0, tokens: 0 }))
  const [clock, setClock] = useState<OpeningClock>(() => ({ opens: held && !reduced, start: null, times: null, count }))
  const [wasHeld, setWasHeld] = useState(held)
  if (wasHeld !== held) {
    setWasHeld(held)
    if (!held && clock.opens && clock.start === null) setClock({ ...clock, start: now(), times: openingTimes({ names: count.seats, pile: count.pile, tokens: count.tokens }) })
  }
  // Nobody plays before everything is in place; the cards dealt then hold the play until they land (`Card`)
  const ready = clock.times?.ready ?? 0
  useLayoutEffect(() => {
    if (ready > 0) holdPlay(ready / Math.max(0.05, MOTION_CLOCK.scale))
  }, [ready])
  // What tells the first deal in words waits for its cards to go out
  const deal = clock.times?.deal ?? 0
  useLayoutEffect(() => {
    if (deal > 0) startOpeningMoment(deal / Math.max(0.05, MOTION_CLOCK.scale))
  }, [deal])
  useEffect(
    () => () => {
      releasePlay()
      startOpeningMoment(0)
    },
    [],
  )
  return <OpeningContext.Provider value={clock}>{children}</OpeningContext.Provider>
}

/** The opening of the table around, if it has one to play */
export function useOpening(): OpeningClock | null {
  const clock = useContext(OpeningContext)
  return clock?.opens ? clock : null
}

/** Seconds of the opening gone, on the clock of the kit's motion (slowed with it): null while the start screen is up */
export function openingElapsed(clock: OpeningClock): number | null {
  return clock.start === null ? null : (now() - clock.start) * MOTION_CLOCK.scale
}

/** Seconds a card that comes in now waits for the deal: until everything of the opening is in place. 0 out of an opening, or once it is over */
export function dealWait(clock: OpeningClock | null): number {
  if (!clock?.times || clock.start === null) return 0
  return Math.max(0, clock.times.deal - (now() - clock.start) * MOTION_CLOCK.scale)
}

/** Counts one more plate, or the cards of a pile, among what takes part in the opening (the count is the table's, kept while the start screen is up) */
function enlistSeat(count: OpeningClock["count"]): number {
  return count.seats++
}
function enlistToken(count: OpeningClock["count"]): number {
  return count.tokens++
}
function enlistPile(count: OpeningClock["count"], cards: number): void {
  count.pile = Math.max(count.pile, cards)
}

/** Takes a place among the plates of the opening, in the order they are first drawn: the first comes out first */
export function useOpeningSeat(): number {
  const clock = useOpening()
  const [index] = useState(() => (clock && clock.start === null ? enlistSeat(clock.count) : -1))
  return index
}

/** Takes the cards of a pile into the opening, so that the deal waits for them to fall */
export function useOpeningPile(cards: number): void {
  const clock = useOpening()
  const [taken] = useState(() => clock !== null && clock.start === null)
  useEffect(() => {
    if (taken && clock) enlistPile(clock.count, cards)
  }, [taken, clock, cards])
}

/** A plate of a player that comes out of the cloth at the opening, in its turn (`useOpeningSeat`); out of an opening it is simply there */
export function OpeningEmerge({ at, children }: { at: { x: number; z: number }; children: ReactNode }) {
  const clock = useOpening()
  const index = useOpeningSeat()
  if (!clock || index < 0) return <>{children}</>
  return (
    <EmergeBody
      at={at}
      share={() => {
        const t = openingElapsed(clock)
        if (t === null || !clock.times) return 0
        return clamp01((t - (clock.times.names[index] ?? 0)) / Math.max(0.01, TRANSITIONS.opening.nameRise))
      }}
    >
      {children}
    </EmergeBody>
  )
}

/** Takes a place among the pieces of the opening (tokens, markers, stands), in the order they are first drawn behind the start screen: they come out of the cloth after the names */
export function useOpeningToken(): number {
  const clock = useOpening()
  const [index] = useState(() => (clock && clock.start === null ? enlistToken(clock.count) : -1))
  return index
}

/** A piece that lies on the table from the start (a token, a marker, a stand): at the opening it comes out of the cloth after the names, in its turn (`useOpeningToken`); out of an opening it is simply there */
export function OpeningPiece({ at, children }: { at: { x: number; z: number }; children: ReactNode }) {
  const clock = useOpening()
  const index = useOpeningToken()
  if (!clock || index < 0) return <>{children}</>
  return (
    <EmergeBody
      at={at}
      share={() => {
        const t = openingElapsed(clock)
        if (t === null || !clock.times) return 0
        return clamp01((t - (clock.times.tokens[index] ?? 0)) / Math.max(0.01, TRANSITIONS.opening.nameRise))
      }}
    >
      {children}
    </EmergeBody>
  )
}

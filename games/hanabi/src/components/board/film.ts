"use client"

import { type SequenceStep, useSequence } from "@pbgo/table"
import type { Pointed } from "./pacing"

/** The cards that stand out of their hand now, by id, and the move they belong to */
type Standing = { v: number; ids: readonly number[] }
const NOTHING: Standing = { v: 0, ids: [] }
const NONE: ReadonlySet<number> = new Set()

/**
 * The cards of the last move that a piece of information points at and that stand out of their hand now: the log says which cards were pointed at, and `timelineOf` when, so the board lifts them for the time it takes to see them, and then they lie back. It is for
 * the eyes of the viewer, so it is no part of the table (the view): nothing in the state remembers it. A short film of the table kit (`useSequence`), started again when the move changes (`v`); the cards of an older move never stand out.
 */
export function usePointed(v: number, pointed: readonly Pointed[]): ReadonlySet<number> {
  const steps = pointed.flatMap((clue): SequenceStep<Standing>[] => [
    [clue.at * 1000, { v, ids: clue.ids }],
    [(clue.at + clue.duration) * 1000, { v, ids: [] }],
  ])
  const { state } = useSequence<Standing>({ active: pointed.length > 0, start: NOTHING, final: NOTHING, steps, key: v })
  return state?.v === v && state.ids.length > 0 ? new Set(state.ids) : NONE
}

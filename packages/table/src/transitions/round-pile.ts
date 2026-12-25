"use client"

import { playHeldFor } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useEffect, useRef, useState } from "react"
import { useTableRound } from "../table/round-context"
import { roundWait, useTableMoments } from "./moments"

/** What a pile shows while a round is put away and the next one dealt: `held`, the cards it had when the round ended, until the gathered cards are on it; then `emptied`, all of them, going out with the deal */
type Hold = { kind: "held"; count: number } | { kind: "emptied"; count: number; from: number }

/** How many cards a pile shows once `cards` have been poured onto the `held` it had, when the new round leaves it `next`: it holds them all until the deal takes those of the new round from it */
export const pouredCount = (held: number, cards: number, next: number): number => Math.max(next, held + cards)

/** How many cards are left of a pile of `from` that the deal brings down to `to`, at a share of the deal */
export const dealtCount = (from: number, to: number, share: number): number => to + Math.ceil((from - to) * (1 - Math.min(1, Math.max(0, share))))

/** How many cards a pile that draws `limit` at the most draws while the deal brings it from `from` down to `to` and `left` are still there: it goes down from the first card dealt, where the count alone would leave it as high until the last ones */
export function drawnCount(left: number, { from, to, limit }: { from: number; to: number; limit: number }): number {
  const high = Math.min(from, limit)
  const low = Math.min(to, limit)
  return from <= to ? Math.min(left, limit) : low + Math.ceil(((high - low) * (left - to)) / (from - to))
}

/** The share of the deal that has gone, 0 to 1, of a deal that begins now when `start` is null */
export function dealShare(clock: { current: { start: number; seconds: number } | null }): number {
  const now = performance.now() / 1000
  clock.current ??= { start: now, seconds: Math.max(0.2, playHeldFor() - LANDING) }
  return (now - clock.current.start) / clock.current.seconds
}

/**
 * How many cards a pile holds, and how many of them it draws (`limit` at the most). The state of the game is in the new round as soon as the last one is over, so its counts are those of after the deal: a pile keeps the cards it had while the cards of the table gather, and has the new ones once they are
 * poured onto it. A draw pile that the new round leaves with fewer keeps them all until the deal, which takes them out of it one after the other. Outside the end of a round it is `count`.
 */
export function useRoundPile(key: string, count: number, limit: number): { count: number; drawn: number; take: () => void } {
  const round = useTableRound()
  const moments = useTableMoments()
  const reduced = usePrefersReducedMotion()
  const [was, setWas] = useState({ round, count })
  const [hold, setHold] = useState<Hold | null>(null)
  if (was.round !== round || was.count !== count) {
    setWas({ round, count })
    if (moments && !reduced && was.round !== undefined && round !== undefined && was.round !== round && was.count > 0) setHold({ kind: "held", count: was.count })
  }

  const held = hold?.kind === "held" ? hold.count : null
  useEffect(() => {
    if (!moments || held === null) return
    // the table says when the gathered cards are on the draw pile, and how many they were (none when nothing gathers)
    return moments.onPoured((cards) => setHold(moments.deck?.key === key && cards > 0 && pouredCount(held, cards, count) > count ? { kind: "emptied", count: pouredCount(held, cards, count), from: pouredCount(held, cards, count) } : null))
  }, [moments, held, key, count])

  const deal = useRef<{ start: number; seconds: number } | null>(null)
  useFrame(() => {
    if (hold?.kind !== "emptied") {
      deal.current = null
      return
    }
    if (roundWait(moments) > 0) return
    const left = dealtCount(hold.from, count, dealShare(deal))
    if (left <= count) setHold(null)
    else if (left !== hold.count) setHold({ ...hold, count: left })
  })
  const shown = hold?.count ?? count
  const [take] = useState(() => () => setHold(null))
  return { count: shown, take, drawn: hold?.kind === "emptied" ? drawnCount(shown, { from: hold.from, to: count, limit }) : Math.min(Math.floor(shown), limit) }
}

/** Seconds the last card of a deal flies: the pile is down to its count when that card leaves it */
const LANDING = 0.5

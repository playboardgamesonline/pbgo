"use client"

import { playHeldFor } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useEffect, useRef, useState } from "react"
import { useTableRound } from "../table/round-context"
import { roundWait, useTableMoments } from "./moments"

/** What a pile shows while a round is put away and the next one dealt: `held`, the cards it had when the round ended, until the gathered cards are on it; then `emptied`, all of them, going out with the deal */
type Hold = { kind: "held"; count: number } | { kind: "emptied"; count: number }

/** How many cards a pile shows once `cards` have been poured onto the `held` it had, when the new round leaves it `next`: a pile that the deal took from holds them all until the cards are dealt */
export const pouredCount = (held: number, cards: number, next: number): number => (next >= held ? next : held + cards)

/** How many cards are left of a pile of `from` that the deal brings down to `to`, at a share of the deal */
export const dealtCount = (from: number, to: number, share: number): number => to + Math.ceil((from - to) * (1 - Math.min(1, Math.max(0, share))))

/**
 * How many cards a pile shows. The state of the game is in the new round as soon as the last one is over, so its counts are those of after the deal: a pile keeps the cards it had while the cards of the table gather, and has the new ones once they are
 * poured onto it. A draw pile that the new round leaves with fewer keeps them all until the deal, which takes them out of it one after the other. Outside the end of a round it is `count`.
 */
export function useRoundPile(key: string, count: number): number {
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
    return moments.onPoured((cards) => setHold(moments.deck?.key === key && cards > 0 && count < held ? { kind: "emptied", count: pouredCount(held, cards, count) } : null))
  }, [moments, held, key, count])

  const deal = useRef<{ from: number; start: number; seconds: number } | null>(null)
  useFrame(() => {
    if (hold?.kind !== "emptied") {
      deal.current = null
      return
    }
    if (roundWait(moments) > 0) return
    const now = performance.now() / 1000
    deal.current ??= { from: hold.count, start: now, seconds: Math.max(0.2, playHeldFor() - LANDING) }
    const left = dealtCount(deal.current.from, count, (now - deal.current.start) / deal.current.seconds)
    if (left <= count) setHold(null)
    else if (left !== hold.count) setHold({ kind: "emptied", count: left })
  })
  return hold?.count ?? count
}

/** Seconds the last card of a deal flies: the pile is down to its count when that card leaves it */
const LANDING = 0.5

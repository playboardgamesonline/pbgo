"use client"

import type { PlayerView } from "@secret-hitler/engine/template-demo"
import { Zone, type ZoneCard } from "@pbgo/table"
import { useEffect, useState } from "react"
import { bidRowPose, chairsOf, dealtFrom } from "./layout"
import { bidBackTexture, bidFaceTexture, CARD_SIZE } from "./textures"

/** How long the row of bid cards stays on the table once the bids are in, so that it is seen going */
const LEAVING_MS = 900

/** True while `active` is, and for `ms` after it stops: what lets a thing be seen leaving */
function useLinger(active: boolean, ms: number) {
  const [state, setState] = useState({ active, lingering: false })
  if (state.active !== active) setState({ active, lingering: !active })
  useEffect(() => {
    if (!state.lingering) return
    const timer = setTimeout(() => setState((now) => ({ ...now, lingering: false })), ms)
    return () => clearTimeout(timer)
  }, [state.lingering, ms])
  return active || state.lingering
}

/**
 * The bids of the simultaneous step, asked on the table with the game's own cards instead of a window: a row of bid cards across the middle, one for each bid the viewer may make. A press on one bids it, and it stays
 * lit while the viewer may still change their mind by pressing another. What each player bid is the line under their name (who has bid while the bids are secret, then the bid), never a card at their seat. The row
 * leaves once the bids are in.
 */
export function Bids({ view, canBid, onBid, label }: { view: PlayerView; canBid: boolean; onBid: (amount: number) => void; label: (amount: number) => string }) {
  const mine = view.me
  const chairs = chairsOf(view.players.length, mine !== null)
  const bidding = view.phase === "bidding"
  const [hovered, setHovered] = useState<number | null>(null)
  const shown = useLinger(bidding, LEAVING_MS)
  const back = bidBackTexture()
  const count = mine ? mine.hand.length + 1 : 0
  const amounts = mine && shown ? Array.from({ length: count }, (_, k) => k) : []
  const cards: ZoneCard[] = amounts.map((k) => {
    const chosen = mine?.bid === k
    const pressable = canBid && bidding && !chosen
    return {
      key: `bid-${k}`,
      id: `bid-${k}`,
      front: bidFaceTexture(k),
      back,
      state: chosen ? "selected" : pressable ? "interactive" : "base",
      ...(pressable
        ? {
            onHover: (over: boolean) => setHovered((current) => (over ? k : current === k ? null : current)),
            onPress: () => {
              setHovered(null)
              onBid(k)
            },
            ariaLabel: label(k),
          }
        : {}),
    }
  })
  return <Zone layout={amounts.map((k) => (bidding ? bidRowPose(k, count, chairs, hovered === k) : dealtFrom(chairs)))} size={CARD_SIZE} enter={dealtFrom(chairs)} cards={cards} />
}

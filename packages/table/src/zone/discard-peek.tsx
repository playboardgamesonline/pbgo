"use client"

import { useText } from "@pbgo/core/components/skin-provider"
import { useAid } from "@pbgo/core/lib/aids-store"
import { useState } from "react"
import { TableOverlay } from "../table/table-overlay"

/** A card of the discard pile as its window lists it: its name in the game's words, and a colour that says its suit or its family, drawn as a dot */
export type PeekCard = { label: string; color?: string | null }

/** A line of the window: a name, how many of it, and its colour */
export type PeekRow = { label: string; count: number; color?: string | null }

/** The cards of a pile counted by name, in the order they first come (the top of the pile first when it is given top first): `Guard, Guard, Priest` is Guard 2, Priest 1 */
export function peekRows(cards: readonly PeekCard[]): PeekRow[] {
  const rows: PeekRow[] = []
  for (const card of cards) {
    const row = rows.find((r) => r.label === card.label)
    if (row) row.count++
    else rows.push({ label: card.label, count: 1, color: card.color ?? null })
  }
  return rows
}

/**
 * Whether the pointer is on a pile, for its `DiscardPeek`: give `onHover` to the top card of the pile (`ZoneCard.onHover`), which a stacked pile shows on most of its footprint.
 */
export function usePeek(): { open: boolean; onHover: (hovered: boolean) => void } {
  const [open, setOpen] = useState(false)
  return { open, onHover: setOpen }
}

/**
 * The aid `discard-view` (docs/engine/02-components/37-aids.md): while the pointer is on the discard pile, a small window stands over it with what the pile holds, a chip for each card, the dot of its colour and how many. Only for a pile
 * the rules let any player look through and that the table shows stacked, where only the top card can be read. It shows nothing when the player switched the aid off, and never takes the pointer.
 */
export function DiscardPeek({ at, open, cards }: { at: { x: number; z: number; y?: number }; open: boolean; cards: readonly PeekCard[] }) {
  const on = useAid("discard-view")
  const t = useText()
  const title = t("aidDiscardTitle")
  if (!on || !open || cards.length === 0) return null
  const rows = peekRows(cards)
  return (
    <TableOverlay at={{ y: 0.4, ...at }} anchor="bottom" name="discard-peek" passive>
      <div className="platform mb-2 rounded-xl border bg-popover px-3 py-2.5 font-sans text-popover-foreground" style={{ width: "max-content", maxWidth: "15rem" }}>
        <p className="mb-2 flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>{title}</span>
          <span className="tabular-nums">{cards.length}</span>
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {rows.map((row) => (
            <li key={row.label} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs leading-tight">
              {row.color && <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: row.color }} />}
              <span className="font-medium">{row.label}</span>
              {row.count > 1 && <span className="text-muted-foreground tabular-nums">×{row.count}</span>}
            </li>
          ))}
        </ul>
      </div>
    </TableOverlay>
  )
}

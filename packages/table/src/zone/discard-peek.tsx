"use client"

import { useText } from "@pbgo/core/components/skin-provider"
import { useAid } from "@pbgo/core/lib/aids-store"
import { useState } from "react"
import { TableOverlay } from "../table/table-overlay"

/**
 * A card of the discard pile as its window shows it: its picture, the game's own (its face in the game's Sanity project), its name in the game's words (what a screen reader says, and what is written while the picture is missing), a colour that
 * says its suit or its family, and its place in the game's own order (`order`: lowest first, the colour or the family then the value, as a player sorts them).
 */
export type PeekCard = { label: string; image?: string | null; color?: string | null; order?: number }

/** A card of the window: one face, and how many of it */
export type PeekRow = { label: string; count: number; image: string | null; color: string | null; order: number }

/** The cards of a pile counted by name and sorted in the game's order (the lowest first, the cards with no order last, in the order they came): `Guard, Priest, Guard` is Guard 2, Priest 1 */
export function peekRows(cards: readonly PeekCard[]): PeekRow[] {
  const rows: PeekRow[] = []
  for (const card of cards) {
    const row = rows.find((r) => r.label === card.label)
    if (row) row.count++
    else rows.push({ label: card.label, count: 1, image: card.image ?? null, color: card.color ?? null, order: card.order ?? Number.POSITIVE_INFINITY })
  }
  return rows.map((row, i) => ({ row, i })).sort((a, b) => a.row.order - b.row.order || a.i - b.i).map(({ row }) => row)
}

/**
 * Whether the pointer is on a pile, for its `DiscardPeek`: give `onHover` to the top card of the pile (`ZoneCard.onHover`), which a stacked pile shows on most of its footprint.
 */
export function usePeek(): { open: boolean; onHover: (hovered: boolean) => void } {
  const [open, setOpen] = useState(false)
  return { open, onHover: setOpen }
}

/**
 * The aid `discard-view` (docs/engine/02-components/37-aids.md): while the pointer is on the discard pile, a small window stands over it with what the pile holds, each face once, as its picture, sorted as a player sorts them, with how many. Only for a pile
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
      <div className="platform mb-2 rounded-xl border bg-popover px-3 py-2.5 font-sans text-popover-foreground" style={{ width: "max-content" }}>
        <p className="mb-2 flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>{title}</span>
          <span className="tabular-nums">{cards.length}</span>
        </p>
        <ul className="flex flex-wrap gap-1.5" style={{ maxWidth: "17rem" }}>
          {rows.map((row) => (
            <li key={row.label} style={{ position: "relative" }}>
              {row.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- a card face of the game's Sanity project (often an SVG, which the image CDN serves as it is)
                <img src={row.image} alt={row.label} className="block rounded-sm" style={{ height: 56, width: "auto" }} />
              ) : (
                <span className="inline-flex h-14 items-center gap-1 rounded-sm bg-muted px-1.5 text-xs font-medium">
                  {row.color && <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: row.color }} />}
                  {row.label}
                </span>
              )}
              {row.count > 1 && (
                // placed inline: Tailwind does not read this package, so a class that no page of the app uses is never made
                <span className="rounded-full bg-foreground font-semibold text-background tabular-nums" style={{ position: "absolute", right: -4, bottom: -4, padding: "0 4px", fontSize: 10, lineHeight: "16px" }}>
                  ×{row.count}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </TableOverlay>
  )
}

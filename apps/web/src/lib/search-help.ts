"use client"

import { trackClient } from "@pbgo/analytics/client"
import { tablePath } from "@pbgo/core/lib/site-url"
import type { QueueInvite } from "@pbgo/ui/platform/queue"
import { isLongWait, queueEstimate, waitLabel, type Queue, type QueueTable } from "@pbgo/ui/queue"

// What a search tells the visitor while they wait, besides the time (2026-12-06): about how long it may take (`queueEstimate`, from what the server estimated for each table of the search) and, when that is long, that few people look for the game now and that a friend who opens
// the link of their table sits down at it, which begins it as soon as it fills (a search's table is set for the game's least players). The panel's card and the home's block read it here, so that they say the same (no toast: the owner wants no notification for it, 2026-12-06).

/** The link of a table of the search, for a friend: the hub's page of the table, where they sit down. */
export const inviteUrl = (table: Pick<QueueTable, "game" | "code">): string => `${window.location.origin}${tablePath(table.game, table.code)}`

/** Copies the link of a table of the search, and counts it (`invite_link_copied`, from the search). Never throws: a browser that refuses the clipboard copies nothing. */
export async function copyInvite(table: Pick<QueueTable, "game" | "code">): Promise<void> {
  try {
    await navigator.clipboard?.writeText(inviteUrl(table))
  } catch {
    return
  }
  trackClient("invite_link_copied", { game: table.game, from: "search" })
}

/** What a search says of its wait: the estimate in a few words (none until the server has said it), and the offer to invite a friend when it is long (`isLongWait`), for the table that should fill first. */
export function searchHelp(queue: Queue | null, seconds: number, words?: Parameters<typeof waitLabel>[1]): { estimate: string | null; invite: QueueInvite | null } {
  if (!queue) return { estimate: null, invite: null }
  const estimate = queueEstimate(queue)
  if (!estimate) return { estimate: null, invite: null }
  const name = queue.games.find((game) => game.slug === estimate.table.game)?.name ?? estimate.table.game
  return {
    estimate: waitLabel(estimate.seconds, words),
    invite: isLongWait(estimate, seconds) ? { game: name, onCopy: () => copyInvite(estimate.table) } : null,
  }
}

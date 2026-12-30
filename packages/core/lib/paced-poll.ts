/** How often a page reads its table again while the channel is down, in milliseconds: the poll is then all it has */
export const POLL_ALONE_MS = 8_000
/**
 * How often it does while the channel is open and tells it of every write, in milliseconds: the poll is then only for a ping that was lost, and for the server to know who is there. The server writes who it sees every 15 s at most and holds
 * a player for gone after 75 s (`server/takeover`), so this stays far under that.
 */
export const POLL_WITH_CHANNEL_MS = 20_000

/** How often it does while the channel is open and the table has nothing more to say (its game is over, or it is gone), in milliseconds: a tab left open on it is not a player, and the channel tells it of a rematch */
export const POLL_AT_REST_MS = 120_000

export type PacedPoll = {
  /** Says whether the channel of the table is open, which sets the pace from the next read on */
  setOpen: (open: boolean) => void
  /** Says whether the table is at rest: its game is over, or it is gone */
  setAtRest: (atRest: boolean) => void
  /** Says that the table was just read for another reason (a ping, the page coming back): the wait starts again, since the next read has nothing to add before then */
  restart: () => void
  stop: () => void
}

/** Calls `read` again and again: slowly while the channel is open, faster while it is not, which is how it starts, and hardly ever once the table is at rest */
export function pacedPoll(read: () => void): PacedPoll {
  let open = false
  let atRest = false
  let stopped = false
  let timer = setInterval(read, POLL_ALONE_MS)
  const restart = () => {
    clearInterval(timer)
    // An answer that lands after the page left must not start it again
    if (!stopped) timer = setInterval(read, !open ? POLL_ALONE_MS : atRest ? POLL_AT_REST_MS : POLL_WITH_CHANNEL_MS)
  }
  return {
    setOpen(next) {
      if (next === open) return
      open = next
      restart()
    },
    setAtRest(next) {
      if (next === atRest) return
      atRest = next
      restart()
    },
    restart,
    stop() {
      stopped = true
      clearInterval(timer)
    },
  }
}

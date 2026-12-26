/** How often a page reads its table again while the channel is down, in milliseconds: the poll is then all it has */
export const POLL_ALONE_MS = 8_000
/**
 * How often it does while the channel is open and tells it of every write, in milliseconds: the poll is then only for a ping that was lost, and for the server to know who is there. The server writes who it sees every 15 s at most and holds
 * a player for gone after 75 s (`server/takeover`), so this stays far under that.
 */
export const POLL_WITH_CHANNEL_MS = 20_000

export type PacedPoll = {
  /** Says whether the channel of the table is open, which sets the pace from the next read on */
  setOpen: (open: boolean) => void
  stop: () => void
}

/** Calls `read` again and again: slowly while the channel is open, faster while it is not, which is how it starts */
export function pacedPoll(read: () => void): PacedPoll {
  let open = false
  let timer = setInterval(read, POLL_ALONE_MS)
  return {
    setOpen(next) {
      if (next === open) return
      open = next
      clearInterval(timer)
      timer = setInterval(read, open ? POLL_WITH_CHANNEL_MS : POLL_ALONE_MS)
    },
    stop: () => clearInterval(timer),
  }
}

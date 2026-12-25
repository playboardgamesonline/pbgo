import type { PublicGame } from "./game-types"

/**
 * Sends what a player does, one move at a time, for every board (`useMoves` puts it in a component). Pure: it is given what it calls.
 *
 * - **One press, one move.** The lock is a plain variable, taken in the very call that sends: two presses in the same frame, before the board has drawn that the first one left, send once. A lock kept in the state of the board lets both go.
 * - **An answer that is lost.** The network fails, or the server does: nobody knows whether the move was played. The table is read again. If it has moved on, it is shown as it is and nothing is said, since the player sees their move, or the turn that
 *   passed. When it still waits for them, though, somebody else may have moved it (a step that several players answer at once): the move is not counted as played, so the board keeps what was picked and the player can press again. If it has not, the move is sent once more with the version it was made for (`base`): the server refuses it (`STALE_MOVE`) if the first one was played in the meantime, so a move is never played twice.
 * - **A refusal** is said to the player, and the table is read again: a board that offered a move the server refuses is behind it.
 */
export type MoveSenderOptions<A> = {
  /** Sends a move to the table. `base`: the version of the table the move was made for, on the second try only */
  post: (action: A, base?: number) => Promise<PublicGame>
  read: () => Promise<PublicGame>
  /** The version the board shows when the move leaves */
  version: () => number
  onUpdate: (game: PublicGame) => void
  /** The move was refused, or could not be sent: what to tell the player */
  onRefused: (error: unknown) => void
  onSending?: (sending: boolean) => void
}

/** What a request that got no word of its own from the server fails with: the network, or an error that is no refusal */
const LOST = new Set(["CONNECTION_LOST", "SERVER_ERROR"])
const codeOf = (error: unknown) => (typeof error === "object" && error !== null && "code" in error ? String(error.code) : "CONNECTION_LOST")

/** The table has moved on from the one the move was made for: whether the move can be counted as played, which it cannot while the game waits for the player still */
const settled = (game: PublicGame) => game.meId === null || !game.waitingFor.includes(game.meId)

/** The way to send a move: resolves to true when the table took it, false when it did not or when another move was on its way */
export function createMoveSender<A>({ post, read, version, onUpdate, onRefused, onSending }: MoveSenderOptions<A>): (action: A) => Promise<boolean> {
  let sending = false

  /** The table as it is now, shown to the player; null when it cannot be read */
  async function refresh(): Promise<PublicGame | null> {
    try {
      const game = await read()
      onUpdate(game)
      return game
    } catch {
      return null
    }
  }

  async function attempt(action: A): Promise<boolean> {
    const base = version()
    try {
      onUpdate(await post(action))
      return true
    } catch (error) {
      if (!LOST.has(codeOf(error))) {
        onRefused(error)
        await refresh()
        return false
      }
      const now = await refresh()
      // Whoever moved it, the table the move was made for is gone: what is on the screen now says more than an error would
      if (now && now.version !== base) return settled(now)
      try {
        onUpdate(await post(action, base))
        return true
      } catch (second) {
        const after = await refresh()
        if (codeOf(second) === "STALE_MOVE" && after) return settled(after)
        onRefused(second)
        return false
      }
    }
  }

  return async (action) => {
    if (sending) return false
    sending = true
    onSending?.(true)
    try {
      return await attempt(action)
    } finally {
      sending = false
      onSending?.(false)
    }
  }
}

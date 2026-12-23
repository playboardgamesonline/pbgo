"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useApi } from "../../lib/binding-context"
import type { PublicGame } from "../../lib/game-types"
import { createMoveSender } from "../../lib/move-sender"
import { playHeld } from "../../lib/round-moment"

/**
 * How every board sends what its player does (`createMoveSender` has the rules): one move at a time, a double press sends once, a move whose answer was lost is made sure of, and a refusal is a toast. `sending` is true while a move is on its way: the
 * board offers nothing until then. Nothing is sent while the table opens, puts a round away or deals (`playHeld`). `send` resolves to true when the table took the move, which is when a board lets go of what was picked.
 *
 * ```ts
 * const { send, sending } = useMoves<ClientAction>(game, onUpdate)
 * const act = (action: ClientAction) => void send(action).then((taken) => taken && setPicked(NO_CHOICE))
 * ```
 */
export function useMoves<A extends { type: string }>(game: Pick<PublicGame, "code" | "version">, onUpdate: (game: PublicGame) => void) {
  const api = useApi()
  const [sending, setSending] = useState(false)
  // What the sender reads when a move leaves: the table of the last render, not the one of the render that made it
  const latest = useRef({ version: game.version, onUpdate })
  useEffect(() => {
    latest.current = { version: game.version, onUpdate }
  })
  const { code } = game
  const send = useMemo(() => {
    // eslint-disable-next-line react-hooks/refs -- the ref is read when a move is sent, never while the board is drawn
    const sender = createMoveSender<A>({
      post: (action, base) => api.action(code, action as { type: string } & Record<string, unknown>, base),
      read: () => api.read(code),
      version: () => latest.current.version,
      onUpdate: (next) => latest.current.onUpdate(next),
      onRefused: (error) => toast.error((error as Error).message),
      onSending: setSending,
    })
    return (action: A) => (playHeld() ? Promise.resolve(false) : sender(action))
  }, [api, code])
  return { send, sending }
}

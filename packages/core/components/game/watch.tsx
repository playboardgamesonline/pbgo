"use client"

import { ArrowLeft01Icon, ViewIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { ApiClientError, type GameApi } from "../../lib/api"
import { LIVE_PATH } from "../../lib/admin-nav"
import { ApiOverrideProvider, useBinding } from "../../lib/binding-context"
import type { PublicGame, SavedState } from "../../lib/game-types"
import { NO_RANK_CHANGE } from "../../lib/rank-change"
import { subscribeToGame } from "../../lib/realtime"
import { ContinueProvider } from "./continue-context"
import { BoardEntry } from "./ready-screen"

/** How often the watching screen reads the table again, on top of the table's own broadcast of each move, in milliseconds */
const POLL_MS = 3000

/**
 * The gamemaster watching a real table (`/gamemaster/<slug>/watch/<code>`, from the Live page): the game's own board and the screen around it, drawn as the seat picked sees the table (a board is drawn for a seat), read again at every move
 * the table broadcasts and every few seconds. Read only: every call of the board is answered with the table as it is (`ApiOverrideProvider`), nothing is sent to the game's routes, and the server would refuse a move anyway, since the gamemaster sits at
 * no table, and the board is not drawn while the table is starting (its loading channel speaks for a seat). The bar at the top says so, picks the seat looked from (the hand of that player is shown: the gamemaster's eyes only) and leads back to the Live page.
 */
export function WatchClient({ initial, data }: { initial: PublicGame; data?: unknown }) {
  const { SLUG, Game } = useBinding()
  const [game, setGame] = useState<PublicGame>(initial)
  const [receivedAt, setReceivedAt] = useState(() => performance.now())
  const [seat, setSeat] = useState<string | null>(initial.meId)
  const [error, setError] = useState<string | null>(null)
  // Another seat draws the board again from nothing, as a page that opens on it
  const [generation, setGeneration] = useState(0)
  const seatRef = useRef(seat)
  const current = useRef(initial)
  const version = useRef(initial.version)

  const read = useCallback(async (): Promise<PublicGame> => {
    const query = new URLSearchParams({ code: initial.code, ...(seatRef.current ? { seat: seatRef.current } : {}) })
    const response = await fetch(`/gamemaster/api/${SLUG}/watch?${query}`, { cache: "no-store" })
    const answer = (await response.json().catch(() => ({ error: "SERVER_ERROR" }))) as PublicGame & { error?: string }
    if (!response.ok) throw new ApiClientError(answer.error ?? "SERVER_ERROR")
    return answer
  }, [SLUG, initial.code])

  const reload = useCallback(async () => {
    try {
      const next = await read()
      if (next.version >= version.current || next.meId !== current.current.meId) {
        version.current = next.version
        current.current = next
        setGame(next)
        setReceivedAt(performance.now())
      }
      setError(null)
      return next
    } catch (e) {
      setError(e instanceof ApiClientError && e.code === "GAME_NOT_FOUND" ? "This table is gone." : "The table could not be read.")
      return current.current
    }
  }, [read])

  useEffect(() => {
    const stop = subscribeToGame(SLUG, initial.code, { onUpdate: (v) => v > version.current && void reload() })
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") void reload()
    }, POLL_MS)
    return () => {
      stop()
      clearInterval(poll)
    }
  }, [SLUG, initial.code, reload])

  const api = useMemo<GameApi>(() => {
    // Whatever the board asks, the answer is the table as it is: nothing is played, joined or left from here
    const same = async () => current.current
    return {
      create: same,
      read: () => reload(),
      join: same,
      leave: same,
      kick: same,
      options: same,
      settings: same,
      start: same,
      ready: same,
      action: same,
      takeBack: same,
      tick: same,
      replay: same,
      rank: async () => ({ ...NO_RANK_CHANGE, recorded: true }),
      takeover: same,
      custom: () => Promise.reject(new ApiClientError("INVALID_ACTION")),
      debug: same,
      debugState: async (): Promise<SavedState> => ({ game: SLUG, players: current.current.players.map((player) => player.id), state: null, savedAt: new Date().toISOString() }),
      debugLoad: same,
      chat: () => Promise.reject(new ApiClientError("INVALID_ACTION")),
      chatRooms: async () => ({ table: false, rooms: [] }),
      link: () => window.location.href,
    }
  }, [reload, SLUG])

  const lookFrom = useCallback(
    async (id: string) => {
      seatRef.current = id
      setSeat(id)
      const url = new URL(window.location.href)
      url.searchParams.set("seat", id)
      window.history.replaceState(null, "", url)
      await reload()
      setGeneration((g) => g + 1)
    },
    [reload],
  )

  const leave = () => window.location.assign(LIVE_PATH)
  if (!Game) return null

  return (
    <ApiOverrideProvider api={api}>
      <ContinueProvider value={leave}>
        {/* No board while the table is starting: its start screen tells the other players how far each board has loaded (`openLoading`, keyed by the seat), and a watching board must say nothing in a player's name */}
        {game.meId && game.view && game.status !== "starting" ? (
          <BoardEntry key={generation} game={game} receivedAt={receivedAt} reload={() => void reload()} data={data} onUpdate={() => {}} onLeave={leave} />
        ) : (
          <div className="platform flex min-h-dvh items-center justify-center bg-background font-sans text-muted-foreground">
            {game.status === "lobby"
              ? "This table is waiting for players: nothing to watch yet."
              : game.status === "starting"
                ? "The players are getting ready. The board shows as soon as the game begins."
                : "Nobody sits at this table any more."}
          </div>
        )}
      </ContinueProvider>
      <WatchBar game={game} seat={seat} error={error} onSeat={(id) => void lookFrom(id)} />
    </ApiOverrideProvider>
  )
}

function WatchBar({ game, seat, error, onSeat }: { game: PublicGame; seat: string | null; error: string | null; onSeat: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const seated = game.players.filter((player) => !player.left)
  const state = game.status === "over" ? "game over" : game.status === "starting" ? "starting" : "in progress"
  return (
    <div className="platform pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4 font-sans text-foreground">
      <div className="pointer-events-auto flex max-w-xl flex-col items-stretch gap-3 rounded-2xl border glass p-2">
        <div className="flex items-center gap-1">
          <Button asChild size="icon-sm" variant="ghost" aria-label="Back to Live">
            <a href={LIVE_PATH}>
              <HugeiconsIcon icon={ArrowLeft01Icon} />
            </a>
          </Button>
          <button type="button" onClick={() => setOpen((o) => !o)} className="flex cursor-pointer items-center gap-2 px-2 text-sm" aria-expanded={open}>
            <HugeiconsIcon icon={ViewIcon} className="size-4" />
            <span className="font-medium">Watching</span>
            <span className="text-muted-foreground">
              {game.code} · {state} · seen by {game.players.find((player) => player.id === seat)?.nickname ?? "nobody"}
            </span>
          </button>
        </div>
        {error && <p className="px-2 text-sm text-destructive">{error}</p>}
        {open && (
          <div className="flex flex-col gap-2 px-2 pb-1 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-20 shrink-0 text-muted-foreground">Seen by</span>
              {seated.map((player) => (
                <Button key={player.id} size="xs" variant={player.id === seat ? "default" : "outline"} onClick={() => onSeat(player.id)}>
                  {player.nickname}
                </Button>
              ))}
            </div>
            <p className="text-muted-foreground">Read only: nothing you press is played. The hand shown is the player&apos;s own, for your eyes only.</p>
          </div>
        )}
      </div>
    </div>
  )
}

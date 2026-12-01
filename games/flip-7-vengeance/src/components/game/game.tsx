"use client"

import type { GameEvent, PlayerView } from "@flip-7-vengeance/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, PlayerName, Ticker, useAnnouncements } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { Button } from "@pbgo/ui/game/button"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  onLoaded?: () => void
  /** Where the clock of the step ends, on the page's clock: the platform counts it, the board draws it (`BoardProps.deadlineAt`) */
  deadlineAt?: number | null
}

export function Game(props: Props) {
  const view = props.game.view
  if (!view) return null
  return (
    <GameProvider game={props.game} view={view}>
      <Table {...props} />
    </GameProvider>
  )
}

function eventText(e: GameEvent) {
  if (e.type === "cardPlayed") return `joue ${e.card.value}`
  if (e.type === "trickWon") return "remporte le pli"
  return null
}

/**
 * The simultaneous step: everybody announces their number of tricks at the same time, in any order. A player who has bid
 * can still change their mind until the last one has, so the buttons stay on. Who has bid and who is still to is not shown here:
 * the ticker lists every seat for a step the game waits several players for (`game.waitingFor`).
 *
 * The bid is asked on the table, with the bid cards (`board/bids.tsx`), which is the way for a pointer. This panel is the way with the keyboard and a screen reader, which cannot press a card of a canvas: it stays out of
 * sight until it is reached with the Tab key, and then it is drawn over the table as it always was.
 */
function BidPanel({ sending, onBid }: { sending: boolean; onBid: (amount: number) => void }) {
  const { view } = useGame<PlayerView>()
  const me = view.me
  if (view.phase !== "bidding" || !me) return null
  return (
    <div className="sr-only focus-within:not-sr-only">
      <div className="pointer-events-none absolute inset-x-0 top-[32%] z-30 flex justify-center px-4">
        <div className="pointer-events-auto flex max-w-full flex-col items-center gap-3 rounded-2xl bg-black/60 px-6 py-4 text-center text-foreground shadow-lg backdrop-blur">
          <p className="font-display text-lg tracking-[0.14em] uppercase">Combien de plis allez-vous remporter ?</p>
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: me.hand.length + 1 }, (_, amount) => (
              <Button key={amount} size="icon-lg" variant={me.bid === amount ? "default" : "secondary"} aria-pressed={me.bid === amount} disabled={sending} onClick={() => onBid(amount)}>
                {amount}
              </Button>
            ))}
          </div>
          {me.bid !== null && <p className="text-xs text-foreground/60">Vous pouvez encore changer votre annonce.</p>}
        </div>
      </div>
    </div>
  )
}

/** Under the main line of the ticker: the round, and once the bids are revealed what each player won out of what they announced. */
function RoundStatus() {
  const { view } = useGame<PlayerView>()
  const revealed = view.phase === "playing" && view.players.some((p) => p.bid !== null)
  return (
    <>
      {`Manche ${view.round}/${view.options.rounds}${view.options.inverse ? " · la plus basse gagne" : ""}`}
      {revealed && (
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs tracking-[0.12em]">
          <span className="text-foreground/50">Plis / annonces</span>
          {view.players.map((p) => (
            <span key={p.id} className="inline-flex items-baseline gap-1.5">
              <PlayerName id={p.id} />
              <span>
                {p.pointsPerRound.at(-1) ?? 0}/{p.bid}
              </span>
            </span>
          ))}
        </div>
      )}
    </>
  )
}

function Table({ onUpdate, onLeave, held = false, onLoaded, deadlineAt = null }: Props) {
  const t = useText()
  const api = useApi()
  const { victoryPhrases, playerColors } = useSkin()
  const { game, view } = useGame<PlayerView>()
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<GameEvent>()
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings)
  const [sending, setSending] = useState(false)
  const previous = useRef<{ round: number; active: string | null; phase: string } | null>(null)

  const meId = view.me?.id ?? null
  const myTurn = view.phase === "playing" && !!meId && view.activePlayerId === meId
  const ended = view.phase === "over"
  // What the viewer has to do now: the table writes no sentence, the ticker says it. The demo's words are written here; a game's live in its Sanity
  const prompt = !meId || ended ? null : view.phase === "bidding" ? (view.me?.bid == null ? "Combien de plis allez-vous remporter ?" : "Vous pouvez encore changer votre annonce.") : myTurn ? "Jouez une carte." : null
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, active: view.activePlayerId, phase: view.phase }
    if (view.phase === "over") {
      if (before?.phase !== "over") {
        // `kind` is "defeat" for a table that lost together (a game whose players play on one side); this demo always ends in a victory
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, victoryPhrases, (points) => t("pointsShort", { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    if (!before || before.phase === "over") announce("C'est parti !", "start", { subtitle: `${view.options.rounds} manche${view.options.rounds > 1 ? "s" : ""}` })
    else if (before.round !== view.round) announce(`Manche ${view.round}`, "round")
    if (myTurn && (before?.active !== view.activePlayerId || before?.round !== view.round))
      announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.phase, view.round, view.activePlayerId, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  // The commands of the game and the replay of its announcements: folders of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  useDebugFolder({
    folder: "Replay",
    tab: "TRANSITION",
    order: 1,
    closed: false,
    schema: ({ button }) => ({
      "Start announcement": button(() => announce("C'est parti !", "start", { subtitle: "3 manches" })),
      "Round announcement": button(() => announce("Manche 2", "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Victory announcement": button(() => announce("Victoire de", "victory", { subtitle: "Oré · 9 pts", seats: seatsFor(game.players.slice(0, 1).map((p) => p.id)) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 12 }) })),
    }),
  })

  async function send(action: { type: string } & Record<string, unknown>) {
    setSending(true)
    try {
      onUpdate(await api.action(game.code, action))
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  async function play(cardId: string) {
    if (myTurn && !sending) await send({ type: "playCard", cardId })
  }

  async function bid(amount: number) {
    if (view.phase === "bidding" && meId && !sending) await send({ type: "bid", amount })
  }

  const history = useMemo(
    () =>
      groupTurns(
        log.map((line) => line.event),
        {
          actor: (e) => (e.type === "newRound" ? null : e.playerId),
          closes: (e) => e.type === "trickWon",
          render: eventText,
        },
      ),
    [log],
  )

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : view.activePlayerId}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={prompt}
          status={!ended && <RoundStatus />}
          history={history}
        />
      }
      overlay={
        <>
          {announcement}
          <BidPanel sending={sending} onBid={bid} />
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} pointsText={(points) => t("pointsShort", { points })} myTurn={myTurn && !sending} onPlay={play} canBid={view.phase === "bidding" && !!meId && !sending} onBid={bid} deadlineAt={deadlineAt} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}

"use client"

import type { LoveLetterEvent, PlayerView } from "@love-letter/engine"
import { CHARACTER_KEYS } from "@love-letter/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { useMoveClock } from "@pbgo/core/components/game/use-move-clock"
import { useLogSounds } from "@pbgo/core/components/game/use-log-sounds"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, sentenceOf } from "../../lib/history"
import { cuesOf } from "../../lib/sounds"
import { fill } from "../../lib/words"
import { type Arrival, type Reveal, timelineOf } from "../board/pacing"
import { ON_SCREEN, useHolds, useReveal } from "../board/sequence"
import { type Choice, type ClientAction, NO_CHOICE, promptOf, type Step, stepOf, validChoice } from "../board/turn"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** No card waits for its turn to come in and nothing is shown: the cards of a table that was just opened are where they lie */
const NO_ENTRANCES: ReadonlyMap<number, Arrival> = new Map()
const NO_DRAWS: ReadonlyMap<string, number> = new Map()
const NO_REVEALS: readonly Reveal[] = []

/**
 * The announcements stay up longer than the platform's defaults: a game of reading, where the start of the game, a new round and the turn that comes to the viewer must be read before the table moves on. The presets are the platform's, only their time is the
 * game's, and the TRANSITION tab of the debug panel edits them.
 */
/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the faces, the names and the texts of the characters, the back of the cards and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  /** Where the table's clock ends on the page's own clock: the end of the break between two rounds */
  deadlineAt?: number | null
  onLoaded?: () => void
}

export function Game(props: Props) {
  const view = props.game.view
  if (!view) return null
  return (
    <GameProvider game={props.game} view={view}>
      <Board {...props} />
    </GameProvider>
  )
}

/** Under the main line of the ticker: the round and the favor tokens that win. */
function RoundStatus({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  // a viewer who is out of the round reads it on their plate, which says it of every player: the ticker says only what the table does not show
  return (
    <>
      <TurnInfo icon="round" text={catalog.words.round} values={{ number: view.round }} />
      <TurnInfo icon="goal" text={catalog.words.tokensToWin} values={{ count: view.target }} />
    </>
  )
}

function Board({ onUpdate, onLeave, held = false, deadlineAt = null, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<LoveLetterEvent>()
  // What no card shows is a line of the log, which makes its sound: a player is knocked out of the round. The sounds of a card that moves or is touched are the card's own
  useLogSounds<LoveLetterEvent>({ cues: cuesOf })
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that come in one after the other, the reveals to read, the announcements and the end screen.
  // A table that is opened, or reloaded, is drawn as it is and plays nothing (`playing`), but for the opening deal, which is drawn when the start screen goes
  const motion = useMotion()
  const timeline = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
  const { busy, playing, openedAt } = useMoveClock(timeline, held)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const [sending, setSending] = useState(false)
  // What the viewer has picked this turn (`turn.ts`): the table draws the cards for it and the ticker says what to do next, so it is held here, above both. A pick that no longer fits the view (the card left the hand, the turn passed) is dropped
  const [picked, setPicked] = useState<Choice>(NO_CHOICE)
  const choice = validChoice(view, picked)
  if (choice !== picked) setPicked(choice)
  const previous = useRef<{ round: number; turn: string | null; phase: string } | null>(null)

  const meId = view.me?.id ?? null
  const phase = view.phase
  // The player the game waits for: who plays a card (or keeps one), or deals once a round is counted; nobody once the game is over
  const turn = phase.kind === "turn" || phase.kind === "keep" ? phase.player : phase.kind === "between" ? phase.next : null
  const myTurn = !!meId && (phase.kind === "turn" || phase.kind === "keep") && phase.player === meId
  const ended = phase.kind === "over"
  // The players shown with an announcement: the viewer for "your turn", the winners for the victory
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  // The opening band is for a table that starts now: a board that comes back to a game under way (a reload, a new mount) says nothing
  const [opening] = useState(() => game.status === "starting")

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { round: view.round, turn, phase: phase.kind }
    if (phase.kind === "over") {
      if (before?.phase !== "over") {
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, [t("winnerTitle")], (points) => t("pointsShort", { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    // The end of a round is said, with who won the favor token and the card they won it with (the hands left are face up between two rounds), so that it is read before the next round is dealt (the owner asked, 2026-11-29: the next deal came too fast to see who had won)
    if (phase.kind === "between" && before && before.phase !== "between") {
      const cards = phase.winners.flatMap((id) => view.players.find((player) => player.id === id)?.hand ?? []).map((face) => catalog.names[face.type])
      const spy = phase.spy === null ? null : fill(words.eventSpy, { player: nickname(phase.spy) })
      announce(fill(words.eventEnd, { winners: phase.winners.map(nickname).join(", ") }), "round", {
        subtitle: [cards.join(", "), spy].filter(Boolean).join(" · ") || undefined,
        seats: seatsFor(phase.winners),
      })
    }
    if (!before ? opening : before.phase === "over") announce(words.start, "start", { subtitle: fill(words.tokensToWin, { count: view.target }) })
    if (myTurn && (before?.turn !== turn || before?.round !== view.round || before?.phase !== phase.kind)) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor(meId ? [meId] : []) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last phase, round or turn, so it runs on those and on the start screen going, never on every new view
  }, [phase.kind, view.round, turn, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  /** What the viewer does: a card played, a card kept, the next round dealt. One move at a time: nothing can be pressed until the answer comes, and a refusal is a toast */
  async function send(action: ClientAction) {
    if (sending) return
    setSending(true)
    try {
      onUpdate(await api.action(game.code, action))
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  // The commands of the game: a folder of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there
  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT TURN · auto play": button(() => runDebugCommand("turn")),
        "ROUND · play to its count": button(() => runDebugCommand("round")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )
  // The table rigged to reach a situation at once (the engine's own debug commands, which act on the turn that waits for a card): the Countess rule, a card of any character in hand, the deck nearly out, every other player protected, a game nearly won
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => ({
        "Countess and King in hand": button(() => runDebugCommand("countessAndKing")),
        // one card of each character in hand, to try what it does at once
        ...Object.fromEntries(CHARACTER_KEYS.map((key) => [`${key[0]!.toUpperCase()}${key.slice(1)} in hand`, button(() => runDebugCommand(`${key}InHand`))])),
        "Deck down to two cards": button(() => runDebugCommand("twoCardsLeft")),
        "Deck down to one card": button(() => runDebugCommand("oneCardLeft")),
        "Every other player protected": button(() => runDebugCommand("allProtected")),
        "One token short of winning": button(() => runDebugCommand("nearTarget")),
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
      "Start announcement": button(() => announce(words.start, "start", { subtitle: fill(words.tokensToWin, { count: view.target }) })),
      "Round announcement": button(() => announce(fill(words.round, { number: 2 }), "round")),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: t("pointsShort", { points: 2 }) })),
    }),
  })

  const history = useMemo(() => {
    const events = log.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, names: catalog.names, nickname }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [log, catalog])
  // What the last move shows to be read waits on the table for the time it takes to read it, and the controls wait for it to go; what the viewer has to do is said by the ticker, the table writes no sentence
  const reveal = useReveal(timeline.v, playing ? timeline.reveals : NO_REVEALS)
  const holds = useHolds(timeline.v, playing, timeline)
  const step: Step = reveal ? { kind: "none" } : stepOf(view, choice)
  // a viewer who is out of the round has nothing to do until it ends: their plate says it on the table, and the sentence says it to visitors who do not see the screen (the ticker reads a prompt out and never draws it)
  const out = view.me !== null && view.phase.kind !== "between" && view.phase.kind !== "over" && view.players.some((player) => player.id === view.me?.id && player.out)
  const prompt = sending ? null : out ? words.outOfRound : promptOf(step, words)

  // What another player did to the viewer, said on their screen alone (the kit's moments of information), over what the table shows of it: a Guard's question, a Priest's look, a Baron's comparison, a King's trade, a Prince's discard
  const moments = useInfoMoments<LoveLetterEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if (!meId) return null
      switch (event.kind) {
        case "guess":
          // said just above the medallion that the screen shows, the two together in the middle of the screen
          return event.target === meId ? { by: event.by, text: fill(words.momentGuess, { card: catalog.names[event.guess] }), place: ON_SCREEN.moment } : null
        case "look":
          return event.target === meId ? { by: event.by, text: words.momentLook } : null
        case "compare":
          return event.target === meId ? { by: event.by, text: words.momentCompare } : null
        case "swap":
          return event.target === meId ? { by: event.by, text: words.momentSwap } : null
        case "discard":
          return event.player === meId && event.by !== meId ? { by: event.by, text: fill(words.momentDiscard, { card: catalog.names[event.card.type] }), picture: catalog.faces[event.card.type] } : null
        default:
          return null
      }
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={
        <Ticker
          activePlayerId={ended ? null : turn}
          waitingFor={ended ? undefined : game.waitingFor}
          prompt={ended ? null : prompt}
          status={!ended && <RoundStatus catalog={catalog} />}
          history={history}
          // the break between two rounds is said once the last move has played out on the table; its clock deals the next round
          rest={view.phase.kind === "between" && !busy ? { round: view.round, endsAt: view.phase.clock ? deadlineAt : null } : null}
        />
      }
      overlay={
        <>
          {announcement}
          {moments}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene
        view={view}
        catalog={catalog}
        onAction={(action) => void send(action)}
        busy={sending}
        choice={choice}
        step={step}
        onChoice={setPicked}
        entrances={playing ? timeline.entrances : NO_ENTRANCES}
        drawn={playing ? timeline.drawn : NO_DRAWS}
        reveal={reveal}
        holds={holds}
        deal={openedAt === 0 || playing}
        held={held}
        onLoaded={onLoaded}
      />
    </GameHud>
  )
}

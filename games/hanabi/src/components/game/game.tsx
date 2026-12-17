"use client"

import { handSize, type HanabiEvent, type PlayerView } from "@hanabi/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useInfoMoments } from "@pbgo/core/components/game/info-moment"
import { useMoveClock } from "@pbgo/core/components/game/use-move-clock"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { useMotion } from "@pbgo/core/lib/use-motion"
import { type ClientCatalog, MISSING_CATALOG } from "../../lib/catalog"
import { actorsOf, sentenceOf } from "../../lib/history"
import { fill } from "../../lib/words"
import { timelineOf } from "../board/pacing"
import { type ClientAction, handOfViewer, moveAction, NO_PICK, offerOf, type Pick, promptOf, validPick } from "../board/turn"
import { DiscardChoice, HandBar } from "./bars"
import { useNumerals } from "./numerals"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/**
 * The announcements stay up longer than the platform's defaults: a game of reading the table, where the start of the game, the last round and the turn that comes to the viewer must be read before the table moves on (the owner's word for every board). The presets
 * are the platform's, only their time is the game's, and the TRANSITION tab of the debug panel edits them.
 */
/** The engine's commands that bring the table to a situation of the board at once (`GAME.debug` of the engine, the scenarios of the sandbox), with the name each has in the debug panel */
const RIGS: [command: string, label: string][] = [
  ["clued", "Information given to every hand"],
  ["noClues", "No blue token left"],
  ["oneMistakeLeft", "Two mistakes made"],
  ["defeat", "The third mistake (lost)"],
  ["lastCard", "Draw pile down to one card"],
  ["lastRound", "The last round"],
  ["fiveToPlay", "One play from 25"],
  ["perfect", "Won at 25"],
  ["rearranged", "A hand rearranged"],
  ["tileToTurn", "A bonus tile to turn (5 Flamboyants)"],
]

/** `held` and `onLoaded` are the start screen's (PLT-107): behind it the board is drawn and loads, says so, and holds its opening (the camera's entrance, the start announcement) until the screen goes */
type Props = {
  game: PublicGame<PlayerView>
  /** What `loadGameData` of the server binding gave: the pictures, the colours and the words of the board, from Sanity */
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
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

/** Under the main line of the ticker: the last round, with the turns that are left. Nothing before it */
function Status({ catalog }: { catalog: ClientCatalog }) {
  const { view } = useGame<PlayerView>()
  if (view.turnsLeft === null) return null
  return <TurnInfo icon="turns" text={catalog.words.lastRoundStatus} values={{ count: view.turnsLeft }} />
}

function Board({ onUpdate, onLeave, held = false, onLoaded, data }: Props) {
  const t = useText()
  const api = useApi()
  const { playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  // What the server sends is the catalog of Sanity; a board shown with none (the admin's preview) reads every word as missing
  const catalog = (data as ClientCatalog | undefined) ?? MISSING_CATALOG
  const { words } = catalog
  // What happened, as the platform keeps it for the table and sends it to this player: the state and the view hold no log
  const log = useGameLog<HanabiEvent>()
  // How long the last move takes to play out (`timelineOf`). The board draws the view at once; what it holds back waits for that time: the cards that come in one after the other, the cards a piece of information points at, the announcements and the end
  // screen. A table that is opened, or reloaded, is drawn as it is and plays nothing (`playing`), but for the opening deal, which is drawn when the start screen goes
  const motion = useMotion()
  const players = view.hands.length
  const timeline = useMemo(() => timelineOf(log, players * handSize(players), motion === "reduced"), [log, players, motion])
  const { busy, playing } = useMoveClock(timeline, held)
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings, { paused: busy })
  const [sending, setSending] = useState(false)
  // What the viewer has picked (`turn.ts`): the table draws the cards for it, and the ticker and the row at the foot of the screen say what to do with it, so it is held here, above both. A pick that no longer fits the view (the card left the hand, the turn
  // passed, the lid is empty) is dropped
  const [picked, setPicked] = useState<Pick>(NO_PICK)
  const pick = validPick(view, picked)
  if (pick !== picked) setPicked(pick)
  const offer = offerOf(view, pick, sending)
  const previous = useRef<{ turn: string | null; last: boolean; over: boolean } | null>(null)

  const meId = view.me
  const ended = view.results !== null
  // The players shown with an announcement: the viewer for "your turn", everybody for the end of a game played together
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)

  // The opening band is for a table that starts now: a board that comes back to a game under way (a reload, a new mount) says nothing
  const [opening] = useState(() => game.status === "starting")

  useEffect(() => {
    // The start screen holds the start of the game: its announcement comes when the screen goes
    if (held) return
    const before = previous.current
    previous.current = { turn: view.turn, last: view.turnsLeft !== null, over: ended }
    if (ended) {
      if (!before?.over && view.results) {
        const { score, rating } = view.results
        // the end takes the place of a turn or a last round that was still waiting for the move to play out
        if (rating === null) announce(t("defeatTitle"), "defeat", { subtitle: words.endMistakes, replace: ["turn", "round"] })
        else announce(catalog.ratings[rating].label, "victory", { subtitle: `${t("pointsShort", { points: score })} · ${catalog.ratings[rating].line}`, sound: "victory", seats: seatsFor(view.hands.map((hand) => hand.playerId)), replace: ["turn", "round"] })
      }
      return
    }
    if (!before && opening) announce(words.start, "start")
    if (view.turnsLeft !== null && before && !before.last) announce(words.lastRound, "round", { subtitle: words.lastRoundDetail })
    if (meId && view.turn === meId && before?.turn !== view.turn) announce(t("yourTurn"), "turn", { sound: "turn", replace: ["turn"], seats: seatsFor([meId]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it says what changed since the last turn, the last round or the end, so it runs on those and on the start screen going, never on every new view
  }, [view.turn, view.turnsLeft !== null, ended, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  /** What the viewer does: a piece of information given, a card played or discarded, a card of their hand moved or shifted. One move at a time: nothing can be pressed until the answer comes, and a refusal is a toast */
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

  // The commands of the game: folders of the debug panel, written down here and drawn by the panel (`DebugSlot`) when it is there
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
  useDebugFolder(
    {
      folder: "Rig the table",
      tab: "GAME",
      order: 1,
      closed: false,
      schema: ({ button }) => Object.fromEntries(RIGS.map(([command, label]) => [label, button(() => runDebugCommand(command as ClientDebugCommand))])),
    },
    [game.code],
  )
  useDebugFolder({
    folder: "Replay",
    tab: "TRANSITION",
    order: 1,
    closed: false,
    schema: ({ button }) => ({
      "Start announcement": button(() => announce(words.start, "start")),
      "Last round announcement": button(() => announce(words.lastRound, "round", { subtitle: words.lastRoundDetail })),
      "Your turn announcement": button(() => announce(t("yourTurn"), "turn", { seats: seatsFor(meId ? [meId] : []) })),
      "Defeat announcement": button(() => announce(t("defeatTitle"), "defeat", { subtitle: words.endMistakes })),
    }),
  })

  const history = useMemo(() => {
    const events = log.map((line) => line.event)
    const actors = actorsOf(events)
    const context = { words: catalog.words, suits: catalog.suits, tiles: catalog.tiles, ratings: catalog.ratings, nickname }
    return groupTurns(
      events.map((event, i) => ({ event, actor: actors[i] ?? null })),
      { actor: (entry) => entry.actor, render: (entry) => sentenceOf(entry.event, context) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the history follows the log and the catalog; `nickname` is a new function on every render and says the same thing
  }, [log, catalog])

  // What the viewer has to do is said by the ticker; the table writes no sentence. Nothing while a move is on its way
  const prompt = sending ? null : promptOf(view, offer, words, nickname, (tile) => catalog.tiles[tile].name)
  const pickedCard = pick.kind === "card" ? handOfViewer(view).find((card) => card.id === pick.card) : undefined

  // What a teammate told the viewer, said on their screen alone (the kit's moments of information): how many of their cards, and the colour or the value; the cards it points at light on the table
  const numerals = useNumerals(catalog)
  const moments = useInfoMoments<HanabiEvent>({
    log,
    held,
    paused: !!current,
    momentOf: (event) => {
      if (event.kind !== "clue" || event.to !== meId) return null
      // "Camille told you ×2" and what, as the cards print it: the value as the numeral of its card, the colour as its pictogram in that colour
      const numeral = "value" in event ? numerals[event.value] : null
      const told = "color" in event ? { mark: { src: catalog.suits[event.color].pictogram, color: catalog.suits[event.color].color } } : numeral ? { mark: { src: numeral, color: "var(--foreground)" } } : { figure: event.value }
      return { by: event.by, text: words.momentClue, count: event.cards.length, ...told }
    },
  })

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={ended ? null : view.turn} waitingFor={ended ? undefined : game.waitingFor} prompt={ended ? null : prompt} status={!ended && <Status catalog={catalog} />} history={history} />}
      overlay={
        <>
          {announcement}
          {moments}
          {offer.move && pickedCard && !offer.bonus?.cards.length && (
            <HandBar
              catalog={catalog}
              left={offer.move.left}
              right={offer.move.right}
              shifted={offer.move.shifted}
              disabled={sending}
              onMove={(by) => {
                const action = moveAction(view, pickedCard.id, by)
                if (action) void send(action)
              }}
              onShift={() => void send({ type: "shift", card: pickedCard.id, shifted: !pickedCard.shifted })}
            />
          )}
          {offer.bonus && offer.bonus.cards.length > 0 && (
            <DiscardChoice
              catalog={catalog}
              label={fill(words.bonusTile, { tile: catalog.tiles[offer.bonus.tile].name })}
              cards={view.discard.filter((face) => offer.bonus?.cards.includes(face.id))}
              disabled={sending}
              onTake={(card) => void send({ type: "bonus", card })}
            />
          )}
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && !busy && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} catalog={catalog} pick={pick} offer={offer} onPick={setPicked} onAction={(action) => void send(action)} timeline={timeline} playing={playing} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}

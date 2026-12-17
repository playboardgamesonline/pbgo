"use client"

import type { PlayerView, WerewolfEvent } from "@the-werewolves-of-millers-hollow/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { StalledTurn } from "@pbgo/core/components/game/stalled-turn"
import { useSkin, useText } from "@pbgo/core/components/skin-provider"
import type { ClientDebugCommand } from "@pbgo/core/lib/api"
import { useApi } from "@pbgo/core/lib/binding-context"
import type { PublicGame } from "@pbgo/core/lib/game-types"
import { seatsOf } from "@pbgo/core/lib/seat-avatar"
import { Button } from "@pbgo/ui/game/button"
import { PHASE_NAMES, ROLE_NAMES, WORDS } from "../../lib/words"

const Scene = dynamic(() => import("../board/scene").then((m) => m.Scene), { ssr: false })

/** `held` and `onLoaded` are the start screen's (PLT-107); `deadlineAt` is where the clock of the step ends, on the page's clock */
type Props = {
  game: PublicGame<PlayerView>
  data?: unknown
  onUpdate: (p: PublicGame) => void
  onLeave: () => void
  held?: boolean
  onLoaded?: () => void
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

type Send = (action: { type: string } & Record<string, unknown>) => void

/** The players the viewer may choose in the step they act in, and how many they choose: the engine refuses the rest */
function choiceOf(view: PlayerView, meId: string | null, waiting: readonly string[]): { pickable: string[]; count: number } {
  const me = view.me
  if (!me || !meId || !view.players[me.seat]?.alive) return { pickable: [], count: 0 }
  const living = view.players.filter((p) => p.alive).map((p) => p.id)
  const others = living.filter((id) => id !== meId)
  if (me.acting) {
    if (view.phase === "cupid") return { pickable: living, count: 2 }
    if (view.phase === "seer") return { pickable: others, count: 1 }
    if (view.phase === "wolves") return { pickable: others.filter((id) => !me.wolves.includes(id) && id !== me.lover), count: 1 }
    if (view.phase === "witch") return { pickable: me.potions?.poison ? others : [], count: 1 }
    return { pickable: [], count: 0 }
  }
  if (!waiting.includes(meId)) return { pickable: [], count: 0 }
  if (view.phase === "election") return { pickable: living, count: 1 }
  if (view.phase === "vote") return { pickable: others.filter((id) => id !== me.lover), count: 1 }
  if (view.phase === "hunter" || view.phase === "succession") return { pickable: others, count: 1 }
  return { pickable: [], count: 0 }
}

/** What the viewer does now, with buttons: the way of the keyboard and a screen reader, and the confirmations the table has no card for */
function ActionPanel({ picked, setPicked, sending, send }: { picked: string[]; setPicked: (ids: string[]) => void; sending: boolean; send: Send }) {
  const { game, view, nickname } = useGame<PlayerView>()
  const me = view.me
  const meId = me ? view.players[me.seat]!.id : null
  const waiting = game.waitingFor ?? []
  const { pickable, count } = choiceOf(view, meId, waiting)
  const [heal, setHeal] = useState(false)
  if (!me || !meId || view.phase === "over") return null
  const alive = view.players[me.seat]!.alive
  const littleGirl = view.phase === "wolves" && me.card.type === "littleGirl" && alive
  const acting = me.acting || waiting.includes(meId) || littleGirl
  if (!acting) return null

  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : count === 1 ? [id] : [...picked, id].slice(-count))
  const players = (ids: string[]) => (
    <div className="flex flex-wrap justify-center gap-2">
      {ids.map((id) => (
        <Button key={id} size="sm" variant={picked.includes(id) ? "default" : "secondary"} aria-pressed={picked.includes(id)} disabled={sending} onClick={() => toggle(id)}>
          {nickname(id)}
        </Button>
      ))}
    </div>
  )
  const confirm = (label: string, action: () => void, enabled = picked.length === count) => (
    <Button disabled={sending || !enabled} onClick={action}>
      {label}
    </Button>
  )
  const target = picked[0] ?? null

  let body: React.ReactNode = null
  switch (view.phase) {
    case "thief":
      body = (
        <div className="flex flex-wrap justify-center gap-2">
          {me.middle.map((c) => (
            <Button key={c.id} disabled={sending} onClick={() => send({ type: "steal", card: c.id })}>
              {WORDS.take(ROLE_NAMES[c.type])}
            </Button>
          ))}
          <Button variant="secondary" disabled={sending} onClick={() => send({ type: "steal", card: null })}>
            {WORDS.keep}
          </Button>
        </div>
      )
      break
    case "cupid":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.couple, () => send({ type: "couple", targets: picked }))}
        </>
      )
      break
    case "seer":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.see, () => target && send({ type: "see", target }))}
        </>
      )
      break
    case "wolves":
      body = littleGirl ? (
        <>
          {me.peek.length > 0 && <p className="text-sm">{`${WORDS.peek}: ${me.peek.map(nickname).join(", ")}`}</p>}
          <Button disabled={sending} onClick={() => send({ type: "spy" })}>
            {WORDS.spy}
          </Button>
        </>
      ) : (
        <>
          {me.spying && <p className="text-sm">{WORDS.spying}</p>}
          {me.picks.length > 0 && <p className="text-sm">{me.picks.map((p) => `${nickname(p.playerId)} → ${p.target ? nickname(p.target) : "…"}`).join(" · ")}</p>}
          {players(pickable)}
          {confirm(WORDS.bite, () => target && send({ type: "bite", target }))}
        </>
      )
      break
    case "witch":
      body = (
        <>
          {me.victim && <p className="text-sm">{`${WORDS.victim}: ${nickname(me.victim)}`}</p>}
          {me.victim && me.potions?.heal && (
            <Button variant={heal ? "default" : "secondary"} aria-pressed={heal} disabled={sending} onClick={() => setHeal(!heal)}>
              {WORDS.heal}
            </Button>
          )}
          {me.potions?.poison && (
            <>
              <p className="text-sm">{WORDS.poison}</p>
              {players(pickable)}
            </>
          )}
          {confirm(heal || target ? WORDS.brew : WORDS.noPotion, () => send({ type: "potion", heal, poison: target }), true)}
        </>
      )
      break
    case "debate":
      body = confirm(WORDS.ready, () => send({ type: "ready" }), true)
      break
    case "election":
    case "vote":
    case "hunter":
      body = (
        <>
          {players(pickable)}
          <div className="flex gap-2">
            {confirm(view.phase === "hunter" ? WORDS.shoot : PHASE_NAMES[view.phase], () => send({ type: view.phase === "hunter" ? "shoot" : "vote", target }))}
            <Button variant="secondary" disabled={sending} onClick={() => send({ type: view.phase === "hunter" ? "shoot" : "vote", target: null })}>
              {WORDS.nobody}
            </Button>
          </div>
        </>
      )
      break
    case "succession":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.name, () => target && send({ type: "name", target }))}
        </>
      )
      break
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="pointer-events-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl bg-black/60 px-6 py-4 text-center text-foreground backdrop-blur">
        <p className="font-display text-lg tracking-[0.14em] uppercase">{PHASE_NAMES[view.phase]}</p>
        {body}
      </div>
    </div>
  )
}

/** Under the main line of the ticker: the night or the day, and the viewer's own card */
function Status() {
  const { view } = useGame<PlayerView>()
  const night = view.phase === "thief" || view.phase === "cupid" || view.phase === "seer" || view.phase === "wolves" || view.phase === "witch"
  return (
    <>
      <TurnInfo icon="round" label={night ? WORDS.night(view.night) : WORDS.day(view.day)} />
      {view.me && <TurnInfo label={WORDS.yourCard} value={ROLE_NAMES[view.me.card.type]} />}
    </>
  )
}

function Table({ onUpdate, onLeave, held = false, onLoaded, deadlineAt = null }: Props) {
  const t = useText()
  const api = useApi()
  const { victoryPhrases, playerColors } = useSkin()
  const { game, view, nickname } = useGame<PlayerView>()
  const log = useGameLog<WerewolfEvent>()
  const settings = useAnnouncementSettings()
  const { announce, element: announcement, current } = useAnnouncements(settings)
  const [sending, setSending] = useState(false)
  // What the viewer has chosen, kept for the step it was chosen in: a new step starts with nothing chosen
  const stepKey = `${view.phase}:${view.night}:${view.day}`
  const [choice, setChoice] = useState<{ step: string; ids: string[] }>({ step: stepKey, ids: [] })
  const picked = choice.step === stepKey ? choice.ids : []
  const setPicked = (ids: string[]) => setChoice({ step: stepKey, ids })
  const previous = useRef<{ phase: string; night: number; day: number } | null>(null)

  const meId = view.me ? view.players[view.me.seat]!.id : null
  const ended = view.phase === "over"
  const waiting = game.waitingFor ?? []
  const { pickable, count } = choiceOf(view, meId, waiting)
  const seatsFor = (ids: readonly string[]) => seatsOf(game.players, ids, playerColors)
  const prompt = ended || !meId ? null : view.me?.acting || waiting.includes(meId) ? PHASE_NAMES[view.phase] : null

  useEffect(() => {
    if (held) return
    const before = previous.current
    previous.current = { phase: view.phase, night: view.night, day: view.day }
    if (view.phase === "over") {
      if (before?.phase !== "over") {
        const { phrase, detail, winners, kind } = winnerAnnouncement(game, view, victoryPhrases, (points) => t("pointsShort", { points }), t("defeatTitle"))
        announce(phrase, kind, { subtitle: detail, sound: kind === "victory" ? "victory" : undefined, seats: seatsFor(winners) })
      }
      return
    }
    if (!before) announce(WORDS.start, "start")
    else if (before.night !== view.night) announce(WORDS.night(view.night), "round")
    else if (before.day !== view.day) announce(WORDS.day(view.day), "round")
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the announcements follow the steps, not every view
  }, [view.phase, view.night, view.day, held])

  function runDebugCommand(command: ClientDebugCommand) {
    api
      .debug(game.code, command)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
  }

  useDebugFolder(
    {
      folder: "Phases",
      tab: "GAME",
      closed: false,
      schema: ({ button }) => ({
        "START · new game": button(() => runDebugCommand("start")),
        "NEXT STEP · auto play": button(() => runDebugCommand("turn")),
        "END · play to the end": button(() => runDebugCommand("over")),
      }),
    },
    [game.code],
  )

  const send: Send = (action) => {
    if (sending) return
    setSending(true)
    api
      .action(game.code, action)
      .then(onUpdate)
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setSending(false))
  }

  // A card pressed on the table chooses its player, as the panel's button does
  const pick = (id: string) => setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : count === 1 ? [id] : [...picked, id].slice(-count))

  const history = useMemo(() => {
    const idOf = (seat: number | null) => (seat === null || seat < 0 ? null : (view.players[seat]?.id ?? null))
    return groupTurns(
      log.map((line) => line.event),
      {
        actor: (e) => (e.type === "death" || e.type === "sheriff" ? idOf(e.seat) : e.type === "shot" ? idOf(e.seat) : null),
        render: (e) => {
          if (e.type === "death") return `${WORDS.dead} · ${ROLE_NAMES[e.card.type]}`
          if (e.type === "sheriff") return WORDS.sheriff
          if (e.type === "shot") return e.target === null ? `${WORDS.shoot} · ${WORDS.nobody}` : `${WORDS.shoot} · ${nickname(idOf(e.target) ?? "")}`
          return null
        },
      },
    )
  }, [log, view.players, nickname])

  return (
    <GameHud
      onLeave={onLeave}
      ticker={<Ticker activePlayerId={null} waitingFor={ended ? undefined : game.waitingFor} prompt={prompt} status={!ended && <Status />} history={history} />}
      overlay={
        <>
          {announcement}
          <ActionPanel picked={picked} setPicked={setPicked} sending={sending} send={send} />
          <StalledTurn onUpdate={onUpdate} />
          {ended && !current && <GameOver onUpdate={onUpdate} history={history} />}
          <DebugSlot />
        </>
      }
    >
      <Scene view={view} pickable={sending ? [] : pickable} picked={picked} onPick={pick} deadlineAt={deadlineAt} held={held} onLoaded={onLoaded} />
    </GameHud>
  )
}

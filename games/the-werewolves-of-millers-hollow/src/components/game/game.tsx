"use client"

import { NIGHT_STEPS, type PlayerView, WALL_MAX, type WerewolfEvent } from "@the-werewolves-of-millers-hollow/engine"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAnnouncementSettings } from "@pbgo/core/components/game/announcement"
import { GameProvider, useGame, useGameLog } from "@pbgo/core/components/game/context"
import { DebugSlot } from "@pbgo/core/components/game/debug-controls"
import { useDebugFolder } from "@pbgo/core/components/game/debug-folders"
import { GameOver, winnerAnnouncement } from "@pbgo/core/components/game/game-over"
import { GameHud, groupTurns, Ticker, TurnInfo, useAnnouncements } from "@pbgo/core/components/game/hud"
import { askText } from "@pbgo/core/components/game/prompt"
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

/** The building powers a player uses in the debate, with how many players each chooses */
const DAY_POWERS = { school: { type: "forbid", count: 2, label: WORDS.forbid }, church: { type: "confess", count: 1, label: WORDS.confess }, hovel: { type: "mend", count: 1, label: WORDS.mend }, barber: { type: "shave", count: 1, label: WORDS.shave } } as const

/** The building power the viewer may use now, in the debate: they live in it, alive, and its single power is left (the Schoolteacher's has none) */
function dayPower(view: PlayerView) {
  const me = view.me
  if (!me || view.phase !== "debate") return null
  const seat = view.players[me.seat]!
  if (!seat.alive || !seat.home || !(seat.home in DAY_POWERS)) return null
  const home = seat.home as keyof typeof DAY_POWERS
  if (home !== "school" && seat.used) return null
  return DAY_POWERS[home]
}

/** The players the viewer may choose in the step they act in, and how many they choose: the engine refuses the rest */
function choiceOf(view: PlayerView, meId: string | null, waiting: readonly string[]): { pickable: string[]; count: number } {
  const me = view.me
  const none = { pickable: [], count: 0 }
  if (!me || !meId) return none
  const alive = view.players[me.seat]?.alive
  const living = view.players.filter((p) => p.alive).map((p) => p.id)
  const others = living.filter((id) => id !== meId)
  const housed = view.players.filter((p) => p.alive && p.home !== null).map((p) => p.id)
  if (me.turn && alive) {
    switch (view.phase) {
      case "cupid":
        return { pickable: living, count: 2 }
      case "seer":
      case "wildChild":
      case "fox":
        return { pickable: others, count: 1 }
      case "defender":
        return { pickable: living.filter((id) => id !== me.shieldedLast), count: 1 }
      case "wolves":
        return { pickable: others.filter((id) => !me.wolves.includes(id) && id !== me.lover), count: 1 }
      case "bigBadWolf":
        return { pickable: others.filter((id) => !me.wolves.includes(id) && id !== me.lover && id !== me.victim), count: 1 }
      case "whiteWolf":
        return { pickable: me.wolves.filter((id) => living.includes(id)), count: 1 }
      case "witch":
        return { pickable: me.potions?.poison ? others : [], count: 1 }
      case "raven":
        return { pickable: view.mix.village ? housed : living, count: 1 }
      case "pyromaniac":
        return { pickable: housed, count: 1 }
      case "piper": {
        const free = others.filter((id) => !me.charmed.includes(id))
        return { pickable: free, count: Math.min(2, free.length) }
      }
      default:
        return none
    }
  }
  if (waiting.includes(meId)) {
    switch (view.phase) {
      case "election":
        return { pickable: living, count: 1 }
      case "captain":
        return { pickable: view.players.filter((p) => p.alive && p.home === "farm").map((p) => p.id), count: 1 }
      case "vote":
        return { pickable: others.filter((id) => id !== me.lover), count: 1 }
      case "chain":
        return { pickable: view.standing.filter((id) => id !== meId), count: 1 }
      case "hunter":
      case "succession":
        return { pickable: others, count: 1 }
      case "captainSuccession":
        return { pickable: view.players.filter((p) => p.alive && p.home === "farm").map((p) => p.id), count: 1 }
      case "scapegoat":
        return { pickable: living, count: living.length }
      case "bailiff":
        return { pickable: view.players.filter((p) => p.alive && p.home === null).map((p) => p.id), count: 1 }
    }
  }
  const power = dayPower(view)
  if (power) {
    const vagabond = (id: string) => view.players.find((p) => p.id === id)?.home === null
    const pool = power.type === "confess" ? others : power.type === "mend" ? view.players.filter((p) => p.alive && p.used && p.id !== meId).map((p) => p.id) : others.filter((id) => !vagabond(id))
    return { pickable: pool, count: power.count }
  }
  return none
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
  const seat = view.players[me.seat]!
  const alive = seat.alive
  const littleGirl = view.phase === "wolves" && (me.card.type === "littleGirl" || me.acting?.type === "littleGirl") && alive
  const judge = (view.phase === "vote" || view.phase === "chain") && me.powers.judge
  const pleading = view.phase === "pardon" && view.condemned === meId && !view.pleaded
  const lord = view.phase === "pardon" && seat.alive && seat.home === "manor"
  const servant = view.phase === "servant" && alive && me.card.type === "servant" && view.condemned !== meId && me.lover === null
  const power = dayPower(view)
  const acting = (me.turn && alive) || waiting.includes(meId) || littleGirl || judge || pleading || lord || servant || power !== null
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
  const pass = (action: () => void) => (
    <Button variant="secondary" disabled={sending} onClick={action}>
      {WORDS.pass}
    </Button>
  )
  const target = picked[0] ?? null
  /** A step where the viewer picks one player, or gives the power up */
  const single = (label: string, type: string, optional = true) => (
    <>
      {players(pickable)}
      <div className="flex gap-2">
        {confirm(label, () => target && send({ type, target }))}
        {optional && pass(() => send({ type, target: null }))}
      </div>
    </>
  )
  const choice = (yes: string, no: string, action: (value: boolean) => void) => (
    <div className="flex flex-wrap justify-center gap-2">
      <Button disabled={sending} onClick={() => action(true)}>
        {yes}
      </Button>
      <Button variant="secondary" disabled={sending} onClick={() => action(false)}>
        {no}
      </Button>
    </div>
  )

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
    case "sisters":
    case "brothers":
      body = me.family.length > 0 && <p className="text-sm">{`${WORDS.family}: ${me.family.map(nickname).join(", ")}`}</p>
      break
    case "seer":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.see, () => target && send({ type: "see", target }))}
        </>
      )
      break
    case "wildChild":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.chooseModel, () => target && send({ type: "model", target }))}
        </>
      )
      break
    case "wolfHound":
      body = choice(WORDS.wolfSide, WORDS.villageSide, (wolf) => send({ type: "side", wolf }))
      break
    case "actor":
      body = (
        <div className="flex flex-wrap justify-center gap-2">
          {me.aside.map((c) => (
            <Button key={c.id} disabled={sending} onClick={() => send({ type: "play", card: c.id })}>
              {WORDS.play(ROLE_NAMES[c.type])}
            </Button>
          ))}
          {pass(() => send({ type: "play", card: null }))}
        </div>
      )
      break
    case "fox":
      body = single(WORDS.sniff, "sniff")
      break
    case "defender":
      body = single(WORDS.shield, "shield")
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
    case "bigBadWolf":
      body = single(WORDS.bite, "devour")
      break
    case "infect":
      body = (
        <>
          {me.victim && <p className="text-sm">{`${WORDS.victim}: ${nickname(me.victim)}`}</p>}
          {choice(WORDS.infect, WORDS.noInfect, (infect) => send({ type: "infect", infect }))}
        </>
      )
      break
    case "whiteWolf":
      body = single(WORDS.betray, "betray")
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
    case "raven":
      body = single(WORDS.post, "post")
      break
    case "pyromaniac":
      body = single(WORDS.burn, "burn")
      break
    case "piper":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.charm, () => send({ type: "charm", targets: picked }))}
        </>
      )
      break
    case "debate":
      body = (
        <>
          {power && (
            <>
              <p className="text-sm">{WORDS.power}</p>
              {players(pickable)}
              {confirm(power.label, () => send(power.type === "forbid" ? { type: "forbid", targets: picked } : { type: power.type, target }), picked.length > 0)}
            </>
          )}
          {waiting.includes(meId) && confirm(WORDS.ready, () => send({ type: "ready" }), true)}
        </>
      )
      break
    case "election":
    case "captain":
    case "vote":
    case "hunter":
      body = (
        <>
          {waiting.includes(meId) && (
            <>
              {players(pickable)}
              <div className="flex gap-2">
                {confirm(view.phase === "hunter" ? WORDS.shoot : PHASE_NAMES[view.phase], () => send({ type: view.phase === "hunter" ? "shoot" : "vote", target }))}
                <Button variant="secondary" disabled={sending} onClick={() => send({ type: view.phase === "hunter" ? "shoot" : "vote", target: null })}>
                  {WORDS.nobody}
                </Button>
              </div>
            </>
          )}
          {judge && confirm(WORDS.judge, () => send({ type: "judge" }), true)}
        </>
      )
      break
    case "chain":
      body = (
        <>
          <p className="text-sm">{WORDS.standing(view.standing.length)}</p>
          {waiting.includes(meId) ? single(WORDS.clear, "vote", false) : view.chooser && <p className="text-sm">{WORDS.clearing(nickname(view.chooser))}</p>}
          {judge && confirm(WORDS.judge, () => send({ type: "judge" }), true)}
        </>
      )
      break
    case "wall":
      body = waiting.includes(meId) && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            disabled={sending}
            onClick={() =>
              void askText({ title: WORDS.wallTitle, description: WORDS.wallHelp, placeholder: WORDS.wallPlaceholder, confirm: WORDS.write, rules: { max: WALL_MAX } }).then(
                (text) => text !== null && send({ type: "write", text }),
              )
            }
          >
            {WORDS.write}
          </Button>
          <Button variant="secondary" disabled={sending} onClick={() => send({ type: "write", text: null })}>
            {WORDS.noLine}
          </Button>
        </div>
      )
      break
    case "pardon":
      body = pleading ? confirm(WORDS.plead, () => send({ type: "plead" }), true) : lord && choice(WORDS.pardon, WORDS.refuse, (pardon) => send({ type: "pardon", pardon }))
      break
    case "servant":
      body = servant && confirm(WORDS.serve, () => send({ type: "serve" }), true)
      break
    case "succession":
    case "captainSuccession":
      body = (
        <>
          {players(pickable)}
          {confirm(WORDS.name, () => target && send({ type: "name", target }))}
        </>
      )
      break
    case "scapegoat":
      body = (
        <>
          {players(pickable)}
          <div className="flex gap-2">
            {confirm(WORDS.choose, () => send({ type: "choose", targets: picked }), picked.length > 0)}
            {pass(() => send({ type: "choose", targets: pickable }))}
          </div>
        </>
      )
      break
    case "bailiff":
      body = single(WORDS.lodge, "lodge")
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

/** The lines of the wall, read before the night (New Moon p. 10): on the table through the night that follows, with nobody's name */
function Wall() {
  const { view } = useGame<PlayerView>()
  const log = useGameLog<WerewolfEvent>()
  const night = (NIGHT_STEPS as readonly string[]).includes(view.phase)
  const last = useMemo(() => {
    for (let i = log.length - 1; i >= 0; i--) {
      const e = log[i]!.event
      if (e.type === "wall") return e.lines
      if (e.type === "day") return null
    }
    return null
  }, [log])
  if (!night || last === null) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center px-4">
      <div className="flex max-w-md flex-col items-center gap-1 rounded-2xl bg-black/60 px-5 py-3 text-center text-foreground backdrop-blur">
        <p className="font-display text-sm tracking-[0.14em] uppercase">{WORDS.wall}</p>
        {last.length === 0 ? (
          <p className="text-sm">{WORDS.emptyWall}</p>
        ) : (
          last.map((line, i) => (
            // a line is typed by a player: session recordings show it masked
            <p key={i} className="ph-mask text-sm italic">
              “{line}”
            </p>
          ))
        )}
      </div>
    </div>
  )
}

/** Under the main line of the ticker: the night or the day, and the viewer's own card */
function Status() {
  const { view } = useGame<PlayerView>()
  const night = (NIGHT_STEPS as readonly string[]).includes(view.phase)
  return (
    <>
      <TurnInfo label={night ? WORDS.night(view.night) : WORDS.day(view.day)} />
      {view.me && <TurnInfo label={WORDS.yourCard} value={[view.me.card, ...(view.me.second ? [view.me.second] : [])].map((card) => ROLE_NAMES[card.type]).join(" · ")} />}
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
  const prompt = ended || !meId ? null : view.me?.turn || waiting.includes(meId) ? PHASE_NAMES[view.phase] : null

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
        actor: (e) => (e.type === "cleared" ? idOf(e.by) : e.type === "death" || e.type === "mesmerized" || e.type === "sheriff" || e.type === "captain" || e.type === "shot" || e.type === "idiot" || e.type === "served" ? idOf(e.seat) : null),
        render: (e) => {
          if (e.type === "death") return [WORDS.dead, ROLE_NAMES[e.card.type], ...(e.second ? [ROLE_NAMES[e.second.type]] : [])].join(" · ")
          if (e.type === "cleared") return WORDS.cleared(nickname(idOf(e.seat) ?? ""))
          if (e.type === "mesmerized") return WORDS.mesmerized
          if (e.type === "sheriff") return WORDS.sheriff
          if (e.type === "captain") return WORDS.captain
          if (e.type === "idiot" || e.type === "served") return ROLE_NAMES[e.card.type]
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
          <Wall />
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

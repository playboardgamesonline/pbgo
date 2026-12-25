"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { SandboxMoment, SandboxPlayedMessage, SandboxPlayMessage } from "@pbgo/core/lib/sandbox"
import { type Celebration, CELEBRATIONS, TRANSITION_FIELDS, TRANSITIONS } from "@pbgo/table/transitions"
import { Button } from "@pbgo/ui/platform/button"
import { Switch } from "@pbgo/ui/platform/switch"
import { Choice, GamePicker, Knob, LAB_GAMES, LabBoard, type LabGame, LabShell } from "../lab"

// The transitions lab: the real board of a game on the left (its engine, its layout, its cards), the controls on the right. Each transition of the kit (`TRANSITIONS` of @pbgo/table) has a button that plays it on that board, from a real state of
// the game, and every one of its settings, sent to the board as it changes.

type Settings = typeof TRANSITIONS
type Section = keyof Settings

const SPEEDS = { "1": "1×", "0.5": "½×", "0.25": "¼×" } as const

/** The games played in one round, which have no end of a round to show */
const ONE_ROUND = ["courtisans", "hanabi", "trio"]

const MOMENTS: readonly { section: Section; moment: SandboxMoment; title: string; note: string; button: string }[] = [
  { section: "opening", moment: "opening", title: "Opening", note: "A new deal, as a game that begins: the camera comes in, the names and the draw pile take their place, then the cards are dealt.", button: "Play the opening" },
  { section: "roundEnd", moment: "roundEnd", title: "End of a round", note: "The round is played to its last move, then ends: the cards come closer in a loose heap, the heap gathers into a pile that pours onto the draw pile, the table breathes, and the next deal starts.", button: "End the round" },
  { section: "end", moment: "end", title: "End of the game", note: "The camera turns to look at the winner from the middle of the table, the table darkens around it, something falls on it, and the end screen comes.", button: "End the game" },
]

/** What the screen tells the viewer in the course of a game, each shown by a real move of another player */
const NOTICES: readonly { moment: SandboxMoment; note: string; button: string }[] = [
  { moment: "turn", note: "The move of the player before the viewer, then the turn that comes to them.", button: "Your turn" },
  { moment: "told", note: "What another player does to the viewer: a card given, a clue, a question.", button: "Something is done to you" },
]

const OWN = "the game's own"

export function TransitionsLab({ boards }: { boards: string }) {
  const [game, setGame] = useState<LabGame>(LAB_GAMES[0]!)
  const [players, setPlayers] = useState(4)
  const [deal, setDeal] = useState(1)
  const [reduced, setReduced] = useState(false)
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("1")
  const [settings, setSettings] = useState<Settings>(TRANSITIONS)
  const [falls, setFalls] = useState<Celebration | typeof OWN>(OWN)
  const frame = useRef<HTMLIFrameElement>(null)
  // The notice being looked for, and the game that turned out to have none to show
  const [looking, setLooking] = useState<SandboxMoment | null>(null)
  const [without, setWithout] = useState<string | null>(null)
  useEffect(() => {
    const hear = (event: MessageEvent<Partial<SandboxPlayedMessage> | null>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== "pbgo:played") return
      setLooking(null)
      if (!event.data.found) setWithout(`${event.data.moment} ${game.slug}`)
    }
    window.addEventListener("message", hear)
    return () => window.removeEventListener("message", hear)
  }, [game.slug])
  const table = useMemo(() => ({ transitions: settings, speed: Number(speed), still: reduced, ...(falls === OWN ? {} : { celebration: { kind: falls } }) }), [settings, speed, reduced, falls])
  const play = (moment: SandboxMoment) => {
    const message: SandboxPlayMessage = { type: "pbgo:play", moment }
    frame.current?.contentWindow?.postMessage(message, window.location.origin)
    if (moment === "turn" || moment === "told") setLooking(moment)
  }
  const pick = (next: LabGame) => {
    setLooking(null)
    setGame(next)
  }
  return (
    <LabShell title="Transitions lab" board={<LabBoard boards={boards} game={game} players={players} deal={deal} table={table} frame={frame} />}>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">The game</h2>
        <GamePicker games={LAB_GAMES} game={game} players={players} onPick={pick} onPlayers={(count) => { setLooking(null); setPlayers(count) }} />
        <label className="flex items-center justify-between gap-3 text-sm">
          Less motion
          <Switch checked={reduced} onCheckedChange={setReduced} />
        </label>
        <span className="text-sm">Speed</span>
        <Choice value={speed} options={Object.keys(SPEEDS) as (keyof typeof SPEEDS)[]} label={(one) => SPEEDS[one]} onPick={setSpeed} />
        <Button variant="outline" onClick={() => { setLooking(null); setDeal((n) => n + 1) }}>
          Another deal
        </Button>
      </section>
      <section className="flex flex-col gap-3 border-t pt-5">
        <h2 className="text-sm font-medium">Notices</h2>
        {NOTICES.map(({ moment, note, button }) => (
          <div key={moment} className="flex flex-col gap-2">
            <Button variant="outline" disabled={looking !== null} onClick={() => play(moment)}>
              {looking === moment ? "Playing up to it…" : button}
            </Button>
            <p className="text-sm text-muted-foreground">{without === `${moment} ${game.slug}` ? `${game.name} has none to show.` : note}</p>
          </div>
        ))}
      </section>
      {MOMENTS.map(({ section, moment, title, note, button }) => {
        const none = moment === "roundEnd" && ONE_ROUND.includes(game.slug)
        return (
          <section key={section} className="flex flex-col gap-3 border-t pt-5">
            <h2 className="text-sm font-medium">{title}</h2>
            <p className="text-sm text-muted-foreground">{none ? `${game.name} is played in one round.` : note}</p>
            <Button variant="outline" disabled={none} onClick={() => play(moment)}>
              {button}
            </Button>
            {section === "end" && (
              <>
                <span className="text-sm">What falls</span>
                <Choice value={falls} options={[OWN, ...CELEBRATIONS]} onPick={setFalls} />
              </>
            )}
            <Fields section={section} settings={settings} onChange={setSettings} />
          </section>
        )
      })}
    </LabShell>
  )
}

/** The settings of one transition: a switch or a slider each. What falls at the end is picked apart, since a game may have its own */
function Fields({ section, settings, onChange }: { section: Section; settings: Settings; onChange: (settings: Settings) => void }) {
  const values = settings[section] as Record<string, unknown>
  const set = (key: string, value: unknown) => onChange({ ...settings, [section]: { ...values, [key]: value } })
  return Object.entries(TRANSITION_FIELDS[section]).map(([key, field]) => {
    if (typeof field === "string")
      return (
        <label key={key} className="flex items-center justify-between gap-3 text-sm">
          {field}
          <Switch checked={Boolean(values[key])} onCheckedChange={(on: boolean) => set(key, on)} />
        </label>
      )
    const [label, min, max, step] = field as [string, number, number, number]
    return typeof min === "number" ? <Knob key={key} label={label} value={Number(values[key])} min={min} max={max} step={step} onChange={(value) => set(key, value)} /> : null
  })
}

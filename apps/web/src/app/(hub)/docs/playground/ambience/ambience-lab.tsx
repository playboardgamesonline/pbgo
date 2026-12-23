"use client"

import { useState } from "react"
import { type Ambience, AMBIENCE_FIELDS, AMBIENCE_LIGHTS, AMBIENCE_MOTES, type AmbienceName, AMBIENCES } from "@pbgo/table/ambience"
import { Button } from "@pbgo/ui/platform/button"
import { Switch } from "@pbgo/ui/platform/switch"
import { Choice, Colour, GamePicker, Knob, LAB_GAMES, LabBoard, type LabGame, LabShell } from "../lab"

// The ambience lab: the real board of a game on the left (its engine, its layout, its cards: the made-up table of `/<slug>/preview/play`, in a frame, which can be played), in the light of a place (`AMBIENCES` of @pbgo/table), and every setting
// of it on the right, sent to the board as it changes. A switch turns it off and on, to see what it adds.

type Look = { place: AmbienceName } & Partial<Ambience>

/** The light proposed for each game: the place of its world, laid for its own table */
const LOOKS: Record<string, Look> = {
  courtisans: { place: "window", strength: 1, rays: 0.16, size: 24, x: -2, z: -1 },
  "flip-7": { place: "water" },
  "flip-7-vengeance": { place: "water" },
  skyjo: { place: "orchard", size: 11 },
  "love-letter": { place: "garden", color: "#ffd9a0" },
  odin: { place: "snow" },
  dnup: { place: "blinds", strength: 1 },
  hanabi: { place: "bamboo" },
  trio: { place: "palms" },
  "skull-king": { place: "ship", size: 24 },
}

const GAMES = LAB_GAMES.filter((game) => game.slug in LOOKS)
const lookOf = (slug: string): Ambience => {
  const { place, ...own } = LOOKS[slug]!
  return { ...AMBIENCES[place], ...own }
}

type Ground = keyof typeof GROUND_LABELS
const GROUND_LABELS = { cloth: "The game's cloth", sand: "Sand", snow: "Snow" } as const

const PLACES: Record<AmbienceName, string> = { window: "Window", garden: "Garden at night", ship: "Ship", hearth: "Hearth", water: "Water", orchard: "Under a tree", palms: "Palms", bamboo: "Bamboo", blinds: "Blind", snow: "Falling snow" }

export function AmbienceLab({ boards }: { boards: string }) {
  const [game, setGame] = useState<LabGame>(GAMES[0]!)
  const [players, setPlayers] = useState(4)
  const [deal, setDeal] = useState(1)
  const [place, setPlace] = useState<AmbienceName>(LOOKS[game.slug]!.place)
  const [ambience, setAmbience] = useState<Ambience>(lookOf(game.slug))
  const [ground, setGround] = useState<Ground>("cloth")
  const [on, setOn] = useState(true)
  const [reduced, setReduced] = useState(false)
  const change = (part: Partial<Ambience>) => setAmbience((now) => ({ ...now, ...part }))
  const pickPlace = (name: AmbienceName) => {
    setPlace(name)
    setAmbience(AMBIENCES[name])
  }
  return (
    <LabShell
      title="Ambience lab"
      board={<LabBoard boards={boards} game={game} players={players} deal={deal} table={{ ambience: on ? ambience : null, ground: ground === "cloth" ? null : ground, still: reduced }} />}
    >
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">The game</h2>
            <GamePicker
              games={GAMES}
              game={game}
              players={players}
              onPlayers={setPlayers}
              onPick={(next) => {
                setGame(next)
                setPlace(LOOKS[next.slug]!.place)
                setAmbience(lookOf(next.slug))
              }}
            />
            <label className="flex items-center justify-between gap-3 text-sm">
              Ambience
              <Switch checked={on} onCheckedChange={setOn} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              Less motion
              <Switch checked={reduced} onCheckedChange={setReduced} />
            </label>
            <Button variant="outline" onClick={() => setDeal((n) => n + 1)}>
              Another deal
            </Button>
          </section>
          <section className="flex flex-col gap-3 border-t pt-5">
            <h2 className="text-sm font-medium">The ground</h2>
            <Choice value={ground} options={Object.keys(GROUND_LABELS) as Ground[]} label={(name) => GROUND_LABELS[name]} onPick={setGround} />
          </section>
          <section className="flex flex-col gap-3 border-t pt-5">
            <h2 className="text-sm font-medium">The place</h2>
            <Choice value={place} options={Object.keys(PLACES) as AmbienceName[]} label={(name) => PLACES[name]} onPick={pickPlace} />
          </section>
          <section className="flex flex-col gap-3 border-t pt-5">
            <h2 className="text-sm font-medium">Settings</h2>
            <span className="text-sm">Light</span>
            <Choice value={ambience.light} options={AMBIENCE_LIGHTS} onPick={(light) => change({ light })} />
            <Colour label="Colour of the light" value={ambience.color} onPick={(color) => change({ color })} />
            <span className="text-sm">In the air</span>
            <Choice value={ambience.motes} options={AMBIENCE_MOTES} onPick={(motes) => change({ motes, count: ambience.count || 40 })} />
            <Colour label="Colour in the air" value={ambience.moteColor} onPick={(moteColor) => change({ moteColor })} />
            {Object.entries(AMBIENCE_FIELDS).map(([key, [label, min, max, step]]) => (
              <Knob key={key} label={label} value={ambience[key as keyof typeof AMBIENCE_FIELDS]} min={min} max={max} step={step} onChange={(value) => change({ [key]: value })} />
            ))}
          </section>
    </LabShell>
  )
}

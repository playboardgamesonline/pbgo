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
  courtisans: { place: "window", color: "#6fe3d0", strength: 0.4, shade: 0.45, rays: 0.5, size: 46, x: -3, z: 3, angle: -38, count: 340, glow: 1, moteSize: 2.4 },
  "flip-7": { place: "lamp", color: "#fff0cc", strength: 0.13, shade: 0.5, rays: 0.4, size: 38, x: 4, z: 5, motes: "dust", count: 300, glow: 1, moteSize: 1.2, moteColor: "#ffe9b8" },
  "flip-7-vengeance": { place: "lamp", color: "#ffe0c4", strength: 0.13, shade: 0.5, rays: 0.4, size: 38, x: 4, z: 5, motes: "dust", count: 300, glow: 1, moteSize: 1.2, moteColor: "#ffb9a0" },
  skyjo: { place: "lamp", strength: 0.15, shade: 0.52, rays: 0.4, size: 36, x: 3, z: 4, motes: "dust", count: 300, glow: 1, moteSize: 1.2 },
  "love-letter": { place: "roses", color: "#ff9d92", strength: 0.42, shade: 0.5, rays: 0.38, size: 38, blur: 1.5, x: 3, z: 3, count: 12, moteSize: 1 },
  odin: { place: "hearth", strength: 0.3, shade: 0.2, x: 11, z: 8, count: 70 },
  dnup: { place: "lamp", strength: 0.42, shade: 0.35, rays: 0.3, x: 3, z: 4, motes: "dust", count: 300, glow: 1, moteSize: 1.2 },
  hanabi: { place: "cherry", strength: 0.5, shade: 0.5, rays: 0.4, size: 40, blur: 1.5, motes: "dust", count: 320, glow: 1, moteSize: 1.2, moteColor: "#d6dfff" },
  trio: { place: "courtyard", color: "#efe6ee", strength: 0.44, shade: 0.75, rays: 0.36, size: 34, blur: 1.5, x: 1, z: -4, count: 340, glow: 1, moteSize: 1.2 },
  "skull-king": { place: "ship", shade: 0.5, rays: 0.42, size: 30, blur: 3, count: 340, glow: 1, moteSize: 1.2 },
}

const GAMES = LAB_GAMES.filter((game) => game.slug in LOOKS)
const lookOf = (slug: string): Ambience => {
  const { place, ...own } = LOOKS[slug]!
  return { ...AMBIENCES[place], ...own }
}

const PLACES: Record<AmbienceName, string> = { window: "Window", garden: "Garden at night", ship: "Ship", hearth: "Hearth", water: "Water", orchard: "Under a tree", palms: "Palms", bamboo: "Bamboo", cherry: "Cherry tree", courtyard: "Courtyard", roses: "Roses", lamp: "Lamp", blinds: "Blind", snow: "Falling snow" }

export function AmbienceLab({ boards }: { boards: string }) {
  const [game, setGame] = useState<LabGame>(GAMES[0]!)
  const [players, setPlayers] = useState(4)
  const [deal, setDeal] = useState(1)
  const [place, setPlace] = useState<AmbienceName>(LOOKS[game.slug]!.place)
  const [ambience, setAmbience] = useState<Ambience>(lookOf(game.slug))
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
      board={<LabBoard boards={boards} game={game} players={players} deal={deal} table={{ ambience: on ? ambience : null, still: reduced }} />}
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

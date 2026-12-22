"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { GAMES as REGISTRY } from "@pbgo/games/registry"
import { type Ambience, AMBIENCE_FIELDS, AMBIENCE_LIGHTS, AMBIENCE_MOTES, type AmbienceMessage, type AmbienceName, AMBIENCES } from "@pbgo/table/ambience"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { NavbarBrand } from "@pbgo/ui/platform/navbar"
import { Slider } from "@pbgo/ui/platform/slider"
import { Switch } from "@pbgo/ui/platform/switch"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"

// The ambience lab: the real board of a game on the left (its engine, its layout, its cards: the made-up table of `/<slug>/preview/play`, in a frame, which can be played), in the light of a place (`AMBIENCES` of @pbgo/table), and every setting
// of it on the right, sent to the board as it changes. A switch turns it off and on, to see what it adds.

type Look = { place: AmbienceName } & Partial<Ambience>

/** The light proposed for each game: the place of its world, laid for its own table */
const LOOKS: Record<string, Look> = {
  courtisans: { place: "window", strength: 1, rays: 0.16, size: 24, x: -2, z: -1 },
  "flip-7": { place: "water" },
  "flip-7-vengeance": { place: "water" },
  skyjo: { place: "garden" },
  "love-letter": { place: "window", size: 17, x: -1 },
  odin: { place: "snow" },
  dnup: { place: "window", color: "#ffe3f0", strength: 1, rays: 0.16, size: 21 },
  hanabi: { place: "garden" },
  trio: { place: "garden", color: "#dfe8ff", strength: 0.75 },
  "skull-king": { place: "ship", size: 24 },
}

/** How many turns are played before the board is shown: enough for every place of the layout to hold something */
const turnsOf = (slug: string) => (slug === "skull-king" ? 22 : 8)

const GAMES = REGISTRY.filter((game) => game.live && game.slug in LOOKS)
type Game = (typeof GAMES)[number]
const lookOf = (slug: string): Ambience => {
  const { place, ...own } = LOOKS[slug]!
  return { ...AMBIENCES[place], ...own }
}
const seatsOf = (game: Game) => ("players" in game ? game.players : { min: 2, max: 4 })

const PLACES: Record<AmbienceName, string> = { window: "Window", garden: "Garden at night", ship: "Ship", hearth: "Hearth", water: "Water", snow: "Snow" }

export function AmbienceLab({ boards }: { boards: string }) {
  const [game, setGame] = useState<Game>(GAMES[0]!)
  const [players, setPlayers] = useState(4)
  const [deal, setDeal] = useState(1)
  const [place, setPlace] = useState<AmbienceName>(LOOKS[game.slug]!.place)
  const [ambience, setAmbience] = useState<Ambience>(lookOf(game.slug))
  const [on, setOn] = useState(true)
  const [reduced, setReduced] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const seats = seatsOf(game)
  const seated = Math.min(seats.max, Math.max(seats.min, players))

  // The board is told each change, and the last one again when it says that its table is there
  useEffect(() => {
    const tell = () => {
      const message: AmbienceMessage = { type: "pbgo:ambience", ambience: on ? ambience : null, still: reduced }
      frame.current?.contentWindow?.postMessage(message, window.location.origin)
    }
    const hear = (event: MessageEvent<{ type?: string } | null>) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "pbgo:ambience-ready") tell()
    }
    tell()
    window.addEventListener("message", hear)
    return () => window.removeEventListener("message", hear)
  }, [ambience, on, reduced])

  const change = (part: Partial<Ambience>) => setAmbience((now) => ({ ...now, ...part }))
  const pickPlace = (name: AmbienceName) => {
    setPlace(name)
    setAmbience(AMBIENCES[name])
  }
  return (
    <div className="flex h-svh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <NavbarBrand href="/docs" aria-label="Docs">
          <Logo className="h-6" />
        </NavbarBrand>
        <h1 className="font-heading text-xl">Ambience lab</h1>
        <Link href="/docs/playground/transitions" className="ml-auto text-sm text-muted-foreground transition-colors hover:text-foreground">
          Transitions lab
        </Link>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="relative min-h-0 flex-1 max-lg:min-h-[55svh]">
          <iframe ref={frame} key={`${game.slug}-${seated}-${deal}`} title={`${game.name}, a made-up game`} src={`${boards}/${game.slug}/preview/play?players=${seated}&turns=${turnsOf(game.slug)}&seed=${deal}&bare`} className="absolute inset-0 size-full" />
        </main>
        <aside aria-label="Controls" className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t p-5 lg:w-[26rem] lg:border-t-0 lg:border-l">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">The game</h2>
            <Choice
              value={game.slug}
              options={GAMES.map((one) => one.slug)}
              label={(slug) => GAMES.find((one) => one.slug === slug)!.name}
              onPick={(slug) => {
                setGame(GAMES.find((one) => one.slug === slug)!)
                setPlace(LOOKS[slug]!.place)
                setAmbience(lookOf(slug))
              }}
            />
            <Knob label="Players" value={seated} min={seats.min} max={seats.max} step={1} onChange={setPlayers} />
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
        </aside>
      </div>
    </div>
  )
}

function Choice<T extends string>({ value, options, label = (one) => one, onPick }: { value: T; options: readonly T[]; label?: (option: T) => string; onPick: (option: T) => void }) {
  return (
    <ToggleGroup type="single" value={value} onValueChange={(next: string) => next && onPick(next as T)} variant="segmented" className="flex-wrap">
      {options.map((option) => (
        <ToggleGroupItem key={option} value={option} className="px-2 text-xs">
          {label(option)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Knob({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <div className="flex justify-between gap-3">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">{step >= 1 ? value : value.toFixed(2)}</span>
      </div>
      <Slider min={min} max={max} step={step} value={[value]} onValueChange={(next: number[]) => onChange(next[0]!)} aria-label={label} />
    </div>
  )
}

function Colour({ label, value, onPick }: { label: string; value: string; onPick: (color: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      {label}
      <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="h-8 w-12 cursor-pointer bg-transparent" />
    </label>
  )
}

"use client"

import Link from "next/link"
import { useCallback, useReducer, useRef, useState } from "react"
import { AnnouncementPresence } from "@pbgo/core/components/game/announcement-view"
import { ANNOUNCEMENT_PRESETS, announcementSettings } from "@pbgo/core/lib/announcement-settings"
import { seatTheme } from "@pbgo/core/lib/ui-theme"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { NavbarBrand } from "@pbgo/ui/platform/navbar"
import { Slider } from "@pbgo/ui/platform/slider"
import { Switch } from "@pbgo/ui/platform/switch"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { TRANSITION_FIELDS, TRANSITIONS } from "@pbgo/table/transitions"
import { SceneFrame } from "../../_specimens/scene/frame"
import { TransitionsLabScene } from "../../_specimens/scene/lazy"
import type { TransitionControl, TransitionLook, TransitionMoment } from "../../_specimens/scene/three/transitions-lab"

// The transitions lab: the table on the left, the controls on the right. Each transition of the kit (`TRANSITIONS` of @pbgo/table) has a button that plays it and every one of its settings, which the table reads as it plays. The look of a few
// games (the felt, the cloth of the curtain, its trim, what rains) shows how the same transition takes each game's colours.

const LOOKS: Record<string, TransitionLook & { label: string; fireworks?: boolean }> = {
  flip7: { game: "flip7", label: "Flip 7", edge: "#f5c542", confetti: ["#f5c542", "#e8493f", "#3fb6c7", "#ffffff", "#8fd16a"] },
  odin: { game: "odin", label: "Odin", edge: "#f4e3b5", confetti: ["#ffffff", "#7cd2e3", "#c8312f", "#f2c14e"] },
  skull: { game: "skull", label: "Skull King", edge: "#d8a640", confetti: ["#d8a640", "#f3e2b0", "#b3261e", "#1d1d1d"] },
  love: { game: "love", label: "Love Letter", edge: "#e0b75a", confetti: ["#e0b75a", "#f7d9e3", "#b8264f", "#ffffff"] },
  hanabi: { game: "hanabi", label: "Hanabi", edge: "#e9d38a", confetti: ["#ff5a5a", "#ffd24a", "#5ad1ff", "#7dff7a", "#ffffff"], fireworks: true },
}

/**
 * The colours of what falls at the end, each read from the game's own material: Courtisans' six families and Hanabi's five fireworks (their Sanity documents), the crimson and the gold of Love Letter's card back and logo, the golds of Skull
 * King's logo. "Auto" takes the game each fall goes best with; "One colour" is a single colour picked by hand
 */
const PALETTES: Record<string, { label: string; colors?: readonly string[] }> = {
  auto: { label: "Auto" },
  table: { label: "This table's game" },
  courtisans: { label: "Courtisans", colors: ["#a3bcc2", "#4a73b5", "#f5b935", "#d2415e", "#0f8a69", "#8d9431"] },
  love: { label: "Love Letter", colors: ["#a04d58", "#823c45", "#e5c38b", "#eece95", "#f08ab8"] },
  hanabi: { label: "Hanabi", colors: ["#e40137", "#1aabe3", "#28b886", "#f9f06b", "#ffffff"] },
  skull: { label: "Skull King", colors: ["#e2a434", "#eec43d", "#f6dd62", "#ca9140", "#ad713b"] },
  one: { label: "One colour" },
}

/** The game each fall goes best with (the owner's picks): petals in Love Letter's colours, confetti and streamers in Courtisans', fireworks in Hanabi's, coins in Skull King's */
const AUTO: Record<string, string> = { petals: "love", confetti: "courtisans", streamers: "courtisans", fireworks: "hanabi", coins: "skull" }

const SPEEDS = [
  { value: "1", label: "1×" },
  { value: "0.5", label: "½×" },
  { value: "0.25", label: "¼×" },
] as const

type Section = keyof typeof TRANSITIONS

/** The knobs of one section, bound to `TRANSITIONS`: a switch, a slider or a choice for each field */
function Knobs({ section, onChange }: { section: Section; onChange: () => void }) {
  const values = TRANSITIONS[section] as Record<string, unknown>
  const fields = TRANSITION_FIELDS[section] as Record<string, unknown>
  const set = (key: string, value: unknown) => {
    values[key] = value
    onChange()
  }
  return (
    <div className="flex flex-col gap-3">
      {Object.entries(fields).map(([key, field]) => {
        if (typeof field === "string")
          return (
            <label key={key} className="flex items-center justify-between gap-3 text-sm">
              {field}
              <Switch checked={Boolean(values[key])} onCheckedChange={(on: boolean) => set(key, on)} />
            </label>
          )
        const [label, ...rest] = field as [string, ...unknown[]]
        if (rest.length === 1) {
          const options = rest[0] as readonly string[]
          return (
            <div key={key} className="flex flex-col gap-1.5 text-sm">
              {label}
              <ToggleGroup type="single" value={String(values[key])} onValueChange={(value: string) => value && set(key, value)} variant="segmented" className="flex-wrap">
                {options.map((option) => (
                  <ToggleGroupItem key={option} value={option} className="px-2 text-xs">
                    {option}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )
        }
        const [min, max, step] = rest as [number, number, number]
        const value = Number(values[key])
        return (
          <div key={key} className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <span>{label}</span>
              <span className="text-muted-foreground tabular-nums">{Number.isInteger(step) ? value : value.toFixed(2)}</span>
            </div>
            <Slider min={min} max={max} step={step} value={[value]} onValueChange={(next: number[]) => set(key, next[0])} aria-label={label} />
          </div>
        )
      })}
    </div>
  )
}

const MOMENTS: readonly { section: Section; title: string; note: string; buttons: readonly { key: TransitionMoment | "event"; label: string }[] }[] = [
  { section: "opening", title: "Opening", note: "Before the deal: the camera comes in from far, turning and closing in, while the draw pile falls down its tower, the mat unrolls (Hanabi: its board), the names and the tokens come out of the cloth. Everything in place and the camera still, the deal.", buttons: [{ key: "opening", label: "Play the opening" }] },
  {
    section: "roundEnd",
    title: "End of a round",
    note: "The table stays as it ended for a moment, the cards gather one by one into a pack in the middle, it is cut and shuffled by hand, flat, it goes to the draw pile, the table breathes, then the next deal.",
    buttons: [{ key: "roundEnd", label: "End the round" }],
  },
  {
    section: "end",
    title: "End of the game",
    note: "The camera goes to the winner's place and the table darkens around it; something falls on it and stays on the table. Two winners who sit apart: the camera stays, both places are lit.",
    buttons: [
      { key: "endOne", label: "One winner" },
      { key: "endApart", label: "Two winners apart" },
    ],
  },
  { section: "event", title: "A moment of the game", note: "Told in the line of “your turn”, at the top, with the player's seat: a few words, never over a card that is moving.", buttons: [{ key: "event", label: "Flip 7!" }] },
]

export function TransitionsLab() {
  const [lookKey, setLookKey] = useState("flip7")
  const [reduced, setReduced] = useState(false)
  const [slow, setSlow] = useState("1")
  const [phase, setPhase] = useState("")
  const [event, setEvent] = useState(0)
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const control = useRef<TransitionControl | null>(null)
  const onControl = useCallback((given: TransitionControl | null) => {
    control.current = given
  }, [])
  const [paletteKey, setPaletteKey] = useState("auto")
  const [single, setSingle] = useState("#f08ab8")
  const base = LOOKS[lookKey]!
  const picked = paletteKey === "auto" ? AUTO[TRANSITIONS.end.celebration] : paletteKey
  const falling = paletteKey === "one" ? [single] : (PALETTES[picked ?? ""]?.colors ?? base.confetti)
  const look = { ...base, confetti: falling }
  const pickLook = (key: string) => {
    setLookKey(key)
    if (LOOKS[key]!.fireworks) TRANSITIONS.end.celebration = "fireworks"
    else if (TRANSITIONS.end.celebration === "fireworks") TRANSITIONS.end.celebration = "confetti"
    redraw()
  }
  const press = (key: TransitionMoment | "event") => {
    if (key === "event") {
      setEvent((n) => n + 1)
      window.setTimeout(() => setEvent(0), TRANSITIONS.event.duration * 1000)
      return
    }
    control.current?.(key)
  }
  const eventSettings = { ...announcementSettings(ANNOUNCEMENT_PRESETS.turn), shown: true, duration: TRANSITIONS.event.duration }
  return (
    <div className="flex h-svh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <NavbarBrand href="/docs" aria-label="Docs">
          <Logo className="h-6" />
        </NavbarBrand>
        <h1 className="font-heading text-xl">Transitions lab</h1>
        <Link href="/docs/playground/ambience" className="ml-auto text-sm text-muted-foreground transition-colors hover:text-foreground">
          Ambience lab
        </Link>
        <Link href="/docs/playground/motion" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          Motion lab
        </Link>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="relative min-h-0 flex-1 max-lg:min-h-[55svh]">
          <SceneFrame fill label="A card table with four players, to play the opening, the end of a round and the end of a game">
            <TransitionsLabScene key={look.game} look={look} reduced={reduced} slow={Number(slow)} onControl={onControl} onPhase={setPhase} />
          </SceneFrame>
          <AnnouncementPresence show={event > 0} text="Flip 7!" settings={eventSettings} motion="lively" seats={[{ nickname: "Marly", color: look.edge }]} seatTheme={seatTheme(undefined)} />
          {phase && <div className="pointer-events-none absolute right-4 bottom-4 rounded-md bg-background/80 px-3 py-1.5 text-sm text-muted-foreground">{phase}</div>}
        </main>
        <aside aria-label="Controls" className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t p-5 lg:w-[26rem] lg:border-t-0 lg:border-l">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">The game</h2>
            <ToggleGroup type="single" value={lookKey} onValueChange={(value: string) => value && pickLook(value)} variant="segmented">
              {Object.entries(LOOKS).map(([key, one]) => (
                <ToggleGroupItem key={key} value={key} className="px-1 text-xs">
                  {one.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <label className="flex items-center justify-between gap-3 text-sm">
              Less motion
              <Switch checked={reduced} onCheckedChange={setReduced} />
            </label>
            <div className="flex items-center justify-between gap-3 text-sm">
              Speed
              <ToggleGroup type="single" value={slow} onValueChange={(value: string) => value && setSlow(value)} variant="segmented" className="w-40">
                {SPEEDS.map((one) => (
                  <ToggleGroupItem key={one.value} value={one.value}>
                    {one.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <Button variant="ghost" onClick={() => control.current?.("reset")}>
              Reset the table
            </Button>
          </section>
          {MOMENTS.map((moment) => (
            <section key={moment.section} className="flex flex-col gap-3 border-t pt-5">
              <h2 className="text-sm font-medium">{moment.title}</h2>
              <p className="text-sm text-muted-foreground">{moment.note}</p>
              <div className="grid grid-cols-2 gap-2">
                {moment.buttons.map((one) => (
                  <Button key={one.key} variant="outline" onClick={() => press(one.key)}>
                    {one.label}
                  </Button>
                ))}
              </div>
              <Knobs section={moment.section} onChange={redraw} />
              {moment.section === "end" && (
                <div className="flex flex-col gap-1.5 text-sm">
                  Colours of what falls
                  <ToggleGroup type="single" value={paletteKey} onValueChange={(value: string) => value && setPaletteKey(value)} variant="segmented" className="flex-wrap">
                    {Object.entries(PALETTES).map(([key, one]) => (
                      <ToggleGroupItem key={key} value={key} className="px-2 text-xs">
                        {one.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  <div className="flex items-center gap-2">
                    {falling.map((one, i) => (
                      <span key={`${one}-${i}`} className="size-5 rounded-full border" style={{ background: one }} />
                    ))}
                    {paletteKey === "one" && <input type="color" value={single} onChange={(e) => setSingle(e.target.value)} aria-label="The colour" className="ml-auto h-8 w-12 cursor-pointer bg-transparent" />}
                  </div>
                </div>
              )}
            </section>
          ))}
        </aside>
      </div>
    </div>
  )
}

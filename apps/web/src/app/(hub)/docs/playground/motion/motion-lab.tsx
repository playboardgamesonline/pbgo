"use client"

import { ease } from "@pbgo/core/components/game/easing"
import Link from "next/link"
import { useCallback, useRef, useState } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { NavbarBrand } from "@pbgo/ui/platform/navbar"
import { Switch } from "@pbgo/ui/platform/switch"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { SceneFrame } from "../../_specimens/scene/frame"
import { MotionLabScene } from "../../_specimens/scene/lazy"
import type { LabControl, LabMoment, LabStyle } from "../../_specimens/scene/three/motion-lab"
import { type Curve, MOTION_STYLES } from "@pbgo/table/motion"

// The motion lab: the table on the left, the controls on the right. The controls say which motion the table plays (a game's own today, or the motion language of the kit), whether the visitor asks for less motion, how fast the clock of the
// table runs, and press the moments a hand card does not (a deal, the other players' turns). Under them, the curves of the motion language, each drawn and played.

const SPEEDS = [
  { value: "1", label: "1×" },
  { value: "0.5", label: "½×" },
  { value: "0.25", label: "¼×" },
] as const

/** A flight curve drawn in a box of 100 by 40 and a dot that runs along its time, on the same curve, again and again. `null` is today's curve */
function CurveSwatch({ curve, label }: { curve: Curve | null; label: string }) {
  const name = curve ? `cubic-bezier(${curve.join(", ")})` : "gentle"
  const points = Array.from({ length: 41 }, (_, i) => `${(i * 100) / 40},${(36 - ease(name, i / 40) * 32).toFixed(1)}`).join(" ")
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 100 40" className="h-9 w-20 shrink-0 text-foreground" aria-hidden>
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium">{label}</span>
          <code className="truncate text-xs text-muted-foreground">{curve ? name : "almost linear"}</code>
        </div>
        <div className="relative mt-1.5 h-1 rounded-full bg-muted">
          <span className="motion-lab-dot absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-foreground" style={{ animationTimingFunction: curve ? name : "cubic-bezier(0.3, 0.15, 0.7, 0.85)" }} />
        </div>
      </div>
    </div>
  )
}

const STYLES: readonly { id: LabStyle; label: string; note: string }[] = [
  { id: "today", label: "Before", note: "Trio as it played before Supple: a card jumps a fifth of its height in a twentieth of a second, flights spin and swell." },
  { id: "soft", label: "Soft", note: "Everything glides, nothing bounces. Flights take their time and land flat. The quietest." },
  { id: "precise", label: "Precise", note: "Short and exact, like a well-made mechanism: a card goes where it is sent and stops, no overshoot." },
  { id: "supple", label: "Supple", note: "A soft spring, a hair past its place and back, as a card held between two fingers. Flights land with a small give." },
  { id: "cinematic", label: "Cinematic", note: "Slow and wide, made to be watched: high arcs, long ease in and out, a deal seen card by card." },
]

const ms = (seconds: number) => `${Math.round(seconds * 1000)} ms`
const pct = (share: number) => `${Math.round(share * 100)} %`

/** The numbers of a style, as the table reads them */
function tokensOf(style: LabStyle): [string, string][] {
  if (style === "today")
    return [
      ["Hover rise", "20 % of the card, 90 % up in 50 ms"],
      ["Picked rise", "42 % of the card"],
      ["Flight", "0.9 to 1.4 s, almost even speed, spins 26°, swells 14 %"],
      ["Places that light up", "all at once"],
      ["Less motion", "cards still fly"],
    ]
  const s = MOTION_STYLES[style]
  return [
    ["Hover rise", `${pct(s.hover)} of the card`],
    ["Picked rise", `${pct(s.select)} of the card`],
    ["Rise spring", `period ${ms(s.rise.settle)}, ${s.rise.bounce > 0.1 ? "a hair past" : "no overshoot"}`],
    ["Back down", `period ${ms(s.fall.settle)}, no bounce`],
    ["Light on / off", `${ms(s.light.on)} / ${ms(s.light.off)}`],
    ["Flight", `${s.travel.least} to ${s.travel.most} s${s.travel.turn > 0 ? ", a slight turn" : ", no spin"}`],
    ["Landing", s.land > 0 ? `a give of ${pct(s.land)}` : "flat"],
    ["Places that light up", `${ms(s.stagger.step)} apart, ${ms(s.stagger.most)} at most`],
    ["Deal", `a card every ${ms(s.stagger.deal)}`],
    ["Less motion", "nothing travels: the light says it"],
  ]
}

const MOMENTS: readonly { key: LabMoment; label: string }[] = [
  { key: "deal", label: "Deal to everyone" },
  { key: "play", label: "Others play" },
  { key: "gather", label: "Gather the trick" },
  { key: "reveal", label: "Reveal" },
  { key: "draw", label: "Draw" },
  { key: "refuse", label: "Refused move" },
]

export function MotionLab() {
  const [style, setStyle] = useState<LabStyle>("supple")
  const [reduced, setReduced] = useState(false)
  const [slow, setSlow] = useState("1")
  const control = useRef<LabControl | null>(null)
  const onControl = useCallback((given: LabControl | null) => {
    control.current = given
  }, [])
  const press = (moment: LabMoment) => control.current?.(moment)
  const picked = STYLES.find((one) => one.id === style)!
  return (
    <div className="flex h-svh flex-col">
      <style>{`@keyframes motion-lab-run { 0%, 15% { left: 0 } 65%, 100% { left: calc(100% - 0.625rem) } } .motion-lab-dot { animation: motion-lab-run 1.8s infinite alternate }`}</style>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <NavbarBrand href="/docs" aria-label="Docs">
          <Logo className="h-6" />
        </NavbarBrand>
        <h1 className="font-heading text-xl">Motion lab</h1>
        <Link href="/docs/playground" className="ml-auto text-sm text-muted-foreground transition-colors hover:text-foreground">
          Playground
        </Link>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="relative min-h-0 flex-1 max-lg:min-h-[55svh]">
          <SceneFrame fill label="A card table with three other players, their hands and their spaces, a middle, a deck, and the viewer's hand held at the bottom left of the screen, to try how a card is hovered, picked, played, dealt, gathered and read">
            <MotionLabScene style={style} reduced={reduced} slow={Number(slow)} onControl={onControl} />
          </SceneFrame>
        </main>
        <aside aria-label="Controls" className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t p-5 lg:w-[26rem] lg:border-t-0 lg:border-l">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">Style</h2>
            <ToggleGroup type="single" value={style} onValueChange={(value: string) => value && setStyle(value as LabStyle)} variant="segmented">
              {STYLES.map((one) => (
                <ToggleGroupItem key={one.id} value={one.id} aria-label={`Style ${one.label}`} className="px-1 text-xs">
                  {one.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-sm text-muted-foreground">{picked.note}</p>
            <label className="flex items-center justify-between gap-3 text-sm">
              Less motion
              <Switch checked={reduced} onCheckedChange={setReduced} />
            </label>
            <div className="flex items-center justify-between gap-3 text-sm">
              Speed
              <ToggleGroup type="single" value={slow} onValueChange={(value: string) => value && setSlow(value)} variant="segmented" className="w-40">
                {SPEEDS.map((one) => (
                  <ToggleGroupItem key={one.value} value={one.value} aria-label={`Speed ${one.label}`}>
                    {one.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">Your hand</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Move the pointer along the hand.</li>
              <li>Press a card to pick it: the places it can go light up, one after the other.</li>
              <li>Over a place, the slot where it will land lights up. Press to play it there.</li>
              <li>Press the felt to put the card back.</li>
              <li>Press a card lying face up to read it; press anywhere to lay it back.</li>
              <li>Press the deck to draw. Press the empty felt while nothing is picked: what can be pressed flares once.</li>
            </ul>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">Moments of the table</h2>
            <div className="grid grid-cols-2 gap-2">
              {MOMENTS.map((one) => (
                <Button key={one.key} variant="outline" onClick={() => press(one.key)}>
                  {one.label}
                </Button>
              ))}
            </div>
            <Button variant="ghost" onClick={() => press("reset")}>
              Reset the table
            </Button>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{picked.label}, in numbers</h2>
            <dl className="divide-y text-sm">
              {tokensOf(style).map(([what, value]) => (
                <div key={what} className="flex justify-between gap-4 py-1.5">
                  <dt className="text-muted-foreground">{what}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">Flight curves</h2>
            {STYLES.map((one) => (
              <CurveSwatch key={one.id} curve={one.id === "today" ? null : MOTION_STYLES[one.id].travel.curve} label={one.label} />
            ))}
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">Light</h2>
            <p className="text-sm text-muted-foreground">One colour for each meaning, the same in every style. The game’s accent says you can act here: a card you can play, a place you can play on, brighter under the pointer. The game’s text colour says this one is held: the card you picked, the slot it will land in. Nothing breathes or blinks.</p>
          </section>
        </aside>
      </div>
    </div>
  )
}

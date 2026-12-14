"use client"

import { CURVES, ease } from "@pbgo/core/components/game/easing"
import Link from "next/link"
import { useState } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { NavbarBrand } from "@pbgo/ui/platform/navbar"
import { Switch } from "@pbgo/ui/platform/switch"
import { Tabs, TabsList, TabsTrigger } from "@pbgo/ui/platform/tabs"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { SceneFrame } from "../../_specimens/scene/frame"
import { MotionLabScene } from "../../_specimens/scene/lazy"
import type { LabStyle } from "../../_specimens/scene/three/motion-lab"

// The motion lab: the table on the left, the controls on the right. The controls say which motion the table plays (a game's own today, or the motion language of the kit), whether the visitor asks for less motion, how fast the clock of the
// table runs, and press the moments a hand card does not (a deal, the other players' turns). Under them, the curves of the motion language, each drawn and played.

const SPEEDS = [
  { value: "1", label: "1×" },
  { value: "0.5", label: "½×" },
  { value: "0.25", label: "¼×" },
] as const

/** A curve drawn in a box of 100 by 40 and a dot that runs along its time, on the same curve, again and again */
function CurveSwatch({ name, label, note }: { name: string; label: string; note: string }) {
  const points = Array.from({ length: 41 }, (_, i) => `${(i * 100) / 40},${(36 - ease(name, i / 40) * 32).toFixed(1)}`).join(" ")
  const css = name in CURVES ? `cubic-bezier(${CURVES[name as keyof typeof CURVES].join(", ")})` : "linear"
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 100 40" className="h-10 w-24 shrink-0 text-foreground" aria-hidden>
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium">{label}</span>
          <code className="truncate text-xs text-muted-foreground">{css}</code>
        </div>
        <p className="text-xs text-muted-foreground">{note}</p>
        <div className="relative mt-1.5 h-1 rounded-full bg-muted">
          <span className="motion-lab-dot absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-foreground" style={{ animationTimingFunction: css }} />
        </div>
      </div>
    </div>
  )
}

const TOKENS: readonly [string, string][] = [
  ["Answer to a press", "80 ms"],
  ["A light comes on / goes", "80 ms / 120 ms"],
  ["Hover: rise, on a spring", "5 % of the card, settled in 0.3 s, 4 % past"],
  ["Hover: back down", "no bounce, 0.25 s"],
  ["Picked", "12 % of the card, the same spring"],
  ["Pressed", "scale 0.97"],
  ["A card crosses the table", "0.62 to 0.9 s, travel curve, no spin"],
  ["Places that come on", "40 ms apart, 0.24 s at most"],
  ["Less motion", "nothing travels: light only"],
]

export function MotionLab() {
  const [style, setStyle] = useState<LabStyle>("proposed")
  const [reduced, setReduced] = useState(false)
  const [slow, setSlow] = useState("1")
  const [deals, setDeals] = useState(0)
  const [plays, setPlays] = useState(0)
  const [resets, setResets] = useState(0)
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
          <SceneFrame fill label="A card table with three other players' spaces, a middle, a deck, and the viewer's hand held at the bottom left of the screen, to try how a card is hovered, picked, played, dealt and read">
            <MotionLabScene style={style} reduced={reduced} slow={Number(slow)} deals={deals} plays={plays} resets={resets} />
          </SceneFrame>
        </main>
        <aside aria-label="Controls" className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t p-5 lg:w-[26rem] lg:border-t-0 lg:border-l">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">Motion</h2>
            <Tabs value={style} onValueChange={(value) => setStyle(value as LabStyle)}>
              <TabsList className="w-full">
                <TabsTrigger value="current" className="flex-1">
                  Trio today
                </TabsTrigger>
                <TabsTrigger value="proposed" className="flex-1">
                  Motion language
                </TabsTrigger>
              </TabsList>
            </Tabs>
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
            <h2 className="text-sm font-medium text-muted-foreground">Play</h2>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" onClick={() => setDeals((n) => n + 1)}>
                Deal
              </Button>
              <Button variant="outline" onClick={() => setPlays((n) => n + 1)}>
                Others play
              </Button>
              <Button variant="ghost" onClick={() => setResets((n) => n + 1)}>
                Reset
              </Button>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Move the pointer along the hand.</li>
              <li>Press a card to pick it: the places it can go light up.</li>
              <li>Press a place to play it there.</li>
              <li>Press a card on the table to read it, press again to put it back.</li>
            </ul>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">Curves</h2>
            <CurveSwatch name="standard" label="Standard" note="A state that changes, on the table and in the page" />
            <CurveSwatch name="enter" label="Enter" note="Something that comes in: fast, then a long settle" />
            <CurveSwatch name="exit" label="Exit" note="Something that goes: gathers speed and is gone" />
            <CurveSwatch name="travel" label="Travel" note="A card thrown across the table" />
            <CurveSwatch name="gentle" label="Gentle (today)" note="Today's flights: almost even speed" />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">Tokens</h2>
            <dl className="divide-y text-sm">
              {TOKENS.map(([what, value]) => (
                <div key={what} className="flex justify-between gap-4 py-1.5">
                  <dt className="text-muted-foreground">{what}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  )
}

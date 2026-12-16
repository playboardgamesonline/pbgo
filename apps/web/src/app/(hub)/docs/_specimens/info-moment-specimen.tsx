"use client"

import { AnimatePresence } from "motion/react"
import { useEffect, useState } from "react"
import { InfoMomentView, type InfoMoment } from "@pbgo/core/components/game/info-moment"
import { INFO_MOMENT, placeTop } from "@pbgo/core/lib/info-moment"
import { Button } from "@pbgo/ui/platform/button"
import { GameScope, TABLE_BACKDROP, type GameLook } from "./game-scope"

/** A made-up moment of each kind: a sentence in the middle, a count and a figure, a count and a colour, a sentence alone */
const MOMENTS: InfoMoment[] = [
  { key: "guess", by: "ana", text: "{player} asks you: King?", place: "middle" },
  { key: "clue-value", by: "ana", text: "{player} told you", count: 2, figure: 3 },
  { key: "clue-colour", by: "ana", text: "{player} told you", count: 1, mark: { src: null, color: "#d2415e" } },
  { key: "cut", by: "ana", text: "{player} cuts one of your wires" },
]

/**
 * The moments of information as a player sees them on their screen, in the look of a game, with a made-up player: each comes in, stays to be read and goes, one after the other (`INFO_MOMENT`), over a stand-in of the table. Replay plays them again from
 * the first.
 */
export function InfoMomentSpecimen({ looks }: { looks: GameLook[] }) {
  // each replay starts a run, and the moment shown is the one its time has come to
  const [run, setRun] = useState(0)
  const [step, setStep] = useState({ run: 0, index: 0 })
  useEffect(() => {
    const timer = window.setInterval(() => setStep((s) => (s.run === run ? { run, index: s.index + 1 } : { run, index: 1 })), (INFO_MOMENT.enter + INFO_MOMENT.hold + INFO_MOMENT.leave) * 1000)
    return () => window.clearInterval(timer)
  }, [run])
  const moment = MOMENTS[step.run === run ? step.index : 0] ?? null
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
          Replay
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {looks.map((look) => {
          const colour = look.playerColors[0] ?? "#888"
          const avatar = (
            <span className="shrink-0 rounded-full p-0.5 ring-2" style={{ "--tw-ring-color": colour } as React.CSSProperties}>
              <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-full text-sm font-bold text-black/70" style={{ background: colour }}>
                A
              </span>
            </span>
          )
          const name = (
            <span className="font-semibold brightness-150" style={{ color: colour }}>
              Ana
            </span>
          )
          return (
            <div key={look.slug} className="flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">{look.name}</p>
              <GameScope look={look}>
                <div className="relative h-80 overflow-hidden rounded-lg ring-1 ring-foreground/10" style={{ background: TABLE_BACKDROP }}>
                  <div className="absolute inset-x-0 flex justify-center px-4" style={{ top: `${placeTop(moment?.place) * 100}%`, transform: "translateY(-50%)" }}>
                    <AnimatePresence mode="wait">{moment && <InfoMomentView key={`${run}-${moment.key}`} moment={moment} avatar={avatar} name={name} motion="calm" />}</AnimatePresence>
                  </div>
                </div>
              </GameScope>
            </div>
          )
        })}
      </div>
    </div>
  )
}

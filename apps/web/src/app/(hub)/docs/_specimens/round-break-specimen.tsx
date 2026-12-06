"use client"

import { useEffect, useState } from "react"
import { BreakRing, ROUND_BREAK_SECONDS, RoundPoints } from "@pbgo/core/components/game/round-break"
import { SeatLabel } from "@pbgo/core/components/game/seat-label"
import { TickerView } from "@pbgo/core/components/game/ticker"
import { TurnInfo } from "@pbgo/core/components/game/turn-info"
import { seatTheme } from "@pbgo/core/lib/ui-theme"
import { Tabs, TabsList, TabsTrigger } from "@pbgo/ui/platform/tabs"
import { GameScope, TABLE_BACKDROP, type GameLook } from "./game-scope"

/** The specimens are set in the platform's Geist, whatever the game: the fonts of a game are loaded on its own pages, not on the docs'. */
const GEIST = '"Geist Variable", "Geist", ui-sans-serif, system-ui, sans-serif'

const PLAYERS = [
  { name: "Ana", points: 18, total: 87 },
  { name: "Ben", points: 0, total: 64 },
  { name: "Chloé", points: 31, total: 112 },
  { name: "Dan", points: 7, total: 45 },
] as const

type Moment = "turn" | "break" | "deal"
const MOMENTS: { value: Moment; label: string }[] = [
  { value: "turn", label: "A turn ends" },
  { value: "break", label: "The break" },
  { value: "deal", label: "The next round" },
]

/**
 * The end of a turn and of a round, as the banner and the players' rows show them, with made-up players: a turn that passes to the next player, the break between two rounds (the ring counts it down and loops here, the points of the round are beside the
 * names), and the first turn of the next round.
 */
export function RoundBreakSpecimen({ looks }: { looks: GameLook[] }) {
  const [moment, setMoment] = useState<Moment>("break")
  const [left, setLeft] = useState<number>(ROUND_BREAK_SECONDS)
  useEffect(() => {
    if (moment !== "break") return
    const started = performance.now()
    const timer = window.setInterval(() => setLeft(ROUND_BREAK_SECONDS - (((performance.now() - started) / 1000) % (ROUND_BREAK_SECONDS + 1))), 100)
    return () => window.clearInterval(timer)
  }, [moment])
  return (
    <div className="flex flex-col gap-4">
      <Tabs value={moment} onValueChange={(value) => setMoment(value as Moment)}>
        <TabsList>
          {MOMENTS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {looks.map((look) => {
          const colours = look.playerColors
          const name = (index: number) => (
            <span className="font-semibold brightness-150" style={{ color: colours[index] }}>
              {PLAYERS[index]!.name}
            </span>
          )
          const face = (index: number) => (
            <span className="shrink-0 rounded-full p-0.5 ring-2" style={{ "--tw-ring-color": colours[index] } as React.CSSProperties}>
              <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-full text-sm font-bold text-black/70" style={{ background: colours[index] }}>
                {PLAYERS[index]!.name[0]}
              </span>
            </span>
          )
          const round = moment === "deal" ? 4 : 3
          return (
            <div key={look.slug} className="flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">{look.name}</p>
              <GameScope look={{ ...look, fonts: { body: GEIST, title: GEIST, accent: null } }}>
                <div className="flex min-h-80 flex-col justify-between gap-10 rounded-lg p-8 text-foreground ring-1 ring-foreground/10" style={{ background: TABLE_BACKDROP }}>
                  <TickerView
                    headKey={moment}
                    motionMode="calm"
                    historyLabel="History"
                    avatar={moment === "break" ? <BreakRing seconds={ROUND_BREAK_SECONDS} left={Math.max(0, left)} /> : face(moment === "turn" ? 1 : 2)}
                    line={moment === "break" ? <>Round {round} is over</> : <>{name(moment === "turn" ? 1 : 2)}&apos;s turn</>}
                    info={
                      <>
                        <TurnInfo icon="round" text={moment === "break" ? "Next: round {number}" : "Round {number}"} values={{ number: moment === "break" ? round + 1 : round }} />
                        <TurnInfo icon="goal" text="First to {points}" values={{ points: 200 }} />
                      </>
                    }
                    turns={[]}
                  />
                  <ul className="flex flex-wrap gap-x-8 gap-y-3">
                    {PLAYERS.map((player, index) => (
                      <li key={player.name}>
                        <SeatLabel nickname={player.name} color={colours[index] ?? "#888"} theme={{ ...seatTheme(look.ui?.seat), shape: "disc" }} size="sm">
                          {moment === "break" ? <RoundPoints points={player.points} total={player.total} /> : <span className="text-sm tabular-nums opacity-60">{moment === "deal" ? player.total : player.total - player.points}</span>}
                        </SeatLabel>
                      </li>
                    ))}
                  </ul>
                </div>
              </GameScope>
            </div>
          )
        })}
      </div>
    </div>
  )
}

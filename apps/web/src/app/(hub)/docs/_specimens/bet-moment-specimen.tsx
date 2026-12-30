"use client"

import { AnimatePresence } from "motion/react"
import { useState } from "react"
import { BetMomentView, betValues } from "@pbgo/core/components/game/bet-moment"
import { Button } from "@pbgo/ui/platform/button"
import { GameScope, TABLE_BACKDROP, type GameLook } from "./game-scope"

/** A made-up turn of a trick game: four tricks, and the last bettor may not make the total four, so 1 is off */
const TRICKS = 4
const ALLOWED = [0, 2, 3, 4]

/**
 * The bet moment as a player sees it on their turn to bet, in the look of a game, over a stand-in of the table: the sentence and the row slide down from the top, a press bets (here: the number is shown below, and they go), and Again brings it back.
 */
export function BetMomentSpecimen({ looks }: { looks: GameLook[] }) {
  const [bet, setBet] = useState<number | "pass" | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="secondary" size="sm" onClick={() => setBet(null)}>
          Again
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {looks.map((look) => (
          <div key={look.slug} className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">{look.name}</p>
            <GameScope look={look}>
              <div className="relative h-64 overflow-hidden rounded-lg ring-1 ring-foreground/10" style={{ background: TABLE_BACKDROP }}>
                <div className="absolute inset-x-0 top-0 flex justify-center px-4 pt-5">
                  <AnimatePresence>{bet === null && <BetMomentView key="bet" values={betValues(0, TRICKS)} allowed={ALLOWED} prompt="Bet the tricks you will win" label="Bet" pass={{ label: "Pass", onPress: () => setBet("pass") }} onPick={setBet} motion="calm" />}</AnimatePresence>
                </div>
                {bet !== null && <p className="absolute inset-x-0 bottom-6 text-center font-display text-lg text-foreground table-ink">{bet === "pass" ? "Pass" : `Bet ${bet}`}</p>}
              </div>
            </GameScope>
          </div>
        ))}
      </div>
    </div>
  )
}

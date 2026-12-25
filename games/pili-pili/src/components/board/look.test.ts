import { OPENING_DEAL_SECONDS, ROUND_DEAL_SECONDS } from "@pbgo/engine-kit"
import { gatherPlan, onTable, openingTimes, TRANSITIONS } from "@pbgo/table"
import { MAX_PLAYERS } from "@pili-pili/engine"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS } from "./pacing"

/** The most a request takes to bring the deal to a board, and the move of the clock back to the server, in seconds */
const REQUESTS = 0.5

// Three seconds and Blind show the hand for a few seconds, counted by the server. The board plays the end of the round before and the deal first: the server waits for them, or the look is over before the player sees a card
describe("the look of Three seconds and Blind starts once the hands are dealt on the board", () => {
  it("at the start of a game: the opening of the table, then the deal", () => {
    const { deal } = openingTimes({ names: MAX_PLAYERS, pile: 0 })
    expect(OPENING_DEAL_SECONDS).toBeGreaterThanOrEqual(deal + PACE_SETTINGS.round + REQUESTS)
  })

  it("at the start of a next round: the cards of the round before put away, then the deal", () => {
    // the last trick of a full table and its Mission card
    const lying = Array.from({ length: MAX_PLAYERS + 1 }, (_, i) => onTable(i * 0.5, 0))
    const { length } = gatherPlan(lying, { size: { width: 1, height: 1.4 }, at: { x: 0, z: 0 }, wait: TRANSITIONS.roundEnd.look })
    expect(ROUND_DEAL_SECONDS).toBeGreaterThanOrEqual(length + TRANSITIONS.roundEnd.pause + PACE_SETTINGS.round)
  })
})

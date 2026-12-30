import type { GameLength, OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words (`option.handSize.label`, `option.handSize.help`…) are written in the game's Sanity, in every language of the game
export const DEMO_OPTIONS: OptionDefinitions = {
  handSize: { type: "number", defaultValue: 5, min: 3, max: 8 },
  inverse: { type: "boolean", defaultValue: false },
  bids: { type: "boolean", defaultValue: true },
  // How long each turn lasts, in seconds, for the table that wants a clock: a turn that runs out is played for the player (the clock, a system action). 0, the default, is no limit
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

/** The rounds of the whole game, the rulebook's */
export const ROUNDS = 5

/** What ends the game, by the speed of the table: every game whose length can move has one, and the slow table plays the rulebook's */
export const goalFor = (length: GameLength): number => ({ short: 2, usual: 3, full: ROUNDS })[length]

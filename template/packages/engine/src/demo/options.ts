import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words (`option.rounds.label`, `option.handSize.help`…) are written in the game's Sanity, in every language of the game
export const DEMO_OPTIONS: OptionDefinitions = {
  rounds: { type: "number", defaultValue: 3, min: 1, max: 5 },
  handSize: { type: "number", defaultValue: 5, min: 3, max: 8 },
  inverse: { type: "boolean", defaultValue: false },
  bids: { type: "boolean", defaultValue: true },
  // How long each turn lasts, in seconds, for the table that wants a clock: a turn that runs out is played for the player (the clock, a system action). 0, the default, is no limit
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

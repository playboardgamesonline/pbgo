import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words are written in the game's Sanity
export const RAMI_OPTIONS: OptionDefinitions = {
  // The total that ends the game: the lowest total wins once a player reaches it
  target: { type: "number", defaultValue: 200, min: 100, max: 500, step: 50 },
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

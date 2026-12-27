import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words are written in the game's Sanity
export const BELOTE_OPTIONS: OptionDefinitions = {
  // The total that ends the game: 1000 is the classic game, 500 a short one
  target: { type: "number", defaultValue: 1000, min: 500, max: 2000, step: 500 },
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words are written in the game's Sanity
export const HEARTS_OPTIONS: OptionDefinitions = {
  // The total that ends the game: 100 is the classic game, 50 a short one
  target: { type: "number", defaultValue: 100, min: 50, max: 150, step: 25 },
  // Shooting the moon: the player who takes every heart and the queen of spades gives 26 points to each of the others
  moon: { type: "boolean", defaultValue: true },
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

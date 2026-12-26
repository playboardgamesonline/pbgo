import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words are written in the game's Sanity
export const TAROT_OPTIONS: OptionDefinitions = {
  // How many rounds are scored before the game ends
  rounds: { type: "number", defaultValue: 8, min: 3, max: 20, step: 1 },
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

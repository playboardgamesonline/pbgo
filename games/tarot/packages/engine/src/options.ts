import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words are written in the game's Sanity
export const TAROT_OPTIONS: OptionDefinitions = {
  // How many rounds are scored before the game ends
  rounds: { type: "number", defaultValue: 8, min: 3, max: 20, step: 1 },
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
  // The poignée: showing 10, 13 or 15 trumps (at 4 players) before one's first card, for 20, 30 or 40 points
  handful: { type: "boolean", defaultValue: true },
  // The chelem: the taker may announce taking every trick, for 400 points (200 lost when missed)
  slam: { type: "boolean", defaultValue: true },
}

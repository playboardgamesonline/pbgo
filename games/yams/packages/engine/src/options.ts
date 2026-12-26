import type { OptionDefinitions } from "@pbgo/engine-kit"

// The options name no text: their words are written in the game's Sanity
export const YAMS_OPTIONS: OptionDefinitions = {
  extraYams: { type: "boolean", defaultValue: true },
  turnSeconds: { type: "number", defaultValue: 0, min: 0, max: 120 },
}

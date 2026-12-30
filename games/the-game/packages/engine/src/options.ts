import type { OptionDefinitions } from "@pbgo/engine-kit"

/** The two ways of the rulebook to make the game harder, once the table beats it. The options name no text: their words are the game's */
export const OPTIONS: OptionDefinitions = {
  // Three cards a turn at least instead of two
  expert: { type: "boolean", defaultValue: false },
  // One card fewer in every hand
  smallHands: { type: "boolean", defaultValue: false },
}

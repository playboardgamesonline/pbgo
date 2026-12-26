/**
 * The words of the demo's board, in one place, in English. The demo has no Sanity project, so they are written here; a GAME NEVER does that: its words are the `texts` of its Sanity project, read by key in the
 * visitor's language with English as the fallback (`games/odin/src/lib/catalog.ts` and `words.ts` are the model), and `check:game` warns while a board still holds this file.
 */
export const WORDS = {
  start: "Let's go!",
  rounds: "{count} rounds",
  roundNumber: "Round {number} of {count}",
  lowestWins: "Lowest card wins",
  bidPrompt: "How many tricks will you win?",
  bidChange: "You can still change your bid",
  playPrompt: "Play a card",
  playHere: "Play the card here",
  playNamed: "Pick the {color} {value}",
  bidNamed: "Bid {count}",
  hasBid: "Has bid",
  bidStatus: "Bid {bid} · won {won}",
  plays: "Plays the {color} {value}",
  winsTrick: "Wins the trick",
  momentBeaten: "{player} beats your card",
}

/** A text with its `{name}` holes filled */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in values ? String(values[name]) : hole))

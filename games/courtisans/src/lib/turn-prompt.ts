import type { PlayZone } from "@courtisans/engine"
import type { Vocabulary } from "./catalog"

/** The kinds of zone a turn fills, in the order the sentence of the turn names them */
const ZONE_ORDER: readonly PlayZone[] = ["domain", "table", "opponentDomain"]

/**
 * What is left to do in the viewer's turn, drawn under "It's your turn" (the owner's exception for Courtisans: replays showed players missing that a turn is three cards, one in each kind of zone): the zones still open and nothing else, on one line, for
 * players who know the game: "Your domain · the Queen's table · an opponent's domain". Nothing while an assassin waits for its victim (the cards that can be eliminated light up) or outside the viewer's turn.
 */
export function turnPrompt(words: Vocabulary, zones: readonly PlayZone[]): string | null {
  const names = ZONE_ORDER.filter((zone) => zones.includes(zone)).map((zone) => (zone === "domain" ? words.promptDomain : zone === "table" ? words.promptTable : words.promptOpponent))
  if (names.length === 0) return null
  const line = names.join(" · ")
  return line.charAt(0).toLocaleUpperCase() + line.slice(1)
}

import { type CardNumber, SEVEN, TRIOS_TO_WIN, areConnected } from "./catalogue"
import type { Mode } from "./options"
import type { Goal } from "./types"

/**
 * The goal the trios of a player reach, or `null` (leaflet pp. 1, 5): a pure function of the numbers of the trios they won and of the mode, never of a state.
 * - The 7 trio wins in either mode, whatever the others hold: it is told first.
 * - Simple: any three trios.
 * - Spicy: two connected trios among those won; trios that are not connected win nothing, however many.
 */
export function goalOf(numbers: readonly CardNumber[], mode: Mode): Goal | null {
  if (numbers.includes(SEVEN)) return "sevens"
  if (mode === "simple") return numbers.length >= TRIOS_TO_WIN ? "trios" : null
  return numbers.some((a, i) => numbers.slice(i + 1).some((b) => areConnected(a, b))) ? "connected" : null
}

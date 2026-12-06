import { CARDS, type CardKey, type CardType } from "@flip-7-vengeance/engine"

const typeOf = (key: string): CardType | undefined => (Object.hasOwn(CARDS, key) ? CARDS[key as CardKey] : undefined)

/**
 * The name of a card as a player reads it. A Number card and a Modifier card are named by the figure printed on them, which the engine's catalogue holds (a 7, a −4, the ÷2, the signs the Studio lists them under: no word, so nothing to
 * translate); a Special Number card and an Action card are named by words, which are Sanity's (`names` of the catalog, in the language asked). A key the catalogue does not know is written as it is.
 */
export function cardName(key: string, names: Record<string, string>): string {
  const type = typeOf(key)
  if (!type) return key
  if (type.kind === "number") return String(type.value)
  if (type.kind === "modifier") return type.divide > 1 ? `÷${type.divide}` : `−${type.minus}`
  return names[key] ?? key
}

/** The names of several cards, one after the other: what the Unlucky 7 sent to the discard pile, the cards set aside of a Flip Four that busted */
export const cardNames = (keys: readonly string[], names: Record<string, string>): string => keys.map((key) => cardName(key, names)).join(", ")

/** Whether a card lies in the row of the Modifier cards of a line, above the Number cards (p. 5): the engine keeps a line in the order its cards came, the board lays the two kinds apart */
export const isModifier = (key: string): boolean => typeOf(key)?.kind === "modifier"

/** Whether a card is The Zero: while it is in a line its player must hit (p. 8) */
export const isZero = (key: string): boolean => {
  const type = typeOf(key)
  return type?.kind === "special" && type.effect === "zero"
}

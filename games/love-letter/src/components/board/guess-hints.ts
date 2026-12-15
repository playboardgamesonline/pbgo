import { type CharacterKey, DECK, GUESSES, guessHintsOn, type PlayerView } from "@love-letter/engine"

/**
 * The values a Guard can name, as the table shows them: with the aid `guess-hints` on, the values whose every copy lies face up on the table already (played or discarded by any player, or set aside face up at two players) cannot be in a hand and are left out; with the aid off, every
 * value but the Guard's own. The Guard cannot be named either way: that is the rule. `mine` is the player's own choice: the table may have the aid on and a player switch it off for themselves (`useAid`).
 */
export function nameable(view: PlayerView, mine = true): ReadonlySet<CharacterKey> {
  if (!mine || !guessHintsOn(view.options)) return new Set(GUESSES)
  const seen = new Map<CharacterKey, number>()
  const count = (type: CharacterKey) => seen.set(type, (seen.get(type) ?? 0) + 1)
  for (const player of view.players) for (const face of player.area) count(face.type)
  for (const face of view.faceUp) count(face.type)
  const copies = new Map(DECK.map(({ type, copies }) => [type, copies]))
  return new Set(GUESSES.filter((type) => (seen.get(type) ?? 0) < (copies.get(type) ?? 0)))
}


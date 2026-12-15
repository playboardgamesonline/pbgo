import { type CharacterKey, DECK, type PlayerView } from "@love-letter/engine"
import { type AidInfo, countCards } from "@pbgo/core/lib/aid-info"

/**
 * What the aids tell a player of Love Letter (docs/engine/02-components/37-aids.md), all of it what the rules let them see: every card played or discarded this round, which lies face up in front of its player (`discard-view`), and how
 * many of each character they have not seen yet (`cards-left`): the deck less those cards, the ones set aside face up and their own hand.
 */
export function aidInfoOf(view: PlayerView, names: Record<CharacterKey, string>): AidInfo {
  const played = view.players.flatMap((player) => player.area)
  const seen = new Map<CharacterKey, number>()
  for (const face of [...played, ...view.faceUp, ...(view.me?.hand ?? [])]) seen.set(face.type, (seen.get(face.type) ?? 0) + 1)
  const left = DECK.flatMap(({ type, copies }) => {
    const count = copies - (seen.get(type) ?? 0)
    return count > 0 ? [{ label: names[type], count, of: copies }] : []
  })
  return { discard: countCards(played.map((face) => ({ label: names[face.type] }))), left }
}

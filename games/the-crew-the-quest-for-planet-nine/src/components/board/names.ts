import { type Color, type Face, isRocket, suitOf, type TaskKey, valueOf } from "@the-crew-the-quest-for-planet-nine/engine"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import type { Names } from "./turn"

// The names the board speaks, plain data with no three.js: the ticker and the history (`game.tsx`) and what a screen reader says of the table (`scene.tsx`) read them.

/** The name of a card, spoken: a color card by its color and value, a rocket by its value */
export function cardName(face: Pick<Face, "type">, words: ClientCatalog["words"], colors: ClientCatalog["colors"]): string {
  const value = valueOf(face.type)
  return isRocket(face.type) ? fill(words.rocketName, { number: value }) : fill(words.cardName, { color: colors[suitOf(face.type) as Color].name, number: value })
}

/** The name of a task card, spoken: the card it names */
export const taskName = (card: TaskKey, words: ClientCatalog["words"], colors: ClientCatalog["colors"]) => fill(words.taskName, { card: cardName({ type: card }, words, colors) })

/** The names of a table: a member by their player's nickname, JARVIS by its name; a card, a task card and a color by the words of the catalog */
export function namesOf(view: { members: readonly { playerId: string | null }[] }, catalog: Pick<ClientCatalog, "words" | "colors">, nickname: (playerId: string) => string): Names {
  const { words, colors } = catalog
  return {
    member: (member) => {
      const playerId = view.members[member]?.playerId
      return playerId ? nickname(playerId) : words.jarvis
    },
    player: nickname,
    card: (face) => cardName(face, words, colors),
    task: (card) => taskName(card, words, colors),
    color: (color) => colors[color].name,
  }
}

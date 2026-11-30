import type { TimeBombEvent, WireKey } from "@time-bomb/engine"
import type { ClientCatalog } from "./catalog"
import { fill } from "./words"

/** What the history needs of the table: the words, the names of the teams and of the wire cards of the catalog, and a player's nickname. */
export type HistoryContext = Pick<ClientCatalog, "words" | "teams" | "wireNames"> & { nickname: (playerId: string) => string }

/** The name of a kind of wire card */
const wireName = (names: Record<WireKey, string>, kind: WireKey) => names[kind]

/**
 * What an event says, without who did it: the ticker of the HUD heads each turn with the player's name, so a sentence reads after it ("cuts a wire of Ben: Safe wire"). The words are Sanity's (`words` of the catalog), never the code's. A private entry
 * reaches each player as the log gives it to them, in full for the one it is for and masked for the others (the role or the counts missing). A player looking at their role card or at their wires says nothing the table does not know, so the others'
 * are left out of the history (`null`), and the viewer's own is told without what they saw, which the screen keeps in view anyway (the role card held at the bottom left, the counts under the round in the ticker): a line of the history stays short, and
 * the box of the log that the platform lays over the table stays narrow. Every kind of event has its sentence or its `null`: the switch is exhaustive, so a new kind of event does not compile until it has one.
 */
export function sentenceOf(event: TimeBombEvent, { words, wireNames, nickname }: HistoryContext): string | null {
  switch (event.kind) {
    case "role":
      return event.role ? words.eventRole : null
    case "look":
      return event.dealt ? words.eventLook : null
    case "round":
      return fill(words.eventRound, { number: event.number, wires: event.wires })
    case "cut":
      return fill(words.eventCut, { target: nickname(event.from), wire: wireName(wireNames, event.wire.type) })
    // the end of the game is told by its announcement and its end screen
    case "reveal":
    case "over":
      return null
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core, which groups the history into turns by author. A cut is the doing of the player who cut; a player looks at their own role and wires; a round is begun by the player who holds the
 * wire cutters. What the table does by itself (the end turned face up, the end of the game) goes to the one whose move set it off: the one before it in the log.
 */
export function actorsOf(events: readonly TimeBombEvent[]): (string | null)[] {
  let previous: string | null = null
  return events.map((event) => {
    const own = event.kind === "cut" ? event.by : event.kind === "role" || event.kind === "look" ? event.player : event.kind === "round" ? event.holder : null
    previous = own ?? previous
    return previous
  })
}

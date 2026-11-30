// Plain data, no Sanity import: read by the schema, by the seed script (games/time-bomb/content) and by its tests.

/**
 * The two teams of the role cards (rulebook, pp. 3 to 5): the Sherlock team on blue cards and the Moriarty team on red ones. A team is the category of the role cards, so a document type of its own (`team`), listed first in the
 * Studio, and a role card picks its team by key. The key is the name of the team in English: its stable id, the same in Sanity, in the art file names and in the engine. Append only, never rename.
 */
export const TEAM_KEYS = ["sherlock", "moriarty"] as const
export type TeamKey = (typeof TEAM_KEYS)[number]

/** What the Studio lists a team under: its English name, as the rules spec words it. */
export const TEAMS: { title: string; value: TeamKey }[] = [
  { title: "Sherlock team", value: "sherlock" },
  { title: "Moriarty team", value: "moriarty" },
]

/**
 * How many role cards each team has, one card per character (rulebook, p. 3): five on the Sherlock team, three on the Moriarty team. A role card is told apart by its team and the number of its face, from 1, the numbers of the owner's
 * art (`CARD_SHERLOCK_1` to `CARD_SHERLOCK_5`, `CARD_MORIARTY_1` to `CARD_MORIARTY_3`). A face has no effect on the game and no name (the rulebook names none of the characters): a role card is one copy of one face.
 */
export const FACES_PER_TEAM: Record<TeamKey, number> = { sherlock: 5, moriarty: 3 }

/** The face numbers a role card can have: the largest team has five. */
export const FACE_NUMBERS = [1, 2, 3, 4, 5] as const

/**
 * The three kinds of wire card (rulebook, pp. 3 and 6), in the order of the rulebook: the safe wires, the defusing wires and the bomb. They are one kind of card, so one document type and one list in the Studio (`wireCard`).
 * The key is the simplest English name of the kind: its stable id, the same in Sanity, in the art file names and in the engine. Append only, never rename.
 */
export const WIRE_KEYS = ["safe", "defusing", "bomb"] as const
export type WireKey = (typeof WIRE_KEYS)[number]

/** What the Studio lists a wire card under: its English name, as the rules spec words it. */
export const WIRES: { title: string; value: WireKey }[] = [
  { title: "Safe wire", value: "safe" },
  { title: "Defusing wire", value: "defusing" },
  { title: "Bomb", value: "bomb" },
]

export const titleOf = (choices: { title: string; value: string }[], value: unknown) => choices.find((choice) => choice.value === value)?.title

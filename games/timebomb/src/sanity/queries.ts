import { defineQuery } from "next-sanity"

/**
 * What the board reads from the game's Sanity project: the pictures of the `game` document (the two card backs, the wire cutters token, the mat), the words of the "Board" tab of `texts` (`WORD_FIELDS`), the name of each team, the face of each role
 * card, and the name and the face of each kind of wire card.
 */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ roleCardBack, wireCardBack, wireCutters, mat },
  "texts": *[_id == "texts"][0]{ round, cutsLeft, yourWires, wireCounts, cutPrompt, defusingToFind, teamWins, endDefused, endExploded, endTime, cutWire, eventRole, eventRound, eventLook, eventCut, eventReveal, momentCut },
  "teams": *[_type == "team"]{ key, name },
  "roleCards": *[_type == "roleCard"]{ team, face, image },
  "wireCards": *[_type == "wireCard"]{ key, name, image }
}`)

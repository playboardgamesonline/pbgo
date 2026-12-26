import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the face of each card and, from the `game` document, the back of the cards, the marks of the teams and the motif of the table. */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, teamStar, teamStarLaurels, teamMoon, teamMoonLaurels, teamDiamond, teamDiamondLaurels, tableMotif },
  "cards": *[_type == "card"]{ key, image }
}`)

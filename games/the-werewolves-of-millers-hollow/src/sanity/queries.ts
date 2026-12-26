import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the picture, the name and the effect of each character card, and the back of the cards. */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, tableMotif },
  "roles": *[_type == "role"]{ key, name, effect, image }
}`)

import { defineQuery } from "next-sanity"

export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ mat, matTexture, courtierBack, whiteMissionBack, blueMissionBack, arrowUp, arrowDown },
  "texts": *[_id == "texts"][0]{
    missionsButton, banquetStarts, homeHeading, genres, courtier, statusLight, statusDisgrace,
    zoneTable, zoneYours, zoneTheirs, zoneOther,
    youPlay, youEliminate, youDrawOne, youDrawMany, theyPlay, theyEliminate, theyDrawOne, theyDrawMany,
    promptMany, promptOne, promptDomain, promptTable, promptOpponent, promptAnd,
    gameOverLog, missionsSucceeded, noAssassination, skip, momentEliminated, momentPlaced
  },
  "families": *[_type == "family"]{ _id, name, key, color, pictogram },
  "roles": *[_type == "role"]{ _id, name, key, countPerFamily, pictogram, effect, "lettering": lettering.asset->url },
  "courtiers": *[_type == "courtier"]{ _id, quantity, card, "family": family->key, "role": role->key },
  "missions": *[_type == "mission"]{ _id, text, card }
}`)

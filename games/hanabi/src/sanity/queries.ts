import { defineQuery } from "next-sanity"

/**
 * What the board reads from the game's Sanity project: the pictures of the `game` document that lie on the table (the back of the cards, the game mat, the blue token, the Error tiles), the words of the "Board" tab of `texts` (`WORD_FIELDS`)
 * and of the six ratings of the base game, the five colours of the base game (their name, the hex code of their numbers, their pictogram and their burst) and the faces of their cards.
 */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, mat, clueToken, mistakes, "holder": cardHolderModel.asset->url },
  "texts": *[_id == "texts"][0]{ yourMove, noClueToken, playOrDiscard, playOnly, tellTeammate, moveOwnCard, lastRoundStatus, play, discard, give, moveLeft, moveRight, shift, unshift, teammate, yourCard, start, lastRound, lastRoundDetail, eventStart, eventClue, eventClueNone, eventDiscard, eventPlay, eventMistake, eventComplete, eventBonus, eventDraw, eventLastRound, endMistakes, endFireworks, endLastRound, eventScore, ratingRisible, ratingMediocre, ratingHonorable, ratingExcellent, ratingExtraordinary, ratingLegendary, momentClue, momentClueNone },
  "suits": *[_type == "suit" && extension == "base"]{ key, name, color, pictogram, firework },
  "cards": *[_type == "card" && suit in ["white", "red", "blue", "yellow", "green"]]{ suit, rank, card }
}`)

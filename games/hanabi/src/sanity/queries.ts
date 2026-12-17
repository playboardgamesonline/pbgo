import { defineQuery } from "next-sanity"

/**
 * What the board reads from the game's Sanity project: the pictures of the `game` document that lie on the table (the back of the cards, the game mat, the blue token, the Error tiles), the words of the "Board" tab of `texts` (`WORD_FIELDS`)
 * and of the seven ratings, the seven colours (the five of the base game and the two of the expansions of Grands Feux: their name, the hex code of their numbers, their pictogram and their burst), the faces of their cards and the six bonus tiles of
 * 5 Flamboyants (their name and their picture).
 */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, mat, clueToken, mistakes, "holder": cardHolderModel.asset->url },
  "texts": *[_id == "texts"][0]{ yourMove, noClueToken, playOrDiscard, playOnly, tellTeammate, moveOwnCard, lastRoundStatus, play, discard, give, moveLeft, moveRight, shift, unshift, teammate, yourCard, start, lastRound, lastRoundDetail, eventStart, eventClue, eventClueNone, eventDiscard, eventPlay, eventMistake, eventComplete, eventBonus, eventDraw, eventLastRound, endMistakes, endFireworks, endLastRound, eventScore, bonusTile, eventTile, eventTileLost, eventRecycle, eventReplay, ratingRisible, ratingMediocre, ratingHonorable, ratingExcellent, ratingExtraordinary, ratingLegendary, ratingDivine, momentClue },
  "suits": *[_type == "suit"]{ key, name, color, pictogram, firework },
  "cards": *[_type == "card"]{ suit, rank, card },
  "tiles": *[_type == "bonusTile"]{ key, name, icon }
}`)

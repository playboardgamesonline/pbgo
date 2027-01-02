import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the words of the board, the face, the name and the effect of each card and, from the `game` document, the back of the cards, the cards of the teams and the motif of the table. */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, teamStarCard, teamStarCardLaurels, teamStar, teamMoonCard, teamMoonCardLaurels, teamMoon, teamDiamondCard, teamDiamondCardLaurels, teamDiamond, tableMotif },
  "texts": *[_type == "texts" && _id == "texts"][0]{ start, target, teamOf, teamStar, teamMoon, teamDiamond, round, lower, higher, show, ask, play, playBefore, takeCard, choose, discardHere, winsBout, discarded, roundWon, thanksTo, victory, defeat, yourTurn, won, lineRounds, lineBouts, lineShed, momentShow, momentGive, momentAsk, momentExchange, momentWrath, momentBetrayal, momentDream, promptPlay, promptDreamAnswer, promptLaw, promptJealousy, promptWrath, promptBetrayal, promptBetrayalGive, promptSecret, promptSecretShow, promptAbsolute, promptExchange, promptLuck, logTeams, logRound, logPlay, logPlayBefore, logIdle, logLawLower, logLawHigher, logJealousy, logWrath, logBetrayal, logPlaced, logAskedShow, logAskedAsk, logShowed, logShowedCard, logExchange, logExchanged, logExchangedCards, logBout, logBoutOthers, logLuck, logWon, logOver },
  "cards": *[_type == "card"]{ key, name, effect, image }
}`)

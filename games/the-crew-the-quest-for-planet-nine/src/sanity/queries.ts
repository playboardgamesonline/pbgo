import { defineQuery } from "next-sanity"

/**
 * What the board reads from the game's Sanity project: the back of the playing cards and of the task cards and the two sides of the radio token (the `game` document), each color with its name, its colour and its pictogram, the face of each color card (by its
 * color and value), of each rocket card (by its value, with its colour), of each task card (by its color and value) and of each task token (by its key), and the words of the board's tabs of `texts` (`WORD_FIELDS`). The mat, the reminder card and the distress and
 * commander tokens are not read: the board draws none of them.
 */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, taskCardBack, radioTokenGreen, radioTokenRed },
  "texts": *[_id == "texts"][0]{ missionStatus, jarvis, commander, cardName, rocketName, taskName, promptSeat, promptTokensSwap, promptTokensShift, promptTokenTarget, promptTake, promptTakeJarvis, promptAnswer, promptAnswerJarvis, promptPickDecision, promptPickDistribution, promptPickQuestion, promptPickSilence, promptDistress, promptHandover, promptHandoverTo, promptRolesFirst, promptRolesLast, considerDistress, considerDistressLeft, considerDistressRight, considerHandover, considerRoles, promptGive, promptWindow, promptLead, promptLeadOrCommunicate, promptFollow, promptFollowRocket, promptJarvis, promptCommunicate, seatAfterMe, seatAfterPlayer, answerYes, answerNo, answerWell, answerIll, distressSend, distressLeft, distressRight, accept, refuse, communicate, playInstead, keepTokens, noDistress, noHandover, nothingMore, playNamed, giveNamed, communicateNamed, takeNamed, tokenNamed, tokenOntoNamed, handoverNamed, pickNamed, announceMission, announceAttempt, announceLost, announceScore, taskHidden, eventAttempt, eventAttemptExtra, eventSeatCommander, eventSeatPlayer, eventTokensSwap, eventTokensShift, eventTokensKeep, eventTake, eventTakeFor, eventAnswer, eventAnswerFor, eventTurnUp, eventAssign, eventNamedNoTrick, eventNamedOneTrick, eventNamedFirstLast, eventNamedSilence, eventProposeDistress, eventProposeDistressLeft, eventProposeDistressRight, eventProposeHandover, eventProposeRoles, eventAccept, eventRefuse, eventDistress, eventDistressLeft, eventDistressRight, eventHandover, eventRoles, eventGive, eventGiveHidden, eventPinkNine, eventCommunicateTop, eventCommunicateMiddle, eventCommunicateBottom, eventCommunicateDead, eventPlay, eventPlayFor, eventTrick, eventTrickFor, eventTurned, eventFulfilled, eventFulfilledFor, eventDraw, eventDrawHidden, eventLost, eventWon, eventWonDistress, lostTask, lostOrder, lostOmega, lostNine, lostRockets, lostBalance, lostCommander, lostNamed, lostPink, lostRoles, lostOpen },
  "colors": *[_type == "color"]{ key, name, color, pictogram },
  "colorCards": *[_type == "colorCard"]{ color, value, image },
  "rocketCards": *[_type == "rocketCard"]{ value, color, image },
  "taskCards": *[_type == "taskCard"]{ color, value, image },
  "taskTokens": *[_type == "taskToken"]{ key, image }
}`)

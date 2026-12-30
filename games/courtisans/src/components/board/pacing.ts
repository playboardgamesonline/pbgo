import { PACE } from "@pbgo/core/lib/move-pace"

/**
 * The pace of Courtisans' table, in seconds: when each thing sets out. The game is the oldest board and its opening is its own (the mat unrolls, the hands are dealt one card at a time, the missions come last), so most of these are its own numbers, kept in
 * one place as the other games keep theirs (`docs/engine/02-components/33-pace.md`). Only `playStep` is a beat of the kit's `PACE`: the game has no round to deal and no move that is played out by the timeline. The mat's unroll, the step of the deal and the delay of the missions button are knobs of the debug panel (`game.tsx`).
 */
export const PACE_SETTINGS = {
  /** The cards of a turn that comes in one go (played by the server for a player who left or is away): how long after a card the next one leaves the hand */
  playStep: PACE.card,
  /** A card drawn at the end of a turn: how long after the turn the first one leaves the deck, and how long after it each next one does */
  drawWait: 0.35,
  drawStep: 0.28,
  /** The opening deal: how long after the mat has unrolled the first card leaves the deck */
  dealWait: 0.1,
  /** The opening: the pause between the mat and the deal, and between the last card dealt and the missions */
  afterMat: 0.3,
  afterDeal: 1.3,
  /** The viewer's missions: how long after the deal the first one leaves its pile, and how long after it the next one does */
  missionWait: 0.35,
  missionStep: 0.3,
  /** The backs of the others' missions: the same, a little later and a little quicker, since there are two for every seat */
  othersMissionWait: 0.9,
  othersMissionStep: 0.25,
  /** An assassin strikes as it lands: how long after it has set out the card it eliminates leaves the table */
  strike: 0.95,
  /** How long a card that leaves the table (a card eliminated) is still drawn after it has set out */
  leaving: 3,
  /** When the sound of an assassin played and of a card eliminated is heard, after the card has set out */
  assassinCue: 1.05,
  eliminateCue: 1.2,
}

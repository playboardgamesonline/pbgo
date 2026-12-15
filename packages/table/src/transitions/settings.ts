import type { Field } from "../debug/settings"

/**
 * The transitions of every game, in one place: the opening of a table, the end of a round, the end of a game and a moment of the game told at the top of the screen. One object for all the games, which the boards read and never change: a game
 * gives places (where its pack is, who won), never durations. The numbers keep the kit's motion language (`MOTION`, Supple: its travel curve, no bounce). Tuned on the transitions lab of the docs (`/docs/playground/transitions`).
 */
export const CELEBRATIONS = ["confetti", "coins", "petals", "streamers", "fireworks", "none"] as const
export type Celebration = (typeof CELEBRATIONS)[number]

export const TRANSITIONS = {
  /** The opening: what lies on the table comes in, one thing after the other: the mat unrolls when the game has one (`MatUnroll`), the draw pile drops in card by card (`dropPlan`), then the deal */
  opening: {
    /** Seconds the start screen takes to go before anything moves */
    hold: 0.3,
    /** The mat unrolls (a game with a mat); off, it is there */
    mat: true,
    /** Seconds it takes to unroll */
    unroll: 1.4,
    /** The draw pile: seconds between two of its cards, and the seconds one takes to fall */
    deckStep: 0.06,
    deckFall: 0.6,
    /** Seconds between the pile and the first card dealt */
    gap: 0.35,
    /** Seconds between two cards of the deal */
    dealStep: 0.16,
  },
  /** The end of a round: the cards gather into one pack in the middle, it is shuffled by hand, then the table breathes before the next deal (`packPlan`) */
  roundEnd: {
    /** Seconds the table stays as it is when the round ends, to see how it ended (the scores count up on the plates meanwhile) */
    look: 2,
    /** Seconds a card takes to reach the pack, the seconds between two that leave, and how much later than that one may leave, at random */
    gather: 1.1,
    gatherStep: 0.08,
    gatherJitter: 0.5,
    /** How many times the pack is shuffled, the seconds a bunch of cards takes from one pile to another, and how far the piles lie apart */
    shuffles: 2,
    bunch: 0.42,
    split: 2.2,
    /** Seconds the table breathes once the pack is made, before the next deal: time to talk about the round */
    pause: 2.5,
  },
  /** The end of a game: the camera goes to the winner's place, the table darkens around it, and it rains */
  end: {
    /** The camera goes to the winner's place; it stays when the winners sit apart */
    camera: true,
    /** Seconds it takes, and how much closer it comes (1: not at all) */
    cameraDuration: 2.6,
    cameraZoom: 0.72,
    /** Two winners further apart than this, in world units, keep the camera where it is */
    together: 6,
    /** How dark the table goes around the winners, 0 to 1 */
    dim: 0.45,
    /** What falls on the winners, and stays on the table: "confetti", "coins" (tokens that bounce), "petals", "streamers" (curled paper ribbons), "fireworks" (Hanabi; they do not stay) or "none" */
    celebration: "confetti" as Celebration,
    /** How many pieces, and for how long, in seconds */
    count: 160,
    duration: 6,
    /** Seconds the moment lasts before the end screen comes */
    hold: 7,
  },
  /** A moment of the game, told at the top of the screen in the line of "your turn" */
  event: {
    duration: 1.8,
    /** The words it may have, at most */
    words: 3,
    /** It waits for the cards that are moving to land */
    waitForCards: true,
  },
}

/** The knobs of the lab, by section */
export const TRANSITION_FIELDS = {
  opening: {
    hold: ["start screen goes (s)", 0, 2, 0.05],
    mat: "the mat unrolls",
    unroll: ["unroll (s)", 0.4, 4, 0.05],
    deckStep: ["between two cards of the pile (s)", 0, 0.3, 0.01],
    deckFall: ["a card falls (s)", 0.2, 2, 0.05],
    gap: ["pile, then deal (s)", 0, 2, 0.05],
    dealStep: ["between two cards dealt (s)", 0.04, 0.5, 0.01],
  },
  roundEnd: {
    look: ["look at the end (s)", 0, 5, 0.1],
    gather: ["a card to the pack (s)", 0.3, 3, 0.05],
    gatherStep: ["between two cards (s)", 0, 0.3, 0.005],
    gatherJitter: ["at random, up to (s)", 0, 2, 0.05],
    shuffles: ["shuffles", 0, 4, 1],
    bunch: ["a bunch moves (s)", 0.15, 1.2, 0.01],
    split: ["piles apart", 1.2, 4, 0.05],
    pause: ["breathe (s)", 0, 6, 0.1],
  },
  end: {
    camera: "camera to the winner",
    cameraDuration: ["camera (s)", 0.4, 6, 0.1],
    cameraZoom: ["camera closer (×)", 0.4, 1, 0.01],
    together: ["winners together within", 0, 20, 0.5],
    dim: ["table darkens", 0, 1, 0.05],
    celebration: ["what falls", CELEBRATIONS],
    count: ["pieces", 0, 400, 10],
    duration: ["falls for (s)", 1, 15, 0.5],
    hold: ["before the end screen (s)", 1, 15, 0.1],
  },
  event: {
    duration: ["duration (s)", 0.6, 4, 0.1],
    words: ["words at most", 1, 6, 1],
    waitForCards: "waits for the cards",
  },
} satisfies { [K in keyof typeof TRANSITIONS]: Partial<Record<keyof (typeof TRANSITIONS)[K], Field>> }

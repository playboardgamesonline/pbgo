import type { Field } from "../debug/settings"

/**
 * The transitions of every game, in one place: the opening of a table, the end of a round, the end of a game and a moment of the game told at the top of the screen. One object for all the games, which the boards read and never change: a game
 * gives places (where its pack is, who won), never durations. The numbers keep the kit's motion language (`MOTION`, Supple: its travel curve, no bounce). Tuned on the transitions lab of the docs (`/docs/playground/transitions`).
 */
export const CELEBRATIONS = ["confetti", "coins", "petals", "streamers", "fireworks", "none"] as const
export type Celebration = (typeof CELEBRATIONS)[number]

export const TRANSITIONS = {
  /**
   * The opening, before the deal: the camera comes in from far, turning and closing in, while what lies on the table takes its place: the draw pile falls card by card down a tower, showing more as it comes down (`dropPlan`), the names of the
   * players come out of the cloth one after the other (`Emerge`), the mat unrolls where the game has one (`MatUnroll`), its tokens come out. Once everything is in place and the camera still, the deal (`openingTimes`)
   */
  opening: {
    /** Seconds the start screen takes to go before anything moves */
    hold: 0.2,
    /** The camera: the seconds it takes to settle, how many times farther it starts, how many degrees round the table and how many degrees more tilted */
    cameraDuration: 3.2,
    cameraZoom: 1.9,
    cameraRotate: 40,
    cameraTilt: 14,
    /** The draw pile: seconds after the camera starts (once the first name is out of the cloth: the names come first, the pile with them), between two of its cards (on average), the seconds one takes to fall, and how high the tower it falls down is, in world units */
    pileDelay: 0.35,
    deckStep: 0.03,
    deckFall: 0.4,
    tower: 3.2,
    /** The mat, where the game has one: seconds after the camera starts, and the seconds it takes to unroll */
    matDelay: 0.1,
    unroll: 1.6,
    /** The names of the players (and the tokens after them), the first thing that comes: seconds after the camera starts, between two, and the seconds one takes to come out of the cloth */
    nameDelay: 0.1,
    nameStep: 0.22,
    nameRise: 0.7,
    /** Seconds between everything in place (the camera still) and the first card dealt */
    gap: 0.6,
    /** Seconds between two cards of the deal */
    dealStep: 0.2,
  },
  /** The end of a round: the cards land scattered in the middle, each turned a little, then square up into one pile, which rises and goes to the draw pile; the table breathes before the next deal (`packPlan`) */
  roundEnd: {
    /** Seconds the table stays as it is when the round ends, to see how it ended (the scores count up on the plates meanwhile) */
    look: 2,
    /** Seconds a card takes to reach the middle, the seconds between two that leave (on average: the gaps are random), and how widely they scatter there, in world units */
    gather: 0.9,
    gatherStep: 0.05,
    spread: 2.4,
    /** How far a scattered card is turned, at most, in radians */
    turn: 0.3,
    /** Seconds the scatter lies still before the cards square up, the seconds a card takes to join the pile, and between two that join */
    rest: 0.25,
    stack: 0.4,
    stackStep: 0.03,
    /** How high the pile rises before it goes to the draw pile, in world units */
    rise: 0.6,
    /** Seconds the table breathes once the pack is made, before the next deal: time to talk about the round */
    pause: 2.5,
    /** The fewest cards that make a pack when a round ends (`round` of `Table`): fewer go their way with no pack */
    least: 3,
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
    cameraDuration: ["camera comes in (s)", 0, 8, 0.1],
    cameraZoom: ["camera starts farther (×)", 1, 4, 0.05],
    cameraRotate: ["camera turns (°)", -180, 180, 1],
    cameraTilt: ["camera tilts (°)", -45, 45, 0.5],
    pileDelay: ["pile starts after (s)", 0, 4, 0.05],
    deckStep: ["between two cards of the pile (s)", 0, 0.3, 0.01],
    deckFall: ["a card falls (s)", 0.1, 2, 0.05],
    tower: ["tower height", 0.5, 10, 0.1],
    matDelay: ["mat starts after (s)", 0, 4, 0.05],
    unroll: ["mat unrolls (s)", 0.2, 5, 0.05],
    nameDelay: ["names start after (s)", 0, 4, 0.05],
    nameStep: ["between two names (s)", 0, 1, 0.01],
    nameRise: ["a name comes out (s)", 0.1, 3, 0.05],
    gap: ["all in place, then deal (s)", 0, 3, 0.05],
    dealStep: ["between two cards dealt (s)", 0.04, 0.5, 0.01],
  },
  roundEnd: {
    look: ["look at the end (s)", 0, 5, 0.1],
    least: ["fewest cards for a pack at a round end", 2, 40, 1],
    gather: ["a card to the middle (s)", 0.3, 2.5, 0.05],
    gatherStep: ["between two cards (s)", 0, 0.2, 0.005],
    spread: ["scattered over", 0.5, 5, 0.1],
    turn: ["turned at most (rad)", 0, 1.2, 0.01],
    rest: ["scatter lies still (s)", 0, 2, 0.05],
    stack: ["a card to the pile (s)", 0.15, 1.2, 0.01],
    stackStep: ["between two cards (s)", 0, 0.15, 0.005],
    rise: ["pile rises", 0, 2, 0.05],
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

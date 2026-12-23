import type { Field } from "../debug/settings"

/**
 * The transitions of every game, in one place: the opening of a table, the end of a round and the end of a game. One object for all the games, which the boards read and never change: a game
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
  /** The end of a round: the cards are laid in a ribbon in the middle, which closes into a pile; the pile is tapped square and goes to the draw pile; the table breathes before the next deal (`gatherPlan`) */
  roundEnd: {
    /** Seconds the table stays as it is when the round ends, to see how it ended (the scores count up on the plates meanwhile) */
    look: 2,
    /** Seconds a card takes to its place in the ribbon, the seconds between two that leave, and the most the last one waits: a whole pack is laid in about the time of a hand */
    gather: 0.95,
    gatherStep: 0.055,
    gatherMost: 1.1,
    /** How high a card rises on its way, in world units, and how far it curves aside, as a share of the way */
    arch: 0.7,
    bow: 0.14,
    /** The ribbon: half its length at most, in world units, the radius of its arc, the most places it has (a game of many cards lays a few at each), and how far apart two are, as a share of the width of a card */
    spread: 2.6,
    radius: 9,
    places: 32,
    overlap: 0.42,
    /** Seconds the ribbon lies open, and the seconds it takes to close */
    rest: 0.12,
    close: 0.8,
    /** How far a card stands out of the pile before the taps, at most, in world units */
    uneven: 0.05,
    /** The pile stands up on its long edge: the seconds it takes, and how far, in radians (a quarter turn is 1.57) */
    stand: 0.5,
    tilt: 1.15,
    /** Seconds of each of the two taps, and how high the pile hops for the first (the second is half of it) */
    tap: 0.24,
    hop: 0.16,
    /** Seconds the pile takes to go to the draw pile, lying down on the way */
    away: 0.85,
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
    gather: ["a card to the ribbon (s)", 0.3, 2.5, 0.05],
    gatherStep: ["between two cards (s)", 0, 0.2, 0.005],
    gatherMost: ["last card waits at most (s)", 0, 4, 0.05],
    arch: ["a card rises", 0, 3, 0.05],
    bow: ["a card curves aside", 0, 0.5, 0.01],
    spread: ["ribbon: half its length", 0.5, 6, 0.1],
    radius: ["ribbon: radius of its arc", 3, 40, 0.5],
    places: ["ribbon: places at most", 5, 100, 1],
    overlap: ["ribbon: between two cards (of a width)", 0.05, 1, 0.01],
    rest: ["ribbon lies open (s)", 0, 2, 0.02],
    close: ["ribbon closes (s)", 0.2, 2, 0.05],
    uneven: ["edges before the taps", 0, 0.2, 0.005],
    stand: ["pile stands up (s)", 0.1, 1.5, 0.05],
    tilt: ["pile stands (rad)", 0, 1.57, 0.05],
    tap: ["one tap (s)", 0.08, 0.6, 0.01],
    hop: ["tap height", 0, 0.6, 0.01],
    away: ["to the draw pile (s)", 0.3, 2, 0.05],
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
} satisfies { [K in keyof typeof TRANSITIONS]: Partial<Record<keyof (typeof TRANSITIONS)[K], Field>> }

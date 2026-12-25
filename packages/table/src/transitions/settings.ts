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
  /** The end of a round: the cards come closer in a loose heap, group into a pile, and the pile pours onto the draw pile; the table breathes before the next deal (`gatherPlan`) */
  roundEnd: {
    /** Seconds the table stays as it is when the round ends, to see how it ended (the scores count up on the plates meanwhile) */
    look: 2,
    /** Seconds a card takes to its place in the heap, the seconds between two that leave, the most the last one waits, and the most the last one comes down after the first: a whole pack comes in about the time of a hand */
    gather: 0.9,
    gatherStep: 0.04,
    gatherMost: 0.7,
    landMost: 0.6,
    /** How high a card rises on its way, in world units: it turns face down up there */
    arch: 0.75,
    /** Seconds it takes to turn face down: quick, whatever the length of its way (a card that is already near the middle would seem to turn slowly on the spot) */
    flip: 0.2,
    /** The heap: how wide it grows with the cards (a share of the width of one), the most its radius is, in world units, and the most a card is turned, in radians */
    loose: 0.36,
    spread: 2.2,
    turn: 0.24,
    /** Seconds the heap lies there */
    rest: 0.15,
    /** Seconds a card takes to the pile the heap closes into, and how much later the outermost one leaves */
    group: 0.6,
    groupMost: 0.22,
    /** How far a card stands out of that pile, at most, in world units */
    uneven: 0.05,
    /** Seconds the pile takes to rise and go over the draw pile, and how high it stops above it */
    away: 0.65,
    rise: 0.9,
    /** It pours onto the draw pile: the seconds a card falls, the seconds between two, and the most the last one waits */
    fall: 0.26,
    pourStep: 0.035,
    pourMost: 0.6,
    /** Seconds the table breathes once the pack is made, before the next deal: time to talk about the round */
    pause: 1,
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
    gather: ["a card to the heap (s)", 0.3, 2.5, 0.05],
    gatherStep: ["between two cards (s)", 0, 0.2, 0.005],
    gatherMost: ["last card waits at most (s)", 0, 4, 0.05],
    landMost: ["last card comes down later at most (s)", 0, 3, 0.05],
    arch: ["a card rises", 0, 3, 0.05],
    flip: ["a card turns face down (s)", 0.05, 1, 0.01],
    loose: ["heap: how loose (of a width)", 0.1, 1, 0.01],
    spread: ["heap: radius at most", 0.5, 6, 0.1],
    turn: ["heap: a card is turned (rad)", 0, 1.5, 0.01],
    rest: ["heap lies there (s)", 0, 2, 0.02],
    group: ["a card to the pile (s)", 0.2, 2, 0.05],
    groupMost: ["outermost card leaves later (s)", 0, 1, 0.02],
    uneven: ["edges of the pile", 0, 0.2, 0.005],
    away: ["pile goes over the draw pile (s)", 0.2, 2, 0.05],
    rise: ["pile stops above it", 0.2, 3, 0.05],
    fall: ["pour: a card falls (s)", 0.1, 1, 0.02],
    pourStep: ["pour: between two cards (s)", 0, 0.2, 0.005],
    pourMost: ["pour: last card waits at most (s)", 0, 2, 0.05],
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

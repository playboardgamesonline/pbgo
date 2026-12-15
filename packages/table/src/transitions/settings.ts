import type { Field } from "../debug/settings"

/**
 * The transitions of every game, in one place: the opening of a table, the end of a round, the end of a game and a moment of the game told at the top of the screen. One object for all the games, which the boards read and never change: a game
 * gives places (where its pack is, who won), never durations. The numbers keep the kit's motion language (`MOTION`, Supple: its travel curve, no bounce). Tuned on the transitions lab of the docs (`/docs/playground/transitions`).
 */
export const TRANSITIONS = {
  /** The opening: a curtain in the game's colours drawn aside onto the table (`Curtain`) */
  opening: {
    /** The curtain is drawn; off, the table is there at once */
    curtain: true,
    /** Seconds it stays closed once the screen goes, before it moves */
    hold: 0.25,
    /** Seconds it takes to be drawn aside */
    duration: 1.6,
    /** How many folds across the screen */
    folds: 9,
    /** How deep they are */
    foldDepth: 1.1,
    /** How many flat bands of light a fold has (a cartoon: 3) */
    bands: 3,
    /** The dark line in the hollow of a fold, 0 to 1 */
    outline: 0.8,
    /** The hard shadow on the table beside a drape, 0 to 1 */
    shadow: 0.35,
    /** How much the cloth sways while it is closed */
    sway: 1,
    /** How much the foot goes first, 0 (straight aside) to 1 */
    drape: 0.6,
    /** The height of the pelmet along the top, a share of the screen */
    pelmet: 0.1,
    /** How many times the motif repeats up the screen, and how strongly it shows */
    motifScale: 7,
    motifStrength: 0.28,
  },
  /** The end of a round: the cards gather into one pack in the middle, it is shuffled, then the table breathes before the next deal (`packPlan`) */
  roundEnd: {
    /** Seconds the table stays as it is when the round ends, to see how it ended (the scores count up on the plates meanwhile) */
    look: 1.2,
    /** Seconds the cards take to gather, and how far apart they leave */
    gather: 0.7,
    gatherStep: 0.02,
    /** The shuffle: how many riffles, the seconds of one, how far apart the halves go */
    riffles: 2,
    riffle: 0.55,
    split: 1.1,
    /** Seconds the table breathes once the pack is made, before the next deal: time to talk about the round */
    pause: 1.5,
  },
  /** The end of a game: the camera goes to the winner's place, the table darkens around it, and it rains */
  end: {
    /** The camera goes to the winner's place; it stays when the winners sit apart */
    camera: true,
    /** Seconds it takes, and how much closer it comes (1: not at all) */
    cameraDuration: 1.4,
    cameraZoom: 0.72,
    /** Two winners further apart than this, in world units, keep the camera where it is */
    together: 6,
    /** How dark the table goes around the winners, 0 to 1 */
    dim: 0.45,
    /** What falls: "confetti", "fireworks" (Hanabi) or "none" */
    celebration: "confetti" as "confetti" | "fireworks" | "none",
    /** How many pieces, and for how long, in seconds */
    count: 140,
    duration: 4.5,
    /** Seconds the moment lasts before the end screen comes */
    hold: 3.2,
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
    curtain: "curtain",
    hold: ["hold (s)", 0, 2, 0.05],
    duration: ["duration (s)", 0.4, 4, 0.05],
    folds: ["folds", 2, 24, 1],
    foldDepth: ["fold depth", 0, 3, 0.05],
    bands: ["light bands", 2, 6, 1],
    outline: ["fold lines", 0, 1, 0.05],
    shadow: ["shadow", 0, 1, 0.05],
    sway: ["sway", 0, 3, 0.05],
    drape: ["foot goes first", 0, 1, 0.05],
    pelmet: ["pelmet", 0, 0.3, 0.01],
    motifScale: ["motif size", 1, 20, 0.5],
    motifStrength: ["motif strength", 0, 1, 0.01],
  },
  roundEnd: {
    look: ["look at the end (s)", 0, 4, 0.1],
    gather: ["gather (s)", 0.2, 2, 0.05],
    gatherStep: ["between two cards (s)", 0, 0.1, 0.005],
    riffles: ["riffles", 0, 4, 1],
    riffle: ["one riffle (s)", 0.2, 1.5, 0.05],
    split: ["halves apart", 0.4, 3, 0.05],
    pause: ["breathe (s)", 0, 5, 0.1],
  },
  end: {
    camera: "camera to the winner",
    cameraDuration: ["camera (s)", 0.4, 4, 0.1],
    cameraZoom: ["camera closer (×)", 0.4, 1, 0.01],
    together: ["winners together within", 0, 20, 0.5],
    dim: ["table darkens", 0, 1, 0.05],
    celebration: ["what falls", ["confetti", "fireworks", "none"]],
    count: ["pieces", 0, 400, 10],
    duration: ["falls for (s)", 1, 10, 0.5],
    hold: ["before the end screen (s)", 1, 8, 0.1],
  },
  event: {
    duration: ["duration (s)", 0.6, 4, 0.1],
    words: ["words at most", 1, 6, 1],
    waitForCards: "waits for the cards",
  },
} satisfies { [K in keyof typeof TRANSITIONS]: Partial<Record<keyof (typeof TRANSITIONS)[K], Field>> }

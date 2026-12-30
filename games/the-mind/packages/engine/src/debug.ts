import { FLOW } from "./flow"
import { holding, isOver, levelsOf, lowestOf, waitingFor } from "./machine"
import { type State, cardNumbered } from "./types"

/** One move of a table that never makes a mistake: hands on the table, then the lowest card */
const move = (state: State): State => {
  if (state.phase === "focus") return FLOW.autoPlayFor(state, waitingFor(state)[0]!)
  const lowest = lowestOf(state)
  return FLOW.autoPlayFor(state, holding(state).find(({ hand }) => hand[0] === lowest)!.id)
}

const playUntil = (state: State, done: (state: State) => boolean): State => {
  let s = state
  while (!isOver(s) && !done(s)) s = move(s)
  return s
}

const playing = (state: State): State => playUntil(state, (s) => s.phase === "playing")

/** The highest card of the table played first: everything under it is shown */
const mistake = (state: State): State => {
  const s = playing(state)
  if (isOver(s)) return s
  const last = [...holding(s)].sort((a, b) => b.hand[0]! - a.hand[0]!)[0]!
  return FLOW.apply(s, { type: "play", playerId: last.id, card: last.hand[0]! })
}

/** Everybody has one card left of a level */
function oneEach(state: State, level: number): State {
  const s = structuredClone(state)
  Object.assign(s, { phase: "playing", level, pile: [], aside: [] })
  s.players.forEach((player, i) => Object.assign(player, { hand: [cardNumbered(40 + i * 15, levelsOf(s))], ready: true, star: false, against: false }))
  return s
}

export const debugCommands = {
  turn: (state: State) => (isOver(state) ? state : move(state)),
  round: (state: State) => playUntil(state, (s) => s.level !== state.level),
  playing,
  // In the middle of the fourth level
  level4: (state: State): State => playUntil(state, (s) => s.level >= 4 && s.phase === "playing" && s.pile.length >= s.players.length * 2),
  mistake: (state: State) => mistake(playUntil(state, (s) => s.level >= 3)),
  // The start of the last level, with the largest hands
  lastLevel: (state: State) => playUntil(state, (s) => s.level === levelsOf(s) && s.phase === "playing"),
  // Another player raises their hand for a star, in the middle of the fourth level
  asked: (state: State): State => {
    const s = structuredClone(debugCommands.level4(state))
    s.players.find(({ hand }, i) => i > 0 && hand.length > 0)!.star = true
    return s
  },
  // The star is thrown: everybody shows their lowest card
  thrown: (state: State): State => {
    let s = debugCommands.asked(state)
    while (s.phase === "playing") s = FLOW.apply(s, { type: "star", playerId: s.players.find(({ hand, star }) => hand.length > 0 && !star)!.id, agree: true })
    return s
  },
  // One card each at the last level: the way to a win
  lastCards: (state: State): State => oneEach(state, levelsOf(state)),
  // One card each at the second level, which gives a star
  reward: (state: State): State => oneEach(state, 2),
  // The game lost
  over: (state: State): State => {
    let s = playUntil(state, (each) => each.level >= 4)
    while (!isOver(s)) s = mistake(s)
    return s
  },
}

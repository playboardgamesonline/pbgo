import { bite, brew, couple, name, ready, see, shoot, steal, timeout, vote } from "./actions"
import { type Ctx, actorsOf, canAccuse, canBite, close, farmers, isOver, living, livingWolves, open, roleOfCard } from "./machine"
import { isWolfRole } from "./roles"
import { NOBODY, type State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/the-werewolves-of-millers-hollow/preview/play?scenario=<name>`).
 * - `turn` plays the step the game is on, as plain players would: the Thief keeps their card, Cupid and the Seer choose the first players they may, the Werewolves agree on the first player they may bite, the Witch
 *   keeps her potions, everybody votes for the first player they may and is ready, the Hunter shoots nobody; every other step runs to its clock.
 * - `over` plays steps so until the game is over.
 * The time of a step played so is the end of its clock, so the clock of the next one starts then.
 */

const GAME_STEPS = 2_000

/** One step of the game, played. */
function playStep(state: State): State {
  if (isOver(state)) return state
  const ctx: Ctx = open(state)
  const { s } = ctx
  const at = s.timer?.endsAt
  const phase = s.phase
  const night = s.night
  const [actor] = actorsOf(s)
  const others = (seat: number) => living(s).filter((other) => other !== seat)
  switch (s.phase) {
    case "thief":
      if (actor !== undefined) steal(ctx, actor, s.middle.every((card) => isWolfRole(roleOfCard(s, card))) ? s.ids[s.middle[0]!]! : null, at)
      break
    case "cupid":
      if (actor !== undefined) couple(ctx, actor, living(s).slice(0, 2), at)
      break
    case "seer":
      if (actor !== undefined) see(ctx, actor, others(actor)[0]!, at)
      break
    case "wolves": {
      const [first] = livingWolves(s)
      const prey = living(s).find((seat) => livingWolves(s).every((wolf) => canBite(s, wolf, seat)))
      if (first !== undefined && prey !== undefined) for (const wolf of livingWolves(s)) if (s.phase === "wolves") bite(ctx, wolf, prey, at)
      break
    }
    case "witch":
      if (actor !== undefined) brew(ctx, actor, false, null, at)
      break
    case "election":
    case "captain": {
      const voters = Object.keys(s.votes)
      const pool = phase === "captain" ? farmers(s) : living(s)
      for (const id of voters) if (s.phase === phase) vote(ctx, s.seats.indexOf(id), pool[0]!, at)
      break
    }
    case "debate":
      for (const seat of living(s)) if (s.phase === "debate") ready(ctx, seat, at)
      break
    case "vote":
      for (const id of s.seats.filter((other) => other in s.votes)) {
        const seat = s.seats.indexOf(id)
        const target = others(seat).find((other) => canAccuse(s, seat, other))
        if (s.phase === "vote" && s.night === night) vote(ctx, seat, target ?? NOBODY, at)
      }
      break
    case "hunter":
      shoot(ctx, s.shooters[0]!, NOBODY, at)
      break
    case "succession":
      name(ctx, s.successor!, living(s)[0]!, at)
      break
    case "captainSuccession":
      name(ctx, s.captainSuccessor!, farmers(s)[0]!, at)
      break
  }
  if (!isOver(s) && s.phase === phase && s.night === night) timeout(ctx, at)
  return close(ctx).state
}

function playToEnd(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = playStep(s)
  return s
}

export const debugCommands = { turn: playStep, over: playToEnd }
export { playStep }

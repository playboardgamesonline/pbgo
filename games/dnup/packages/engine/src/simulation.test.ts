import { isDeepStrictEqual } from "node:util"
import { type Rng, cardOf, createRng, isEngineError, playFor, waitingPlayers } from "@pbgo/engine-kit"
import { deepFreeze, simulate } from "@pbgo/engine-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { step } from "./actions"
import { CARDS, CATALOGUE, STAR, cardsInPlay } from "./catalogue"
import { GAME } from "./game"
import { nameOf, newState, problems, randomAction, seedOf, viewOf } from "./test-utils"
import { type Action, CLIENT_ACTIONS, DNUP_ERROR_CODES, type DnupEvent, type State } from "./types"

/**
 * Whole games, played at random and checked after every move.
 *
 * Tables of 2 to 5 players play to the end. Some players play a set at every chance, some rotate their hand often, and some are away a third of the time, so
 * that the takeover plays for them in every step. After each accepted move this file checks what must hold whatever the cards are, against a small model of
 * the rulebook written again here from the values of the cards (never read from the engine): a set is one value; a set played meets the set of its size and
 * beats it only with a higher value; a beaten set goes back into its owner's hand rotated, or to the discard pile when its owner is out of cards; a rotated
 * hand has every card turned; the turn passes as the rulebook says, at two players by Play Area; the set of the turn is discarded as it begins; the players
 * who play their last cards win 2 and 1 letter tokens (a round at two players); the round and the game end when they must; no card is lost; only the cards
 * that go from the table into a hand change ids; a stored copy of the state replays the move; and no view shows a card of another hand.
 *
 * Three more passes follow on the states met on the way: the moves the view offers, each of which must be accepted; junk actions that no player would send,
 * which must be refused with a code of the game (or hold up under every check); and the takeover, asked to play for each player the game waits for and for
 * nobody else.
 *
 * A failed check does not stop the pass: it is noted with a few examples, and the tests at the end report them all at once.
 */

// --- What the pass found wrong

const found = new Map<string, { count: number; examples: string[] }>()

function flag(name: string, detail: string): void {
  const bucket = found.get(name) ?? { count: 0, examples: [] }
  bucket.count++
  if (bucket.examples.length < 3) bucket.examples.push(detail)
  found.set(name, bucket)
}

const report = (prefix?: string): string[] =>
  [...found].filter(([name]) => (prefix === undefined ? !/^(junk|offer|takeover) · /.test(name) : name.startsWith(prefix))).map(([name, { count, examples }]) => `${name} ×${count}: ${examples.join(" | ")}`)

// --- The rulebook, written again from the values of the cards

/** The value of a card as it is held: the number at the top of its face as the sheet draws it, or the bottom one once turned (p. 1). */
function value(state: State, id: number): number {
  const card = cardOf(state.ids, id)
  const { top, bottom } = CARDS[CATALOGUE[card]!]
  return state.turned[card] ? bottom : top
}

/** "a/b" turned the other way: "b/a". */
const flipped = (name: string) => name.split("/").reverse().join("/")

type Place = { seat: number; area: number }
const placesOf = (state: State): Place[] => state.areas.flatMap((areas, seat) => areas.map((_, area) => ({ seat, area })))
const setAt = (state: State, place: Place) => state.areas[place.seat]![place.area]!

/** The turn that follows `turn` at a table where `finishers` are out of cards (p. 1, p. 2). */
function nextTurn(state: State, turn: Place, finishers: readonly number[]): Place {
  const n = state.seats.length
  if (n === 2) return turn.area === 0 ? { seat: turn.seat, area: 1 } : { seat: 1 - turn.seat, area: 0 }
  let seat = turn.seat
  do seat = (seat + 1) % n
  while (finishers.includes(seat))
  return { seat, area: 0 }
}

// --- One accepted move

type Move = { at: string; before: State; action: Action; after: State; events: DnupEvent[] }

const eventsOf = <K extends DnupEvent["kind"]>(events: readonly DnupEvent[], kind: K): Extract<DnupEvent, { kind: K }>[] =>
  events.filter((event): event is Extract<DnupEvent, { kind: K }> => event.kind === kind)

const tally = {
  games: 0,
  moves: 0,
  fallbacks: 0,
  kinds: new Map<string, number>(),
  phases: new Set<string>(),
  players: new Set<number>(),
  beatenTo: new Set<string>(),
  ownBeats: 0,
  lingering: 0,
  finishersTargeted: 0,
}

function checkMove(move: Move): void {
  const { at, before, action, after, events } = move
  const ok = (name: string, condition: boolean, more?: () => string) => {
    if (!condition) flag(name, `${at} ${JSON.stringify(action)}${more ? ` — ${more()}` : ""}`)
  }
  const n = before.seats.length
  const kinds = events.map((event) => event.kind)
  for (const kind of kinds) tally.kinds.set(kind, (tally.kinds.get(kind) ?? 0) + 1)

  for (const problem of problems(after)) flag(`state · ${problem}`, at)
  ok("the seats changed", isDeepStrictEqual(before.seats, after.seats))
  ok("the options changed", isDeepStrictEqual(before.options, after.options))

  // who the game waits for
  const target = n === 2 ? 2 : 4
  const over = after.won.some((won) => won >= target)
  const between = !over && after.finishers.length === (n === 2 ? 1 : 2)
  const expectedWaiting = over ? [] : between ? [after.seats[after.finishers[0]!]!] : [after.seats[after.turn.seat]!]
  ok("the game does not wait for whom the rulebook says", isDeepStrictEqual(waitingPlayers(GAME, after), expectedWaiting), () => JSON.stringify(waitingPlayers(GAME, after)))
  ok("isOver is not the rulebook's end", GAME.isOver(after) === over)
  tally.phases.add(over ? "over" : between ? "between" : "turn")

  if (action.type === "deal") {
    // a new round: every card of the table dealt, the same number to each, the tokens kept, the star holder first
    const dealt = after.hands.flat().map((id) => cardOf(after.ids, id))
    ok("a deal does not deal every card of the table", isDeepStrictEqual([...dealt].sort((a, b) => a - b), cardsInPlay(n)))
    ok("a deal gives the players different numbers of cards", new Set(after.hands.map((hand) => hand.length)).size === 1)
    ok("a deal leaves cards on the table or in the discard pile", after.discard.length === 0 && after.areas.flat().every((set) => set.length === 0))
    ok("a deal changes the tokens", isDeepStrictEqual(before.won, after.won))
    ok("a deal is not the next round", after.round === before.round + 1 && after.finishers.length === 0)
    const star = after.ids[CATALOGUE.indexOf(STAR)]!
    ok("the player who holds the star card does not begin", after.hands[after.turn.seat]!.includes(star) && after.turn.area === (n === 2 ? 1 : 0))
    ok("a deal changes ids", isDeepStrictEqual(before.ids, after.ids))
    return
  }

  const { seat, area } = before.turn
  const by = before.seats[seat]!
  const hand = before.hands[seat]!
  ok("the action is not the player's of the turn", action.playerId === by)
  let kept = [...hand]
  let gained: number[] = []
  /** What lies at each place once the action is done, before the turn passes: the sets of before, less what left, plus what came. */
  const lying = before.areas.map((areas) => areas.map((set) => [...set]))
  const lyingAt = (place: Place) => lying[place.seat]![place.area]!

  /** A set of `size` cards and value `v` comes to lie at `place`: the set of its size elsewhere must be lower, and leaves the table as the rulebook says (pp. 1–2). */
  const meets = (place: Place, size: number, v: number) => {
    const rival = placesOf(before).find((other) => !(other.seat === place.seat && other.area === place.area) && lyingAt(other).length === size)
    const beaten = eventsOf(events, "beaten")[0]
    if (rival === undefined) return ok("a set that met no set beat one", beaten === undefined)
    const old = lyingAt(rival)
    ok("a set beats a set that is not lower", value(before, old[0]!) < v, () => `${v} against ${value(before, old[0]!)}`)
    ok("a beaten set is not said", beaten !== undefined && beaten.owner === before.seats[rival.seat] && beaten.area === rival.area)
    lying[rival.seat]![rival.area] = []
    if (before.finishers.includes(rival.seat)) {
      tally.lingering++
      tally.beatenTo.add("discard")
      ok("the beaten set of a player out of cards is not discarded", old.every((id) => after.discard.includes(id)) && beaten?.to === "discard")
      return
    }
    tally.beatenTo.add("hand")
    const fresh = beaten?.fresh ?? []
    ok("a beaten set does not go back into its owner's hand", beaten?.to === "hand" && fresh.length === old.length && fresh.every((id) => after.hands[rival.seat]!.includes(id)))
    ok("the cards of a beaten set are not rotated as they go back", fresh.every((id, i) => nameOf(after, id) === flipped(nameOf(before, old[i]!))))
    ok("the old ids of a beaten set stay in the state", old.every((id) => !after.ids.includes(id)))
    if (rival.seat === seat) {
      tally.ownBeats++
      gained = fresh
    }
  }

  // what each action does to the hand and the table
  if (action.type === "rotate") {
    ok("a rotated hand is not the same cards", isDeepStrictEqual(after.hands[seat], hand))
    for (const id of hand) ok("a card of a rotated hand did not turn", nameOf(after, id) === flipped(nameOf(before, id)), () => nameOf(before, id))
  }
  if (action.type === "play") {
    const cards = action.cards
    const v = value(before, cards[0]!)
    ok("a set mixes values", cards.every((id) => value(before, id) === v))
    ok("a set is not from the hand", cards.every((id) => hand.includes(id)))
    kept = hand.filter((id) => !cards.includes(id))
    ok("the set does not lie in the area of the turn", isDeepStrictEqual(setAt(after, { seat, area }), cards))
    meets({ seat, area }, cards.length, v)
    lyingAt({ seat, area }).push(...cards)
  }
  if (action.type === "add") {
    const place = { seat: before.seats.indexOf(action.target), area: action.area ?? 0 }
    const set = lyingAt(place)
    const v = value(before, set[0]!)
    ok("a card is added to the player's own set", place.seat !== seat)
    ok("a card added has another value than the set", value(before, action.card) === v)
    ok("a card added is not from the hand", hand.includes(action.card))
    kept = hand.filter((id) => id !== action.card)
    if (before.finishers.includes(place.seat)) tally.finishersTargeted++
    meets(place, set.length + 1, v)
    lyingAt(place).push(action.card)
  }
  if (action.type === "take") {
    const place = { seat: before.seats.indexOf(action.target), area: action.area ?? 0 }
    const set = lyingAt(place)
    ok("a set taken is not an opponent's", place.seat !== seat && set.length > 0)
    const taken = eventsOf(events, "take")[0]
    const fresh = taken?.fresh ?? []
    ok("the cards taken do not go into the taker's hand", fresh.length === set.length && fresh.every((id) => after.hands[seat]!.includes(id)))
    ok("the cards taken are not rotated as they go in (the golden rule)", fresh.every((id, i) => nameOf(after, id) === flipped(nameOf(before, set[i]!))))
    ok("the old ids of a set taken stay in the state", set.every((id) => !after.ids.includes(id)))
    ok("a set taken stays on the table", setAt(after, place).length === 0)
    if (before.finishers.includes(place.seat)) tally.finishersTargeted++
    lying[place.seat]![place.area] = []
    gained = fresh
  }

  // only the cards that went from the table into a hand changed ids
  const fresh = [...eventsOf(events, "beaten"), ...eventsOf(events, "take")].reduce((sum, event) => sum + (event.fresh?.length ?? 0), 0)
  ok("ids changed that went into no hand", before.ids.filter((id) => !after.ids.includes(id)).length === fresh)

  // the hand once the action is done, and whether its player played their last cards (p. 2; the FAQ: the hand is judged once the action is done)
  const handAfter = [...kept, ...gained]
  ok("the hand of the player of the turn is not what the action left", isDeepStrictEqual([...after.hands[seat]!].sort(), [...handAfter].sort()))
  const finished = handAfter.length === 0
  ok("a player who played their last cards did not finish, or one who holds cards did", finished === (after.finishers.length === before.finishers.length + 1 && after.finishers.at(-1) === seat))
  if (finished) {
    const place = before.finishers.length + 1
    const won = n === 2 ? 1 : place === 1 ? 2 : 1
    ok("a finisher did not win what the rulebook gives", after.won[seat] === before.won[seat]! + won, () => `${before.won[seat]} → ${after.won[seat]}`)
    ok("only A and B play the last cards of a hand", action.type === "play" || action.type === "add")
  } else {
    ok("the tokens changed without a finisher", isDeepStrictEqual(before.won, after.won))
    ok("the round changed without a finisher", after.round === before.round && after.finishers.length === before.finishers.length)
  }

  // the turn passes, and the sets it passes go to the discard pile: the one of the next turn as it begins, and at three to five players those of the players out of cards it goes by
  if (!over && !between) {
    const next = nextTurn(after, before.turn, after.finishers)
    ok("the turn does not pass as the rulebook says", isDeepStrictEqual(after.turn, next), () => `${JSON.stringify(after.turn)} instead of ${JSON.stringify(next)}`)
    const passed = n === 2 ? [] : Array.from({ length: (next.seat - seat - 1 + n) % n }, (_, i) => ({ seat: (seat + 1 + i) % n, area: 0 }))
    for (const place of [...passed, next]) {
      ok("a set the turn passes is not discarded", lyingAt(place).every((id) => after.discard.includes(id)) && setAt(after, place).length === 0, () => JSON.stringify(place))
    }
  } else {
    // nobody plays on: every set lies where the action left it
    for (const place of placesOf(after)) ok("a set moved after the last move of a round", isDeepStrictEqual(setAt(after, place), lyingAt(place)), () => JSON.stringify(place))
  }
  if (kinds.includes("over")) ok("over without the game being over", GAME.isOver(after) && isDeepStrictEqual(eventsOf(events, "over")[0]!.winners, viewOf(after, null).results?.winners))
  else ok("the game is over without saying so", !GAME.isOver(after))
  if (between) ok("the end of a round is not said", isDeepStrictEqual(eventsOf(events, "end")[0]?.finishers, after.finishers.map((s) => after.seats[s])))
}

// --- Views of a move

/** No viewer sees a card of another hand, and every viewer sees the same table but for `me`. */
function checkViews(at: string, state: State): void {
  const reference = viewOf(state, null)
  for (const viewer of [null, "stranger", ...state.seats]) {
    const view = viewOf(state, viewer)
    const text = JSON.stringify(view)
    state.seats.forEach((id, seat) => {
      if (id === viewer) return
      for (const card of state.hands[seat]!) if (new RegExp(`(^|[^0-9])${card}([^0-9]|$)`).test(text)) flag("a view shows the id of a card of another hand", `${at} to ${String(viewer)}`)
    })
    if (!isDeepStrictEqual({ ...view, me: null }, reference)) flag("views differ by more than `me`", `${at} to ${String(viewer)}`)
  }
}

// --- Whole games

type Plan = { players: number; seed: number; appetite: number; absent: number }

const states: Record<string, State[]> = {}
const offered: Record<string, number> = {}
const sampler = createRng(seedOf(7))
const PER_PHASE = 16

/** Keeps a few states of each phase and table size, drawn evenly from everything offered (reservoir sampling), for the passes that start from one. */
function offer(state: State): void {
  const kind = `${state.seats.length}:${GAME.isOver(state) ? "over" : state.finishers.length === (state.seats.length === 2 ? 1 : 2) ? "between" : "turn"}`
  const count = (offered[kind] ?? 0) + 1
  offered[kind] = count
  const kept = (states[kind] ??= [])
  if (kept.length < PER_PHASE) kept.push(structuredClone(state))
  else {
    const slot = Math.floor(sampler() * count)
    if (slot < PER_PHASE) kept[slot] = structuredClone(state)
  }
}

/** A table whose players play a set with probability `appetite` when they can, and where a player is away `absent` of the time. */
function play(plan: Plan): State {
  const start = newState(plan.players, plan.seed)
  offer(start)
  tally.games++
  tally.players.add(plan.players)
  const label = `game ${plan.seed} (${plan.players} players)`
  // the driver is the kit's (`simulate`): it plays for the players who are away, replays each move on a stored copy and says what is wrong whatever the game; this file checks the rules after every move
  const run = simulate<State, Action, DnupEvent>(GAME, {
    state: start,
    seed: plan.seed,
    label,
    away: plan.absent,
    randomAction: (state, rng) => randomAction(state, rng, plan.appetite),
    onMove: ({ at, before, by, after, events, how, action: sent }) => {
      let action = sent
      if (how === "playedFor") {
        // what the takeover played, read from what it said: the move is checked as the action a player would have sent
        const played = events[0]
        if (played?.kind === "play") action = { type: "play", playerId: by, cards: played.cards.map((card) => card.id) }
        else if (played?.kind === "add") action = { type: "add", playerId: by, card: played.card.id, target: played.target, area: played.area }
        else if (played?.kind === "round") action = { type: "deal", playerId: by }
        else action = { type: "rotate", playerId: by }
        tally.fallbacks++
        // purity: the move gives the same result twice
      } else if (action && !isDeepStrictEqual(step(before, action).state, after)) flag("a move is not deterministic", at)
      tally.moves++
      checkMove({ at, before, action: action!, after, events })
      if (tally.moves % 7 === 0) checkViews(at, after)
      offer(after)
    },
  })
  for (const problem of run.problems) flag(problem.replace(/^.*?: /, ""), label)
  return run.state
}

/**
 * The tables: 2 to 5 players, players who play a set at every chance and players who rotate their hand often, with and without absent players. The size runs
 * fastest and the kind of table once per round of sizes, so every size meets every kind of table (four times each).
 */
const SIZES = 4
const KINDS = 4
const PLANS: Plan[] = Array.from({ length: SIZES * KINDS * 4 }, (_, i) => ({
  players: 2 + (i % SIZES),
  seed: seedOf(300 + i),
  appetite: [0.9, 0.6, 0.75, 1][Math.floor(i / SIZES) % KINDS]!,
  absent: [0, 0, 0.35, 0][Math.floor(i / SIZES) % KINDS]!,
}))

const finished: State[] = []

beforeAll(() => {
  for (const plan of PLANS) finished.push(play(plan))
}, 120_000)

const everySample = (): State[] => Object.values(states).flat()

describe("whole games, checked move by move", () => {
  it("played the tables: 2 to 5 players, with absent players", () => {
    expect(tally.games).toBe(PLANS.length)
    expect([...tally.players].sort((a, b) => a - b)).toEqual([2, 3, 4, 5])
    expect(tally.moves).toBeGreaterThan(3000)
    expect(tally.fallbacks).toBeGreaterThan(200)
    expect(finished.every((state) => GAME.isOver(state))).toBe(true)
  })

  it("went through everything the game has: every phase, every kind of event, a set beaten back into a hand and into the discard pile, a player's own set at two players, the set of a player out of cards reached", () => {
    expect([...tally.phases].sort()).toEqual(["between", "over", "turn"])
    for (const kind of ["round", "discard", "play", "add", "take", "rotate", "beaten", "finish", "end", "over"]) expect(tally.kinds.get(kind) ?? 0, `${kind} events`).toBeGreaterThan(0)
    expect([...tally.beatenTo].sort()).toEqual(["discard", "hand"])
    expect(tally.ownBeats).toBeGreaterThan(0)
    expect(tally.lingering).toBeGreaterThan(0)
    expect(tally.finishersTargeted).toBeGreaterThan(0)
  })

  it("keeps the rules of the rulebook on every move", () => {
    expect(report()).toEqual([])
  })
})

describe("what the view offers", () => {
  it("is accepted: every set of every size the player of the turn is offered", () => {
    let tried = 0
    for (const sample of everySample()) {
      const { phase } = viewOf(sample, null)
      if (phase.kind !== "turn") continue
      const { me } = viewOf(sample, phase.player)
      for (const { value: v, sizes } of me!.moves!.play) {
        for (const size of sizes) {
          tried++
          const cards = me!.hand.filter((face) => face.value === v).slice(-size).map((face) => face.id)
          try {
            step(sample, { type: "play", playerId: phase.player, cards })
          } catch (error) {
            flag("offer · a set the view offers is refused", `${v} ×${size}: ${String(error)}`)
          }
        }
      }
      for (const { target, area, cards } of me!.moves!.add) {
        for (const card of cards) {
          tried++
          try {
            step(sample, { type: "add", playerId: phase.player, card, target, area })
          } catch (error) {
            flag("offer · a card the view offers to add is refused", `${target} ${area}: ${String(error)}`)
          }
        }
      }
      for (const { target, area } of me!.moves!.take) {
        tried++
        try {
          step(sample, { type: "take", playerId: phase.player, target, area })
        } catch (error) {
          flag("offer · a set the view offers to take is refused", `${target} ${area}: ${String(error)}`)
        }
      }
      // and nothing it leaves out is accepted: a size it does not offer for a value of the hand, a card it does not offer for a set of an opponent
      for (const [seat, areas] of sample.areas.entries()) {
        for (const [area, set] of areas.entries()) {
          if (set.length === 0) continue
          const target = sample.seats[seat]!
          const offeredCards = me!.moves!.add.find((entry) => entry.target === target && entry.area === area)?.cards ?? []
          for (const face of me!.hand) {
            if (offeredCards.includes(face.id)) continue
            try {
              step(sample, { type: "add", playerId: phase.player, card: face.id, target, area })
              flag("offer · a card the view does not offer to add is accepted", `${face.value} to ${target} ${area}`)
            } catch {
              // refused, as it must be
            }
          }
          const offeredTake = me!.moves!.take.some((entry) => entry.target === target && entry.area === area)
          if (offeredTake !== (target !== phase.player)) flag("offer · the sets the view offers to take are not every set of an opponent", `${target} ${area}`)
        }
      }
      for (const face of me!.hand) {
        const offeredSizes = me!.moves!.play.find((entry) => entry.value === face.value)?.sizes ?? []
        const held = me!.hand.filter((other) => other.value === face.value)
        for (let size = 1; size <= held.length; size++) {
          if (offeredSizes.includes(size)) continue
          try {
            step(sample, { type: "play", playerId: phase.player, cards: held.slice(0, size).map((other) => other.id) })
            flag("offer · a set the view leaves out is accepted", `${face.value} ×${size}`)
          } catch {
            // refused, as it must be
          }
        }
      }
    }
    expect(tried).toBeGreaterThan(100)
    expect(report("offer · ")).toEqual([])
  })
})

// --- Junk

/** An action that no player would send: wrong types, other players, missing fields. */
function junk(state: State, rng: Rng): unknown {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!
  const players = [...state.seats, "stranger", "", "__proto__", "constructor"]
  const types = [...CLIENT_ACTIONS, "fold", "", "toString", "__proto__", 7, null, undefined]
  const anyCard = () => pick([...state.hands.flat(), ...state.discard, ...state.areas.flat(2), -1, 1.5, 2 ** 40, "3", null])
  const action: Record<string, unknown> = {}
  if (rng() < 0.9) action.type = pick(types)
  if (rng() < 0.9) action.playerId = pick([...players, 3, null, undefined])
  if (rng() < 0.7) action.cards = pick([[], [anyCard()], [anyCard(), anyCard()], "1,2", null, {}, [[1]]])
  if (rng() < 0.3) action.card = anyCard()
  if (rng() < 0.5) action.target = pick([...state.seats, "stranger", "", 3, null, ["ana"]])
  if (rng() < 0.4) action.area = pick([0, 1, 2, -1, 0.5, "1", null])
  return rng() < 0.05 ? pick([null, undefined, "play", 7, [], () => 1]) : action
}

describe("junk actions", () => {
  it("are refused with a code of the game, or else leave a sound state; the state is never touched", () => {
    const rng = createRng(seedOf(8))
    let refused = 0
    const samples = everySample()
    expect(samples.length).toBeGreaterThan(30)
    for (const sample of samples) {
      const frozen = deepFreeze(structuredClone(sample))
      for (let i = 0; i < 120; i++) {
        const action = junk(frozen, rng)
        try {
          const next = step(frozen, action as never).state
          for (const problem of problems(next)) flag(`junk · a junk action left a bad state: ${problem}`, JSON.stringify(action))
        } catch (error) {
          refused++
          if (!isEngineError(error)) flag("junk · a junk action threw something that is not an EngineError", `${JSON.stringify(action)} → ${String(error)}`)
          else if (!(DNUP_ERROR_CODES as readonly string[]).includes(error.code)) flag("junk · a junk action was refused with a code the game does not list", `${JSON.stringify(action)} → ${error.code}`)
        }
      }
      if (!isDeepStrictEqual(frozen, sample)) flag("junk · a junk action changed the state it was given", "")
    }
    expect(refused).toBeGreaterThan(3000)
    expect(report("junk · ")).toEqual([])
  }, 120_000)
})

describe("the takeover", () => {
  it("plays for each player the game waits for, and for nobody else", () => {
    let played = 0
    let refused = 0
    for (const sample of everySample()) {
      const waiting = waitingPlayers(GAME, sample)
      for (const id of waiting) {
        let next: State
        try {
          next = playFor(GAME, sample, id)
        } catch (error) {
          flag("takeover · the takeover cannot play for a player the game waits for", `${id}: ${String(error)}`)
          continue
        }
        played++
        for (const problem of problems(next)) flag(`takeover · ${problem}`, id)
        if (isDeepStrictEqual(next, sample)) flag("takeover · the takeover changed nothing", id)
        if (!isDeepStrictEqual(GAME.autoPlayFor!(sample, id), next)) flag("takeover · autoPlayFor is not what playFor does", id)
      }
      for (const id of [...sample.seats.filter((seat) => !waiting.includes(seat)), "stranger", "", "__proto__"]) {
        refused++
        for (const [name, attempt] of [
          ["playFor", () => playFor(GAME, sample, id)],
          ["autoPlayFor", () => GAME.autoPlayFor!(sample, id)],
        ] as const) {
          try {
            attempt()
            flag(`takeover · ${name} played for somebody the game does not wait for`, id)
          } catch (error) {
            if (!isEngineError(error) || error.code !== "NOT_WAITING") flag(`takeover · ${name} does not refuse a player the game does not wait for with NOT_WAITING`, `${id}: ${String(error)}`)
          }
        }
      }
    }
    expect(played).toBeGreaterThan(30)
    expect(refused).toBeGreaterThan(100)
    expect(report("takeover · ")).toEqual([])
  })
})

describe("whole games on the server's clock", () => {
  it("plays every table size to the end: a round that ends rests, and the clock deals the next one", () => {
    let rests = 0
    for (let n = 2; n <= 5; n++) {
      const wrong: string[] = []
      const run = simulate<State, Action, DnupEvent>(GAME, {
        state: newState(n, seedOf(700 + n)),
        seed: 700 + n,
        label: `${n} players on the clock`,
        away: 1 / 4,
        clock: { start: 1_700_000_000_000, perMove: 1500 },
        randomAction: (state, rng) => randomAction(state, rng),
        onMove: (move) => {
          for (const problem of problems(move.after)) wrong.push(`${move.at}: ${problem}`)
          // a round is never dealt by a player once the clock runs: only the clock ends the rest
          if (move.how !== "deadline" && move.action?.type === "deal") wrong.push(`${move.at}: a player dealt a round on the clock`)
        },
      })
      expect(run.problems).toEqual([])
      expect(wrong.slice(0, 3)).toEqual([])
      expect(run.over).toBe(true)
      rests += run.deadlines
    }
    expect(rests).toBeGreaterThan(0)
  }, 120_000)
})

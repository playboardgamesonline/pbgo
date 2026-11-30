import { isDeepStrictEqual } from "node:util"
import { type Rng, cardOf, createRng, isEngineError, playFor, waitingPlayers } from "@pbgo/engine-kit"
import { deepFreeze, reorderKeys } from "@pbgo/engine-kit/testing"
import { beforeAll, describe, expect, it } from "vitest"
import { step } from "./actions"
import { autoPlay } from "./autoplay"
import { CARDS, CATALOGUE, STAR, cardsInPlay } from "./catalogue"
import { GAME } from "./game"
import { close, open } from "./machine"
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

const tally = { games: 0, moves: 0, fallbacks: 0, kinds: new Map<string, number>(), phases: new Set<string>(), players: new Set<number>(), beatenTo: new Set<string>(), ownBeats: 0, lingering: 0 }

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
  let left = [...hand]
  let returned: number[] = []

  // what each action does to the hand and the table
  if (action.type === "rotate") {
    ok("a rotated hand is not the same cards", isDeepStrictEqual(after.hands[seat], hand) || after.finishers.includes(seat))
    for (const id of hand) ok("a card of a rotated hand did not turn", nameOf(after, id) === flipped(nameOf(before, id)), () => nameOf(before, id))
    ok("a rotation changes ids", isDeepStrictEqual(before.ids, after.ids))
  }
  if (action.type === "play") {
    const cards = action.cards
    const v = value(before, cards[0]!)
    ok("a set mixes values", cards.every((id) => value(before, id) === v))
    ok("a set is not from the hand", cards.every((id) => hand.includes(id)))
    left = hand.filter((id) => !cards.includes(id))
    ok("the set does not lie in the area of the turn", isDeepStrictEqual(setAt(after, { seat, area }), cards))
    // the set of its size on the table before, other than the area of the turn (discarded as the turn began)
    const rival = placesOf(before).find((place) => !(place.seat === seat && place.area === area) && setAt(before, place).length === cards.length)
    if (rival !== undefined) {
      const old = setAt(before, rival)
      ok("a set beats a set that is not lower", value(before, old[0]!) < v, () => `${v} against ${value(before, old[0]!)}`)
      const beaten = eventsOf(events, "beaten")[0]
      ok("a beaten set is not said", beaten !== undefined && beaten.owner === before.seats[rival.seat] && beaten.area === rival.area)
      if (before.finishers.includes(rival.seat)) {
        tally.lingering++
        tally.beatenTo.add("discard")
        ok("the beaten set of a player out of cards is not discarded", old.every((id) => after.discard.includes(id)) && beaten?.to === "discard")
      } else {
        tally.beatenTo.add("hand")
        const fresh = beaten?.fresh ?? []
        ok("a beaten set does not go back into its owner's hand", beaten?.to === "hand" && fresh.length === old.length && fresh.every((id) => after.hands[rival.seat]!.includes(id)))
        ok("the cards of a beaten set are not rotated as they go back", fresh.every((id, i) => nameOf(after, id) === flipped(nameOf(before, old[i]!))))
        ok("the old ids of a beaten set stay in the state", old.every((id) => !after.ids.includes(id)))
        if (rival.seat === seat) {
          tally.ownBeats++
          returned = fresh
        }
      }
    } else ok("a set that met no set beat one", eventsOf(events, "beaten").length === 0)
    // only the cards that went from the table into a hand changed ids
    const changed = before.ids.filter((id) => !after.ids.includes(id)).length
    ok("ids changed that went into no hand", changed === eventsOf(events, "beaten").reduce((sum, event) => sum + (event.fresh?.length ?? 0), 0))
  }

  // the hand once the action is done, and whether its player played their last cards (p. 2; the FAQ: the hand is judged once the action is done)
  const handAfter = [...left, ...returned]
  ok("the hand of the player of the turn is not what the action left", isDeepStrictEqual([...after.hands[seat]!].sort(), [...handAfter].sort()))
  const finished = handAfter.length === 0
  ok("a player who played their last cards did not finish, or one who holds cards did", finished === (after.finishers.length === before.finishers.length + 1 && after.finishers.at(-1) === seat))
  if (finished) {
    const place = before.finishers.length + 1
    const won = n === 2 ? 1 : place === 1 ? 2 : 1
    ok("a finisher did not win what the rulebook gives", after.won[seat] === before.won[seat]! + won, () => `${before.won[seat]} → ${after.won[seat]}`)
  } else ok("the tokens changed without a finisher", isDeepStrictEqual(before.won, after.won))
  if (!finished) ok("the round changed without a finisher", after.round === before.round && after.finishers.length === before.finishers.length)

  // the turn passes, and the set of the next turn is discarded as it begins
  if (!over && !between) {
    const next = nextTurn(after, before.turn, after.finishers)
    ok("the turn does not pass as the rulebook says", isDeepStrictEqual(after.turn, next), () => `${JSON.stringify(after.turn)} instead of ${JSON.stringify(next)}`)
    const waitingSet = setAt(before, next).filter((id) => !eventsOf(events, "beaten").some((event) => event.cards.some((card) => card.id === id)))
    ok("the set of the turn was not discarded as it began", waitingSet.every((id) => after.discard.includes(id)))
    // at three to five players, a finisher passed on the way loses their set to the discard pile
    if (n > 2) {
      for (let s = (seat + 1) % n; s !== next.seat; s = (s + 1) % n) ok("the set of a finisher passed by the turn stays", setAt(after, { seat: s, area: 0 }).length === 0)
    }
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
  const rng: Rng = createRng(plan.seed)
  let state = deepFreeze(newState(plan.players, plan.seed))
  offer(state)
  tally.games++
  tally.players.add(plan.players)
  for (let i = 0; i < 20_000 && !GAME.isOver(state); i++) {
    const at = `game ${plan.seed} (${plan.players} players) move ${i}`
    const [who] = waitingPlayers(GAME, state)
    const absent = rng() < plan.absent
    let action: Action
    let result
    try {
      if (absent) {
        // the takeover plays one step for the player: what `GAME.autoPlayFor` does, with the events it would have said
        const ctx = open(state)
        autoPlay(ctx, who!)
        result = close(ctx)
        const played = result.events[0]?.event
        action =
          played?.kind === "play" && played.by === who ? { type: "play", playerId: who!, cards: played.cards.map((card) => card.id) } : played?.kind === "round" ? { type: "deal", playerId: who! } : { type: "rotate", playerId: who! }
        if (!isDeepStrictEqual(playFor(GAME, state, who!), result.state)) flag("playFor differs from autoPlayFor", at)
        tally.fallbacks++
      } else {
        action = randomAction(state, rng, plan.appetite)
        result = step(state, action)
        // purity: the move gives the same result twice, and from a copy that Postgres gave back in another key order
        if (!isDeepStrictEqual(step(state, action).state, result.state)) flag("a move is not deterministic", at)
        if (!isDeepStrictEqual(step(reorderKeys(state), action).state, result.state)) flag("a move depends on the order of the keys of the state", at)
      }
    } catch (error) {
      flag("a legal move was refused", `${at}: ${String(error)}`)
      return state
    }
    tally.moves++
    checkMove({ at, before: state, action, after: result.state, events: result.events.map(({ event }) => event) })
    if (tally.moves % 7 === 0) checkViews(at, result.state)
    state = deepFreeze(result.state)
    offer(state)
  }
  if (!GAME.isOver(state)) flag("a game did not end", `game ${plan.seed}`)
  return state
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

  it("went through everything the game has: every phase, every kind of event, a set beaten back into a hand and into the discard pile, a player's own set at two players", () => {
    expect([...tally.phases].sort()).toEqual(["between", "over", "turn"])
    for (const kind of ["round", "discard", "play", "rotate", "beaten", "finish", "end", "over"]) expect(tally.kinds.get(kind) ?? 0, `${kind} events`).toBeGreaterThan(0)
    expect([...tally.beatenTo].sort()).toEqual(["discard", "hand"])
    expect(tally.ownBeats).toBeGreaterThan(0)
    expect(tally.lingering).toBeGreaterThan(0)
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
      // and nothing it leaves out is accepted: a size it does not offer for a value of the hand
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
  const types = [...CLIENT_ACTIONS, "take", "add", "fold", "", "toString", "__proto__", 7, null, undefined]
  const anyCard = () => pick([...state.hands.flat(), ...state.discard, ...state.areas.flat(2), -1, 1.5, 2 ** 40, "3", null])
  const action: Record<string, unknown> = {}
  if (rng() < 0.9) action.type = pick(types)
  if (rng() < 0.9) action.playerId = pick([...players, 3, null, undefined])
  if (rng() < 0.7) action.cards = pick([[], [anyCard()], [anyCard(), anyCard()], "1,2", null, {}, [[1]]])
  if (rng() < 0.3) action.card = anyCard()
  if (rng() < 0.3) action.target = pick([...state.seats, "stranger", 3, null])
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
  })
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

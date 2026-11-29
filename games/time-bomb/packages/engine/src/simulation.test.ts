import { isDeepStrictEqual } from "node:util"
import { type Rng, createRng, isEngineError, playFor, viewLog, waitingPlayers } from "@pbgo/engine-kit"
import { deepFreeze, reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import type { TeamKey, WireKey } from "./catalogue"
import { GAME } from "./game"
import { holder, kindOf, newState, problems, randomAction, seedOf, teamOfId, teams, viewOf } from "./test-utils"
import { type Action, CLIENT_ACTIONS, type State, TIME_BOMB_ERROR_CODES, type TimeBombEvent, type TimeBombLogEntry } from "./types"

/**
 * Whole games, played at random and checked after every move.
 *
 * Tables of 4 to 8 players play to the end. Some players are away a third of the time, so that the takeover plays for them. After each accepted move this file checks what must hold whatever the cards
 * are: that no card is lost, that the move did what the booklet says (written again here, from the kinds of the wires and the teams of the roles, as a small model of the rules that is not the engine's),
 * that the wire cutters go to the player whose wire was cut, that a round ends after one cut for each player and deals the wires still face down again, one fewer each, that the game ends when the
 * booklet says and is won by the team the booklet says, that a stored copy of the state replays the move, and that no view and no line of the log shows a hidden card.
 */

const found = new Map<string, { count: number; examples: string[] }>()
function flag(name: string, detail: string): void {
  const bucket = found.get(name) ?? { count: 0, examples: [] }
  bucket.count++
  if (bucket.examples.length < 3) bucket.examples.push(detail)
  found.set(name, bucket)
}
const report = (): string[] => [...found].map(([name, { count, examples }]) => `${name} ×${count}: ${examples.join(" | ")}`)

// --- The booklet, written again from the kinds of the wires

/** As many defusing wires as players (p. 9), four rounds at the most (p. 10), five wire cards each in the first round and one fewer in each new one (pp. 9, 11). */
const defusingAt = (n: number) => n
const LAST_ROUND = 4
const wiresInRound = (round: number) => 6 - round

/** How the booklet ends a game after `cuts` (p. 12): the bomb, every defusing wire found, or the fourth round over. */
function bookletEnd(kinds: readonly WireKey[], n: number): { winner: TeamKey; how: "exploded" | "defused" | "time" } | null {
  if (kinds.includes("bomb")) return { winner: "moriarty", how: "exploded" }
  if (kinds.filter((kind) => kind === "defusing").length === defusingAt(n)) return { winner: "sherlock", how: "defused" }
  return kinds.length === LAST_ROUND * n ? { winner: "moriarty", how: "time" } : null
}

const faceDownIds = (state: State) => state.wires.flat().filter((id): id is number => id !== null)
const sortedKinds = (state: State, ids: readonly number[]) => ids.map((id) => kindOf(state, id)).sort()

/** What a viewer must not be shown, as `view.test.ts` has it: every face-down wire, every role but their own, the card set aside and the box; at the end, only the box. */
function hiddenFrom(state: State, viewer: string | null): number[] {
  const faceDown = faceDownIds(state)
  const aside = state.aside === null ? [] : [state.aside]
  const used = new Set<number>([...state.roles, ...aside, ...faceDown, ...state.cuts.map((cut) => cut.wire)])
  const box = [...state.roleIds, ...state.wireIds].filter((id) => !used.has(id))
  if (GAME.isOver(state)) return box
  return [...box, ...faceDown, ...state.roles.filter((_, seat) => state.seats[seat] !== viewer), ...aside]
}

const mentions = (json: string, id: number) => new RegExp(`(^|[^0-9])${id}([^0-9]|$)`).test(json)

const tally = {
  games: 0,
  moves: 0,
  safe: 0,
  defusing: 0,
  bombs: 0,
  rounds: 0,
  fourthRounds: 0,
  defused: 0,
  exploded: 0,
  time: 0,
  emptied: 0,
  emptyHolders: 0,
  cutBack: 0,
  sizes: new Set<number>(),
}

type Move = { at: string; before: State; action: Action | null; after: State; entries: readonly TimeBombLogEntry[] }

function checkMove({ at, before, action, after, entries }: Move): void {
  const ok = (name: string, condition: boolean, more?: () => string) => {
    if (!condition) flag(name, `${at} ${action === null ? "(played for)" : JSON.stringify(action)}${more ? ` — ${more()}` : ""}`)
  }
  const n = before.seats.length
  const events: TimeBombEvent[] = entries.map((entry) => entry.event)
  const kinds = events.map((event) => event.kind)
  tally.moves++

  for (const problem of problems(after)) flag(`state · ${problem}`, at)
  ok("the ids changed", isDeepStrictEqual([before.roleIds, before.wireIds], [after.roleIds, after.wireIds]))
  ok("the seats, the roles, the card set aside or the first player changed", isDeepStrictEqual([before.seats, before.roles, before.aside, before.first], [after.seats, after.roles, after.aside, after.first]))
  if (GAME.isOver(before)) flag("a move was played in a game that was over", at)

  // the cut (p. 10): the holder of the wire cutters cuts a face-down wire of another player, which turns face up in the middle
  const cut = events[0]
  if (cut?.kind !== "cut") return flag("a move did not start with a cut", at)
  const by = holder(before)
  const from = before.seats.indexOf(cut.from)
  ok("the cut was not made by the holder of the wire cutters", cut.by === by)
  ok("a player cut one of their own wires", cut.from !== by && from >= 0)
  const wire = before.wires[from]?.[cut.position]
  ok("the wire cut was not a face-down wire of that place", wire !== null && wire !== undefined && wire === cut.wire.id && kindOf(before, wire) === cut.wire.type)
  if (action !== null) ok("the cut is not the one asked for", action.target === cut.from && action.position === cut.position)
  ok("the wire cut is not the last one in the middle of the table", isDeepStrictEqual(after.cuts, [...before.cuts, { seat: from, wire }]))
  tally[cut.wire.type === "bomb" ? "bombs" : cut.wire.type]++
  if (before.cuts.at(-1) !== undefined && before.cuts.length >= 2 && before.cuts.at(-2)!.seat === from) tally.cutBack++
  if (faceDownIds(before).length > 0 && before.wires[before.seats.indexOf(by)]!.every((id) => id === null)) tally.emptyHolders++

  // the wire cutters go to the player whose wire was cut (p. 11)
  const end = bookletEnd(after.cuts.map((one) => kindOf(after, one.wire)), n)
  ok("the wire cutters did not go to the player whose wire was cut", holder(after) === cut.from)
  ok("the game is over and the booklet says it is not, or the other way round", GAME.isOver(after) === (end !== null), () => JSON.stringify(end))
  ok("waitingFor is not the holder of the wire cutters", isDeepStrictEqual(waitingPlayers(GAME, after), end === null ? [cut.from] : []))

  if (end !== null) {
    // the end (p. 12): the team the booklet says, every one of its players, and everything turned face up
    tally[end.how]++
    const view = viewOf(after, null)
    ok("the game did not end the way the booklet says", isDeepStrictEqual(view.phase, { kind: "over", ...end }), () => JSON.stringify(view.phase))
    const winners = after.seats.filter((_, seat) => teams(after)[seat] === end.winner)
    ok("the winners are not the players of the winning team", isDeepStrictEqual(view.results?.winners, winners))
    for (const row of view.results?.players ?? []) ok("a rank is not the booklet's: the winning team first, no places", row.rank === (winners.includes(row.playerId) ? 1 : 1 + winners.length))
    ok("the end did not reveal everything, then name the winners", isDeepStrictEqual(kinds, ["cut", "reveal", "over"]))
    ok("the end revealed a role that was not there", view.players.every((player, seat) => player.role?.id === after.roles[seat]))
    ok("the rows changed with the cut that ended the game", isDeepStrictEqual(after.wires, before.wires.map((row, seat) => row.map((id, place) => (seat === from && place === cut.position ? null : id)))))
  } else if (after.cuts.length % n === 0) {
    // the end of a round (p. 11): the wires still face down are dealt again, the same number to each player, one fewer than the round before
    tally.rounds++
    const round = after.cuts.length / n + 1
    if (round === LAST_ROUND) tally.fourthRounds++
    ok("a new round does not deal one wire fewer to each player", after.wires.every((row) => row.length === wiresInRound(round) && row.every((id) => id !== null)), () => JSON.stringify(after.wires.map((row) => row.length)))
    const left = faceDownIds(before).filter((id) => id !== wire)
    ok("a new round did not deal the wires that were face down, and only them", isDeepStrictEqual([...faceDownIds(after)].sort(), [...left].sort()))
    ok("a new round did not keep the kinds of the wires face down", isDeepStrictEqual(sortedKinds(after, faceDownIds(after)), sortedKinds(before, left)))
    ok("a new round did not say its number, the wires of each player and the holder, then each player's look", isDeepStrictEqual(kinds, ["cut", "round", ...before.seats.map(() => "look")]))
    ok("the round is not told as it is", isDeepStrictEqual(events[1], { kind: "round", number: round, wires: wiresInRound(round), holder: cut.from }))
  } else {
    // a cut inside a round: its place is empty, nothing else moved
    ok("the rows are not the rows of before with the place cut empty", isDeepStrictEqual(after.wires, before.wires.map((row, seat) => row.map((id, place) => (seat === from && place === cut.position ? null : id)))))
    ok("a cut inside a round said more than the cut", isDeepStrictEqual(kinds, ["cut"]))
  }
  if (end === null && after.wires.some((row) => row.every((id) => id === null))) tally.emptied++

  // what each player keeps in view of their own wires (the reading validated for p. 9): the counts of the round, by kind
  after.seats.forEach((player, seat) => {
    const me = viewOf(after, player).me
    const left = after.wires[seat]!.filter((id): id is number => id !== null)
    const round = Math.floor(after.cuts.length / n) - (end !== null && after.cuts.length % n === 0 ? 1 : 0)
    const cutThisRound = after.cuts.slice(round * n).filter((one) => one.seat === seat).map((one) => one.wire)
    const count = (ids: number[]) => ({ safe: ids.filter((id) => kindOf(after, id) === "safe").length, defusing: ids.filter((id) => kindOf(after, id) === "defusing").length, bomb: ids.filter((id) => kindOf(after, id) === "bomb").length })
    ok("a player does not keep in view what they were dealt this round", isDeepStrictEqual(me?.dealt, count([...left, ...cutThisRound])), () => player)
    ok("a player does not keep in view what of it is face down", isDeepStrictEqual(me?.left, count(left)), () => player)
    ok("a player's role is not theirs in their view", me?.role.id === after.roles[seat] && me?.role.team === teamOfId(after, after.roles[seat]!))
  })

  // the views and the lines of the log keep their secrets, as of the state the move leaves
  for (const viewer of [...after.seats, "stranger", null]) {
    const view = JSON.stringify(viewOf(after, viewer))
    const read = JSON.stringify(viewLog(entries, viewer))
    for (const id of hiddenFrom(after, viewer)) {
      if (mentions(view, id)) flag("a view shows a hidden card", `${at} ${String(viewer)}: ${id}`)
      if (mentions(read, id)) flag("the log shows a hidden card", `${at} ${String(viewer)}: ${id}`)
    }
  }

  // a stored copy of the state replays the move
  if (action !== null) ok("a stored state does not replay the move", isDeepStrictEqual(step(reorderKeys(before), action).state, after))
}

function play(n: number, seed: number, away: number): void {
  const rng = createRng(seed)
  let state = newState(n, seed)
  tally.games++
  tally.sizes.add(n)
  for (let i = 0; i < 100 && !GAME.isOver(state); i++) {
    const waits = waitingPlayers(GAME, state)
    const at = `${n}p seed ${seed} move ${i}`
    if (rng() < away) {
      const who = waits[0]!
      const stepped = GAME.autoPlayStep!(deepFreeze(structuredClone(state)), who)
      const after = playFor(GAME, state, who)
      if (!isDeepStrictEqual(after, stepped.state)) flag("autoPlayStep and playFor disagree", at)
      checkMove({ at, before: state, action: null, after, entries: stepped.events })
      state = after
      continue
    }
    const action = randomAction(state, rng)
    const stepped = GAME.step!(deepFreeze(structuredClone(state)), action)
    checkMove({ at, before: state, action, after: stepped.state, entries: stepped.events })
    state = stepped.state
  }
  if (!GAME.isOver(state)) flag("a game did not end within four rounds", `${n}p seed ${seed}`)
}

/** Games for each table size: as many with nobody away as with players away a third of the time. */
const GAMES = 6

describe("random games, checked after every move", () => {
  for (let n = 4; n <= 8; n++) {
    it(`plays ${n} players to the end, ${GAMES * 2} times, half of them with players away a third of the time`, () => {
      for (let i = 0; i < GAMES; i++) {
        play(n, seedOf(100 + n * 10 + i), 0)
        play(n, seedOf(200 + n * 10 + i), 0.33)
      }
      expect(report().filter((line) => line.includes(`${n}p`) || !line.includes("p seed"))).toEqual([])
    })
  }

  it("meets what the rules can do, over those games", () => {
    expect(report()).toEqual([])
    expect([...tally.sizes].sort()).toEqual([4, 5, 6, 7, 8])
    expect(tally.defused + tally.exploded + tally.time).toBe(tally.games)
    // every kind of wire is cut, every end happens, rounds are dealt again up to the fourth, a player runs out of wires, a holder cuts with none of their own left, a player cuts back the player who cut them
    for (const [what, count] of Object.entries(tally)) if (typeof count === "number") expect(count, what).toBeGreaterThan(0)
  })
})

describe("junk actions", () => {
  it("are refused with a code of the game's list, and never change the state", () => {
    const codes = new Set<string>(TIME_BOMB_ERROR_CODES)
    const rng = createRng(seedOf(11))
    let state = newState(6, seedOf(11))
    const pick = <T>(list: readonly T[], random: Rng): T => list[Math.floor(random() * list.length)]!
    const junk = (): unknown[] => {
      const who = holder(state)
      const other = state.seats.find((id) => id !== who)!
      const types = [...CLIENT_ACTIONS, "pass", "deal", 7, null]
      return [
        null, undefined, 3, "cut", [], {},
        { type: pick(types, rng), playerId: who },
        { type: pick(types, rng), playerId: "zed", target: other, position: 0 },
        { type: "cut", playerId: other, target: who, position: 0 },
        { type: "cut", playerId: who, target: who, position: 0 },
        { type: "cut", playerId: who, target: "zed", position: 0 },
        { type: "cut", playerId: who, target: 3, position: 0 },
        { type: "cut", playerId: who, target: other, position: Math.floor(rng() * 12) - 6 },
        { type: "cut", playerId: who, target: other, position: "0" },
        { type: "cut", playerId: who, target: other, position: 0.5 },
        { type: "cut", playerId: who, target: other, position: Number.NaN },
        { type: "cut", playerId: who, target: other },
        { type: "cut", playerId: who },
      ]
    }
    for (let i = 0; i < 100 && !GAME.isOver(state); i++) {
      const snapshot = structuredClone(state)
      for (const action of junk()) {
        try {
          step(deepFreeze(structuredClone(state)), action as Action)
        } catch (error) {
          expect(isEngineError(error), `${JSON.stringify(action)}: ${String(error)}`).toBe(true)
          expect(codes.has((error as { code: string }).code), `${(error as { code: string }).code} for ${JSON.stringify(action)}`).toBe(true)
        }
      }
      expect(state).toEqual(snapshot)
      state = step(state, randomAction(state, rng)).state
    }
    expect(GAME.isOver(state)).toBe(true)
  })
})

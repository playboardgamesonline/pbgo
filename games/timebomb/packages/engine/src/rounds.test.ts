import { outcomesOf, viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import type { WireKey } from "./catalogue"
import { GAME } from "./game"
import { counted, cutAt, cutStep, holder, kindOf, kinds, layout, problems, rowKinds, seedOf, teams, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// The end of a round (rulebook, p. 11): once as many wires were cut in it as there are players, the wires still face down are gathered, shuffled unseen and dealt again so that every player has the same
// number, one fewer than the round before; each player looks at their new wires, and the player who last received the wire cutters starts the new round. The end of the game (p. 12): the last defusing
// wire (the Sherlock team wins), the bomb (the Moriarty team wins), or the end of the fourth round with neither (the Moriarty team wins).

/** A round of cuts that goes round the table from the player after the first: each cut is a wire of the next player clockwise, so nobody ever cuts their own. */
const roundOf = (seated: readonly string[], kind: WireKey = "safe") => [...seated.slice(1), seated[0]!].map((from) => ({ from, kind }))

const FIVE = ["ana", "bob", "cleo", "dan", "eva"] as const

/** Five players, `rounds` whole rounds of safe wires behind them, then `more` cuts of this round, each from the next player clockwise. */
function after(rounds: number, more: number, rows: Record<string, (WireKey | null)[]> = {}): State {
  const cuts = Array.from({ length: rounds }, () => roundOf(FIVE)).flat()
  return layout({ players: 5, cuts: [...cuts, ...roundOf(FIVE).slice(0, more)], rows })
}

describe("the end of a round (p. 11)", () => {
  it("comes with the cut that makes as many wires cut in the round as there are players, whatever they were: at 5 players the fifth", () => {
    const state = after(0, 4)
    expect(viewOf(state, null).round).toBe(1)
    expect(viewOf(state, null).cutThisRound).toBe(4)
    // the fifth cut: eva holds the wire cutters and cuts a wire of ana
    const stepped = cutStep(state, "ana", 0)
    expect(viewOf(stepped.state, null).round).toBe(2)
    expect(viewOf(stepped.state, null).cutThisRound).toBe(0)
    expect(kinds(stepped)).toEqual(["cut", "round", "look", "look", "look", "look", "look"])
    expect(problems(stepped.state)).toEqual([])
  })

  it("deals the wires still face down again, unseen: one fewer for each player than the round before, 4, 3 and 2", () => {
    for (const [rounds, size] of [
      [1, 4],
      [2, 3],
      [3, 2],
    ] as const) {
      const before = after(rounds - 1, 4)
      const dealt = cutAt(before, "ana", 0)
      expect(dealt.wires.map((row) => row.length), `round ${rounds + 1}`).toEqual([size, size, size, size, size])
      expect(dealt.wires.flat().every((wire) => wire !== null), `round ${rounds + 1}`).toBe(true)
      // what is dealt is what was face down, less the wire just cut
      const cutNow = kindOf(dealt, dealt.cuts.at(-1)!.wire)
      const expected = { ...counted(before, before.wires.flat().filter((wire): wire is number => wire !== null)) }
      expected[cutNow] -= 1
      expect(counted(dealt, dealt.wires.flat() as number[]), `round ${rounds + 1}`).toEqual(expected)
      expect(problems(dealt), `round ${rounds + 1}`).toEqual([])
    }
  })

  it("shuffles the wires it gathers before it deals them, so that nobody can follow one (p. 11)", () => {
    for (let i = 0; i < 20; i++) {
      // the fifth cut of the round, a safe wire in ana's first place: the wires still face down are gathered in seat order, then dealt
      const state = layout({ players: 5, seed: seedOf(i), cuts: roundOf(FIVE).slice(0, 4) })
      const gathered = state.wires.flatMap((row, seat) => row.filter((wire, place): wire is number => wire !== null && !(seat === 0 && place === 0)))
      const dealt = cutAt(state, "ana", 0)
      expect(viewOf(dealt, null).round, `seed ${i}`).toBe(2)
      expect([...dealt.wires.flat()].sort(), `seed ${i}`).toEqual([...gathered].sort())
      expect(dealt.wires.flat(), `seed ${i}`).not.toEqual(gathered)
    }
  })

  it("keeps every wire cut face up in the middle of the table for the rest of the game: only the wires face down are dealt again", () => {
    const before = after(0, 4)
    const dealt = cutAt(before, "ana", 0)
    expect(dealt.cuts.slice(0, 4)).toEqual(before.cuts)
    const cut = new Set(dealt.cuts.map((one) => one.wire))
    expect(dealt.wires.flat().some((wire) => wire !== null && cut.has(wire))).toBe(false)
  })

  it("gives a player who had no wire left wires again, as many as the others", () => {
    // the third round at five players, three places each: bob's wire is cut, he cuts cleo's, cleo cuts his, he cuts dan's, and dan cuts bob's last wire, the fifth cut of the round
    const state = layout({ players: 5, cuts: [...roundOf(FIVE), ...roundOf(FIVE), ...["bob", "cleo", "bob", "dan"].map((from) => ({ from, kind: "safe" as const }))] })
    expect(rowKinds(state, "bob").filter((place) => place === null)).toHaveLength(2)
    expect(holder(state)).toBe("dan")
    const dealt = cutAt(state, "bob", 2)
    // bob held no wire as the round ended, and is dealt two like everybody
    expect(dealt.wires.map((row) => row.length)).toEqual([2, 2, 2, 2, 2])
    expect(dealt.wires.flat().every((wire) => wire !== null)).toBe(true)
    expect(holder(dealt)).toBe("bob")
    expect(problems(dealt)).toEqual([])
  })

  it("is started by the player whose wire was cut last, who holds the wire cutters (the reading validated for p. 11)", () => {
    const dealt = cutAt(after(0, 4), "ana", 0)
    expect(holder(dealt)).toBe("ana")
    expect(waiting(dealt)).toEqual(["ana"])
    const stepped = cutStep(after(0, 4), "ana", 0)
    expect(stepped.events.find(({ event }) => event.kind === "round")?.event).toEqual({ kind: "round", number: 2, wires: 4, holder: "ana" })
  })

  it("deals no role: the teams are for the whole game (p. 8)", () => {
    const before = after(0, 4)
    const dealt = cutAt(before, "ana", 0)
    expect(dealt.roles).toEqual(before.roles)
    expect(dealt.aside).toEqual(before.aside)
  })

  it("lets each player look at their new wires: only they read what they were dealt, and their view keeps it for the round (the reading validated for p. 9)", () => {
    const stepped = cutStep(after(0, 4), "ana", 0)
    const dealt = stepped.state
    dealt.seats.forEach((player, seat) => {
      const mine = viewLog(stepped.events, player).filter((event) => event.kind === "look" && event.player === player)
      const counts = counted(dealt, dealt.wires[seat] as number[])
      expect(mine, player).toEqual([{ kind: "look", player, dealt: counts }])
      expect(viewOf(dealt, player).me!.dealt, player).toEqual(counts)
      expect(viewOf(dealt, player).me!.left, player).toEqual(counts)
    })
    expect(JSON.stringify(viewLog(stepped.events, null))).not.toContain('"dealt"')
  })
})

describe("the end of the game (p. 12)", () => {
  it("comes at the end of the fourth round when neither the bomb nor the last defusing wire was cut: the Moriarty team wins", () => {
    const state = after(3, 4)
    expect(viewOf(state, null).round).toBe(4)
    const stepped = cutStep(state, "ana", 0)
    expect(GAME.isOver(stepped.state)).toBe(true)
    expect(viewOf(stepped.state, null).round).toBe(4)
    expect(viewOf(stepped.state, null).cutThisRound).toBe(5)
    expect(viewOf(stepped.state, null).phase).toEqual({ kind: "over", winner: "moriarty", how: "time" })
    expect(kinds(stepped)).toEqual(["cut", "reveal", "over"])
    expect(problems(stepped.state)).toEqual([])
  })

  it("is a win for the Sherlock team when the last cut of the fourth round finds the last defusing wire: a wire takes effect before its round ends", () => {
    // five players, five defusing wires: four were found in the first three rounds, and ana's is the last
    const cuts = [...roundOf(FIVE, "defusing").slice(0, 4), ...roundOf(FIVE).slice(4), ...roundOf(FIVE), ...roundOf(FIVE), ...roundOf(FIVE).slice(0, 4)]
    const state = layout({ players: 5, cuts, rows: { ana: ["defusing", "safe"] } })
    expect(viewOf(state, null).round).toBe(4)
    expect(viewOf(state, null).defused).toBe(4)
    const stepped = cutStep(state, "ana", 0)
    expect(viewOf(stepped.state, null).phase).toEqual({ kind: "over", winner: "sherlock", how: "defused" })
  })

  it("counts the defusing wires over the whole game, not over a round: those found in earlier rounds stay found", () => {
    // four players, four defusing wires: two found in the first round, one in the second, the last in the third
    const FOUR = ["ana", "bob", "cleo", "dan"]
    const cuts = [...roundOf(FOUR, "defusing").slice(0, 2), ...roundOf(FOUR).slice(2), roundOf(FOUR, "defusing")[0]!, ...roundOf(FOUR).slice(1), ...roundOf(FOUR).slice(0, 3)]
    const state = layout({ players: 4, cuts, rows: { ana: ["defusing", "safe", "safe"] } })
    expect(viewOf(state, null).round).toBe(3)
    expect(viewOf(state, null).defused).toBe(3)
    const over = cutAt(state, "ana", 0)
    expect(viewOf(over, null).phase).toEqual({ kind: "over", winner: "sherlock", how: "defused" })
    expect(viewOf(over, null).round).toBe(3)
  })

  it("comes with the bomb on the last cut of a round: no new round is dealt", () => {
    const stepped = cutStep(after(0, 4, { ana: ["bomb", "safe", "safe", "safe", "safe"] }), "ana", 0)
    expect(viewOf(stepped.state, null).phase).toEqual({ kind: "over", winner: "moriarty", how: "exploded" })
    expect(kinds(stepped)).toEqual(["cut", "reveal", "over"])
    expect(viewOf(stepped.state, null).round).toBe(1)
    expect(stepped.state.wires.map((row) => row.length)).toEqual([5, 5, 5, 5, 5])
    expect(problems(stepped.state)).toEqual([])
  })

  it("always comes: a game is four rounds at the most, and every cut reveals a wire for good", () => {
    for (let n = 4; n <= 8; n++) {
      let state = layout({ players: n, seed: seedOf(n) })
      for (let i = 0; i < 4 * n && !GAME.isOver(state); i++) state = GAME.autoPlayFor!(state, waiting(state)[0]!)
      expect(GAME.isOver(state), `${n} players`).toBe(true)
      expect(state.cuts.length, `${n} players`).toBeLessThanOrEqual(4 * n)
    }
  })
})

describe("the results (p. 12)", () => {
  /** A game the bomb ended: the Moriarty team won. */
  const exploded = () => cutAt(layout({ players: 5, roles: { bob: "moriarty", eva: "moriarty" }, rows: { bob: ["bomb", "safe", "safe", "safe", "safe"] } }), "bob", 0)

  it("make every player of the winning team a winner and every other player a loser, whoever made the deciding cut", () => {
    const state = exploded()
    expect(teams(state)).toEqual(["sherlock", "moriarty", "sherlock", "sherlock", "moriarty"])
    const results = viewOf(state, null).results!
    expect(results.winners).toEqual(["bob", "eva"])
    // ana cut the bomb, and loses with her team
    expect(outcomesOf(results).find((entry) => entry.playerId === "ana")?.outcome).toBe("loss")
    expect(outcomesOf(results).find((entry) => entry.playerId === "bob")?.outcome).toBe("win")
  })

  it("count no points: every total is 0, with no line of score, and the members of a team share its rank, the winners first", () => {
    const results = viewOf(exploded(), null).results!
    expect(results.players.map((row) => [row.playerId, row.rank, row.total, row.detail, row.team])).toEqual([
      ["bob", 1, 0, [], "moriarty"],
      ["eva", 1, 0, [], "moriarty"],
      ["ana", 3, 0, [], "sherlock"],
      ["cleo", 3, 0, [], "sherlock"],
      ["dan", 3, 0, [], "sherlock"],
    ])
  })

  it("are the same for every viewer, and none while the game goes on", () => {
    const state = exploded()
    const results = viewOf(state, null).results
    for (const viewer of [...state.seats, "stranger"]) expect(viewOf(state, viewer).results, viewer).toEqual(results)
    expect(viewOf(layout(), null).results).toBeNull()
  })
})

describe("what is shown when the game ends (the reading validated for p. 12)", () => {
  it("is everything, to everybody: every role, the role card set aside, and every wire still face down", () => {
    const state = cutAt(layout({ players: 4, aside: "moriarty", rows: { bob: ["bomb", "safe", "safe", "safe", "safe"] } }), "bob", 0)
    for (const viewer of [...state.seats, null]) {
      const view = viewOf(state, viewer)
      expect(view.players.map((player) => player.role?.team), String(viewer)).toEqual(teams(state))
      expect(view.aside, String(viewer)).toEqual({ role: { id: state.aside, team: "moriarty", face: expect.any(Number) } })
      view.players.forEach((player, seat) => {
        expect(
          player.wires.map((place) => (place.cut ? null : place.wire?.type)),
          `${String(viewer)} sees seat ${seat}`,
        ).toEqual(rowKinds(state, state.seats[seat]!))
      })
    }
  })

  it("is said in the log before the winners: the roles, the card set aside and the rows, place by place", () => {
    const stepped = cutStep(layout({ players: 4, aside: "sherlock", rows: { bob: ["bomb", "safe", "safe", "safe", "safe"] } }), "bob", 0)
    const reveal = stepped.events.find(({ event }) => event.kind === "reveal")!.event
    if (reveal.kind !== "reveal") throw new Error("no reveal")
    expect(reveal.roles.map((entry) => entry.player)).toEqual(["ana", "bob", "cleo", "dan"])
    expect(reveal.aside?.team).toBe("sherlock")
    expect(reveal.wires.find((entry) => entry.player === "bob")!.places.map((place) => place?.type ?? null)).toEqual([null, "safe", "safe", "safe", "safe"])
  })
})

describe("a game played out", () => {
  it("deals round after round, from 1, until it ends", () => {
    const state = layout({ players: 6, seed: seedOf(3) })
    let current = state
    const rounds: number[] = [viewOf(current, null).round]
    while (!GAME.isOver(current)) {
      current = GAME.autoPlayFor!(current, waiting(current)[0]!)
      rounds.push(viewOf(current, null).round)
    }
    expect(rounds).toEqual([...rounds].sort((a, b) => a - b))
    expect(rounds[0]).toBe(1)
    expect(Math.max(...rounds)).toBeLessThanOrEqual(4)
  })
})

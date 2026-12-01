import { cardOf, viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { MAX_PLAYERS, MIN_PLAYERS, ROLE_CARDS, WIRE_KEYS, rolesAt, setAsideAt, wiresAt } from "./catalogue"
import { GAME } from "./game"
import { setupGame, setupStep } from "./setup"
import { counted, holder, kinds, newState, players, problems, refusal, rowKinds, seedOf, teamOfId, teams, waiting } from "./test-utils"

// Rulebook, pp. 8-9: the role cards the number of players asks for are shuffled and dealt, one face down to each player, who looks at it, the one left over at 4 and 7 players set aside unseen; the wire
// cards the number of players asks for are shuffled and dealt, five face down to each player, who looks at them and lays them in an order nobody knows; the first player takes the wire cutters.

const TABLES = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)

describe("setting a game up, at every table size", () => {
  it.each(TABLES)("deals %i players a role card each and five wire cards each, face down (pp. 8-9)", (n) => {
    const state = newState(n, seedOf(n))
    expect(state.seats).toHaveLength(n)
    expect(state.roles).toHaveLength(n)
    expect(state.wires).toHaveLength(n)
    for (const row of state.wires) {
      expect(row).toHaveLength(5)
      expect(row.every((wire) => wire !== null)).toBe(true)
    }
    expect(state.cuts).toEqual([])
    expect(problems(state)).toEqual([])
  })

  it("seats 4 to 8 players (pp. 8-9)", () => {
    expect([MIN_PLAYERS, MAX_PLAYERS]).toEqual([4, 8])
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([4, 8])
  })

  it("refuses a table it cannot play: too few, too many, the same player twice, an empty id", () => {
    expect(refusal(() => setupGame({ players: players(3), seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(8), { id: "ivy", nickname: "IVY" }], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(4), players(1)[0]!], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "", nickname: "X" }, ...players(4)], seed: 1 }))).toBe("INVALID_PLAYERS")
  })
})

describe("the role cards (p. 8)", () => {
  it.each(TABLES)("at %i players are the ones the table of p. 8 prepares, by team, the one set aside included", (n) => {
    for (const i of [0, 1, 2]) {
      const state = newState(n, seedOf(10 * n + i))
      const prepared = [...state.roles, ...(state.aside === null ? [] : [state.aside])]
      expect(prepared.filter((id) => teamOfId(state, id) === "sherlock"), `seed ${i}`).toHaveLength(rolesAt(n).sherlock)
      expect(prepared.filter((id) => teamOfId(state, id) === "moriarty"), `seed ${i}`).toHaveLength(rolesAt(n).moriarty)
      expect(new Set(prepared).size).toBe(prepared.length)
    }
  })

  it("set one card aside at 4 and 7 players, unseen, and none at 5, 6 and 8", () => {
    for (const n of TABLES) expect(newState(n, seedOf(n)).aside === null, `${n} players`).toBe(setAsideAt(n) === 0)
  })

  it("set aside a card of either team, so that nobody can be sure how many players are on the Moriarty team (the remark of p. 8)", () => {
    for (const n of [4, 7]) {
      const asides = new Set(Array.from({ length: 40 }, (_, i) => newState(n, seedOf(i))).map((state) => teamOfId(state, state.aside!)))
      expect([...asides].sort(), `${n} players`).toEqual(["moriarty", "sherlock"])
    }
  })

  it("draw the faces of a team at random among the team's, where the table needs fewer than the box holds (the reading validated for p. 8)", () => {
    /** The role cards a game prepared, as their places in the box: the ids change from one seed to the next, the cards do not. */
    const prepared = (n: number, i: number) => {
      const state = newState(n, seedOf(i))
      return [...state.roles, ...(state.aside === null ? [] : [state.aside])].map((id) => cardOf(state.roleIds, id))
    }
    // three of the five Sherlock faces and two of the three Moriarty faces at 4 to 6 players: over enough games, every face is used
    for (const n of [4, 5, 6]) {
      const games = Array.from({ length: 40 }, (_, i) => prepared(n, i))
      expect(new Set(games.flat()).size, `${n} players`).toBe(ROLE_CARDS.length)
      expect(new Set(games.map((cards) => [...cards].sort().join())).size, `${n} players`).toBeGreaterThan(1)
    }
    // all eight at 7 and 8 players, in every game
    for (const n of [7, 8]) expect(prepared(n, n).sort(), `${n} players`).toEqual(ROLE_CARDS.map((_, card) => card))
  })

  it("deal the roles at random: over enough games, every seat is on either team", () => {
    const states = Array.from({ length: 40 }, (_, i) => newState(5, seedOf(i)))
    for (let seat = 0; seat < 5; seat++) expect(new Set(states.map((state) => teams(state)[seat])), `seat ${seat}`).toEqual(new Set(["sherlock", "moriarty"]))
  })
})

describe("the wire cards (p. 9)", () => {
  it.each(TABLES)("at %i players are the ones the table of p. 9 asks for, by kind: five for each player", (n) => {
    const state = newState(n, seedOf(n))
    const dealt = counted(state, state.wires.flat() as number[])
    expect(dealt).toEqual({ ...wiresAt(n) })
    // the cards the table does not use stay in the box
    expect(state.wires.flat()).toHaveLength(5 * n)
  })

  it("are dealt at random: over enough games, every place of every row holds each kind", () => {
    const states = Array.from({ length: 400 }, (_, i) => newState(4, seedOf(i)))
    for (let seat = 0; seat < 4; seat++)
      for (let place = 0; place < 5; place++) {
        const seen = new Set(states.map((state) => rowKinds(state, state.seats[seat]!)[place]))
        for (const kind of WIRE_KEYS) expect(seen.has(kind), `seat ${seat}, place ${place}, ${kind}`).toBe(true)
      }
  })
})

describe("the first player (p. 9)", () => {
  it("is drawn from the seed, any of the seats, and holds the wire cutters: the game waits for them (the booklet says the last player to have been to London, which a screen cannot know)", () => {
    const firsts = new Set(Array.from({ length: 60 }, (_, i) => newState(6, seedOf(i)).first))
    expect([...firsts].sort()).toEqual([0, 1, 2, 3, 4, 5])
    for (const n of TABLES) {
      const state = newState(n, seedOf(n))
      expect(waiting(state)).toEqual([holder(state)])
      expect(holder(state)).toBe(state.seats[state.first])
    }
  })
})

describe("the seed", () => {
  it("gives the same game for the same seed, and another game for another", () => {
    expect(newState(5, seedOf(3))).toEqual(newState(5, seedOf(3)))
    expect(newState(5, seedOf(3))).not.toEqual(newState(5, seedOf(4)))
  })

  it("gives the cards opaque ids, all different across both decks, that another seed changes", () => {
    const state = newState(6, seedOf(1))
    expect(new Set([...state.roleIds, ...state.wireIds]).size).toBe(48)
    expect(newState(6, seedOf(2)).wireIds).not.toEqual(state.wireIds)
  })

  it("does not read Math.random once it has a seed", () => {
    const real = Math.random
    Math.random = () => {
      throw new Error("Math.random was called")
    }
    try {
      expect(() => newState(8, seedOf(5))).not.toThrow()
    } finally {
      Math.random = real
    }
  })
})

describe("what the setup says happened", () => {
  it("opens the log with each player's role, the first round and what each player was dealt", () => {
    const opened = setupStep({ players: players(5), seed: seedOf(6) })
    expect(kinds(opened)).toEqual(["role", "role", "role", "role", "role", "round", "look", "look", "look", "look", "look"])
    expect(opened.events.find(({ event }) => event.kind === "round")?.event).toEqual({ kind: "round", number: 1, wires: 5, holder: holder(opened.state) })
  })

  it("lets each player read their own role and what they were dealt, and the others only that they looked", () => {
    const opened = setupStep({ players: players(4), seed: seedOf(7) })
    const state = opened.state
    state.seats.forEach((player, seat) => {
      const read = viewLog(opened.events, player)
      const mine = read.filter((event) => (event.kind === "role" || event.kind === "look") && event.player === player)
      expect(mine).toEqual([
        { kind: "role", player, role: { id: state.roles[seat], team: teamOfId(state, state.roles[seat]!), face: expect.any(Number) } },
        { kind: "look", player, dealt: counted(state, state.wires[seat] as number[]) },
      ])
      const theirs = read.filter((event) => (event.kind === "role" || event.kind === "look") && event.player !== player)
      expect(theirs.every((event) => !("role" in event) && !("dealt" in event))).toBe(true)
    })
    // a spectator reads that each player looked, and nothing of what
    expect(JSON.stringify(viewLog(opened.events, null))).not.toMatch(/"role":|"dealt":/)
  })
})

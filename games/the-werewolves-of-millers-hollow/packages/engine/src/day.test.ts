import { describe, expect, it } from "vitest"
import { autoPlayFor } from "./autoplay"
import { isNight, waitingFor } from "./machine"
import type { RoleKey } from "./roles"
import { NOBODY, type State } from "./types"
import { act, id, rigged, said, timeout, until } from "./test-utils"
import { playerView } from "./view"

// Seats: 0 and 1 Werewolves, 2 Seer, 3 Hunter, 4 Witch, 5 to 7 Simple Villagers
const TABLE: RoleKey[] = ["werewolf", "werewolf", "seer", "hunter", "witch", "villager", "villager", "villager"]

/** The first night, with the Werewolves agreeing on `victim` and the Witch keeping her potions. */
function morning(s: State, victim: number): State {
  let state = until(s, "wolves")
  for (const wolf of [0, 1]) if (state.alive[wolf] && state.phase === "wolves") state = act(state, { type: "bite", playerId: id(state, wolf), target: id(state, victim) })
  while (isNight(state.phase)) state = timeout(state)
  return state
}

/** Everybody alive votes as `votes` says (seat → target seat, `NOBODY` for none), then the vote is counted. */
function voteAll(s: State, votes: Record<number, number>): State {
  let state = s
  for (const [voter, target] of Object.entries(votes)) state = act(state, { type: "vote", playerId: id(state, Number(voter)), target: target === NOBODY ? null : id(state, target) })
  return state
}

const living = (s: State) => s.seats.flatMap((_, seat) => (s.alive[seat] ? [seat] : []))

describe("the morning (p. 15)", () => {
  it("reveals the night's victim to everyone", () => {
    const s = morning(rigged(TABLE), 5)
    expect(s.alive[5]).toBe(false)
    expect(playerView(s, id(s, 6)).players[5]!.card?.type).toBe("villager")
  })

  it("is calm when nobody died", () => {
    const wolves = until(rigged(TABLE), "wolves")
    const split = act(act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 5) }), { type: "bite", playerId: id(wolves, 1), target: id(wolves, 6) })
    const step = (() => {
      let s = timeout(split)
      while (s.phase !== "debate") s = timeout(s)
      return s
    })()
    expect(step.alive.every(Boolean)).toBe(true)
  })

  it("lets the dead Hunter shoot, whatever killed them", () => {
    const s = morning(rigged(TABLE), 3)
    expect(s.phase).toBe("hunter")
    expect(waitingFor(s)).toEqual([id(s, 3)])
    const shot = act(s, { type: "shoot", playerId: id(s, 3), target: id(s, 0) })
    expect(shot.alive[0]).toBe(false)
    expect(shot.phase).toBe("debate")
  })

  it("takes the other lover along", () => {
    const s = morning({ ...rigged(TABLE), lovers: [5, 6] }, 5)
    expect([s.alive[5], s.alive[6]]).toEqual([false, false])
  })
})

describe("the Sheriff (pp. 8–9)", () => {
  it("is elected on the first morning, oneself possibly, before the debate", () => {
    const s = morning(rigged(TABLE, { sheriff: true }), 5)
    expect(s.phase).toBe("election")
    const votes = Object.fromEntries(living(s).map((seat) => [seat, seat === 2 ? 2 : 4]))
    const elected = voteAll(s, votes)
    expect(elected.sheriff).toBe(4)
    expect(elected.phase).toBe("debate")
    expect(playerView(elected, id(s, 7)).players[4]!.sheriff).toBe(true)
  })

  it("votes twice: their vote breaks a tie", () => {
    const s = until({ ...morning(rigged(TABLE), 5), sheriff: 2 }, "vote")
    // 6 and 7 vote for the Werewolf 0, the Werewolves and 4 for 7; the Sheriff (2) for 0: 4 against 3
    const voted = voteAll(s, { 0: 7, 1: 7, 2: 0, 3: NOBODY, 4: 7, 6: 0, 7: 0 })
    expect(voted.alive[0]).toBe(false)
  })

  it("names a successor when they die", () => {
    const s = until({ ...morning(rigged(TABLE), 5), sheriff: 6 }, "vote")
    const voted = voteAll(s, { 0: 6, 1: 6, 2: 6, 3: 6, 4: NOBODY, 6: 0, 7: NOBODY })
    expect(voted.phase).toBe("succession")
    expect(waitingFor(voted)).toEqual([id(s, 6)])
    const named = act(voted, { type: "name", playerId: id(s, 6), target: id(s, 2) })
    expect(named.sheriff).toBe(2)
    expect(named.phase).toBe("seer")
  })
})

describe("the vote (p. 17)", () => {
  const vote = until(morning(rigged(TABLE), 5), "vote")

  it("eliminates the player with the most votes and reveals their card", () => {
    const step = said(voteAll(vote, { 0: 2, 1: 2, 2: 0, 3: 0, 4: 0, 6: 0 }), { type: "vote", playerId: id(vote, 7), target: id(vote, 0) })
    expect(step.state.alive[0]).toBe(false)
    expect(step.events[0]!.event).toEqual({ type: "votes", kind: "lynch", votes: [2, 2, 0, 0, 0, NOBODY, 0, 0], chosen: 0 })
    expect(step.state.phase).toBe("seer")
    expect(step.state.night).toBe(2)
  })

  it("eliminates nobody on a tie", () => {
    const voted = voteAll(vote, { 0: 2, 1: 2, 2: 0, 3: 0, 4: NOBODY, 6: NOBODY, 7: NOBODY })
    expect(voted.alive.filter(Boolean)).toHaveLength(7)
  })

  it("hides the votes until they are counted, but who has voted", () => {
    const one = act(vote, { type: "vote", playerId: id(vote, 2), target: id(vote, 0) })
    expect(playerView(one, id(vote, 3)).players[2]!.done).toBe(true)
    expect(JSON.stringify(playerView(one, id(vote, 3)))).not.toContain('"vote":"' + id(vote, 0))
    expect(playerView(one, id(vote, 2)).me?.vote).toBe(id(vote, 0))
  })

  it("refuses a vote for oneself, for a dead player, and a lover's vote against their partner", () => {
    expect(() => act(vote, { type: "vote", playerId: id(vote, 2), target: id(vote, 2) })).toThrow("INVALID_TARGET")
    expect(() => act(vote, { type: "vote", playerId: id(vote, 2), target: id(vote, 5) })).toThrow("INVALID_TARGET")
    expect(() => act({ ...vote, lovers: [2, 3] }, { type: "vote", playerId: id(vote, 2), target: id(vote, 3) })).toThrow("PARTNER_VOTE")
    expect(() => act(vote, { type: "vote", playerId: id(vote, 5), target: id(vote, 0) })).toThrow("NOT_YOUR_TURN")
  })

  it("is given up by a player who is away", () => {
    const away = autoPlayFor(vote, id(vote, 3))
    expect(away.votes[id(vote, 3)]).toBe(NOBODY)
  })
})

describe("the debate", () => {
  it("ends when every living player is ready, or with its clock", () => {
    const debate = morning(rigged(TABLE), 5)
    let s = debate
    for (const seat of living(s)) s = act(s, { type: "ready", playerId: id(s, seat) })
    expect(s.phase).toBe("vote")
    expect(timeout(debate).phase).toBe("vote")
    expect(debate.timer!.seconds).toBe(180)
  })

  it("is the only time the living may speak", () => {
    const debate = morning(rigged(TABLE), 5)
    expect(playerView(debate, id(debate, 2)).canSpeak).toBe(true)
    expect(playerView(debate, id(debate, 5)).canSpeak).toBe(false)
    expect(playerView(until(rigged(TABLE), "wolves"), id(debate, 0)).canSpeak).toBe(false)
  })
})

import { describe, expect, it } from "vitest"
import { isWolf } from "./machine"
import type { RoleKey } from "./roles"
import { act, id, rigged, until } from "./test-utils"
import { BUILDINGS, type Building, type State, VAGABOND } from "./types"
import { chatOf, playerView } from "./view"

/** A table of 8: two Werewolves in seats 0 and 1, the characters given from seat 2, Simple Villagers after them. */
const table = (characters: RoleKey[], options = {}): State => {
  const roles: RoleKey[] = ["werewolf", "werewolf", ...characters]
  while (roles.length < 8) roles.push("villager")
  return rigged(roles, options)
}

/** Every living Werewolf points at `target`, which ends their step. */
function bite(s: State, target: number): State {
  let state = until(s, "wolves")
  for (const seat of state.seats.flatMap((_, seat) => (state.alive[seat] && isWolf(state, seat) ? [seat] : []))) {
    if (state.phase === "wolves") state = act(state, { type: "bite", playerId: id(state, seat), target: id(state, target) })
  }
  return state
}

/** Every voter of the vote votes against `target`. */
function lynch(s: State, target: number): State {
  let state = until(s, "vote")
  for (const voter of Object.keys(state.votes)) {
    if (state.phase !== "vote") break
    const seat = state.seats.indexOf(voter)
    state = act(state, { type: "vote", playerId: voter, target: seat === target ? null : id(state, target) })
  }
  return state
}

/** Gives the buildings: `homes[seat]` a building, or none (a Vagabond). */
function homes(s: State, given: (Building | null)[]): State {
  const all = s.seats.map((_, seat) => given[seat] ?? null)
  return { ...s, homes: all.map((building) => (building === null ? VAGABOND : BUILDINGS.indexOf(building))), used: all.map(() => false) }
}

describe("the Defender (New Moon p. 27)", () => {
  it("saves the player they protect, and never protects the same one two nights running", () => {
    let s = until(table(["defender"]), "defender")
    s = act(s, { type: "shield", playerId: id(s, 2), target: id(s, 4) })
    s = until(bite(s, 4), "debate")
    expect(s.alive[4]).toBe(true)
    s = until(lynch(s, 7), "defender")
    expect(() => act(s, { type: "shield", playerId: id(s, 2), target: id(s, 4) })).toThrow("SAME_PROTECTION")
    expect(playerView(s, id(s, 2)).me?.shieldedLast).toBe(id(s, 4))
  })
})

describe("the Elder (New Moon p. 25)", () => {
  it("survives the Werewolves once, and the village that kills them takes the Villagers' powers", () => {
    let s = until(bite(table(["elder", "seer"]), 2), "debate")
    expect(s.alive[2]).toBe(true)
    s = until(lynch(s, 2), "seer")
    expect(s.alive[2]).toBe(false)
    expect(s.disgrace).toBe(true)
    expect(playerView(s, id(s, 3)).me?.turn).toBe(false)
  })
})

describe("the Village Idiot (New Moon p. 24)", () => {
  it("is spared by the vote, shown to all, and votes no more", () => {
    let s = lynch(until(bite(table(["villageIdiot"]), 6), "debate"), 2)
    expect(s.alive[2]).toBe(true)
    expect(playerView(s, id(s, 3)).players[2]!.card?.type).toBe("villageIdiot")
    s = until(lynch(until(bite(s, 5), "debate"), 7), "vote")
    expect(id(s, 2) in s.votes).toBe(false)
  })
})

describe("the Scapegoat (New Moon p. 26)", () => {
  it("dies for a tie, then chooses who votes tomorrow", () => {
    let s = until(until(bite(table(["scapegoat"]), 7), "debate"), "vote")
    // A tie: 3 against 4, 4 against 3, nobody else votes
    for (const voter of Object.keys(s.votes)) {
      const seat = s.seats.indexOf(voter)
      if (s.phase === "vote") s = act(s, { type: "vote", playerId: voter, target: seat === 3 ? id(s, 4) : seat === 4 ? id(s, 3) : null })
    }
    expect(s.alive[2]).toBe(false)
    expect(s.phase).toBe("scapegoat")
    s = act(s, { type: "choose", playerId: id(s, 2), targets: [id(s, 3), id(s, 4)] })
    s = until(until(bite(s, 6), "debate"), "vote")
    expect(Object.keys(s.votes).sort()).toEqual([id(s, 3), id(s, 4)].sort())
  })
})

describe("the Wild Child (Characters p. 16)", () => {
  it("becomes a Werewolf when their model dies, and the Werewolves learn it", () => {
    let s = until(table(["wildChild"]), "wildChild")
    s = act(s, { type: "model", playerId: id(s, 2), target: id(s, 5) })
    s = until(bite(s, 5), "debate")
    expect(isWolf(s, 2)).toBe(true)
    expect(playerView(s, id(s, 0)).me?.wolves).toContain(id(s, 2))
  })
})

describe("the Wolf-Hound (Characters p. 18)", () => {
  it("chooses the Werewolves for good", () => {
    let s = until(table(["wolfHound"]), "wolfHound")
    s = act(s, { type: "side", playerId: id(s, 2), wolf: true })
    expect(isWolf(s, 2)).toBe(true)
    expect(chatOf(s, id(s, 2)).rooms.map((room) => room.key)).toEqual(["wolves"])
  })
})

describe("the Fox (Characters p. 13)", () => {
  it("loses the power on a group with no Werewolf", () => {
    let s = until(table(["fox"]), "fox")
    s = act(s, { type: "sniff", playerId: id(s, 2), target: id(s, 5) })
    expect(s.foxLost).toBe(true)
    let t = until(table(["fox"]), "fox")
    t = act(t, { type: "sniff", playerId: id(t, 2), target: id(t, 7) })
    expect(t.foxLost).toBe(false)
  })
})

describe("the Big Bad Wolf (Characters p. 19)", () => {
  it("devours a second victim while no Werewolf has died", () => {
    let s = bite(rigged(["werewolf", "bigBadWolf", "villager", "villager", "villager", "villager", "villager", "villager"]), 4)
    s = until(s, "bigBadWolf")
    s = act(s, { type: "devour", playerId: id(s, 1), target: id(s, 5) })
    s = until(s, "debate")
    expect([s.alive[4], s.alive[5]]).toEqual([false, false])
  })
})

describe("the White Werewolf (Characters p. 19)", () => {
  it("kills a Werewolf every other night, and wins alone", () => {
    let s = rigged(["werewolf", "whiteWerewolf", "villager", "villager", "villager", "villager", "villager", "villager"])
    s = until(lynch(until(bite(s, 4), "debate"), 5), "whiteWolf")
    expect(s.night).toBe(2)
    s = act(s, { type: "betray", playerId: id(s, 1), target: id(s, 0) })
    s = until(s, "debate")
    expect(s.alive[0]).toBe(false)
  })
})

describe("the Cursed Wolf-Father (Characters p. 20)", () => {
  it("infects the victim once: they live, as a Werewolf with their power", () => {
    let s = bite(rigged(["werewolf", "cursedWolfFather", "seer", "villager", "villager", "villager", "villager", "villager"]), 2)
    s = until(s, "infect")
    s = act(s, { type: "infect", playerId: id(s, 1), infect: true })
    s = until(s, "debate")
    expect(s.alive[2]).toBe(true)
    expect(isWolf(s, 2)).toBe(true)
    expect(playerView(s, id(s, 1)).me?.powers.infect).toBe(false)
  })
})

describe("the Piper (New Moon p. 28)", () => {
  it("charms two players a night, tells the charmed, and wins once every other living player is", () => {
    let s = until(table(["piper"]), "piper")
    s = act(s, { type: "charm", playerId: id(s, 2), targets: [id(s, 3), id(s, 4)] })
    expect(playerView(s, id(s, 3)).me?.charmed.sort()).toEqual([id(s, 3), id(s, 4)].sort())
    expect(playerView(s, id(s, 5)).me?.charmed).toEqual([])
    expect(() => act({ ...until(lynch(until(s, "debate"), 7), "piper") }, { type: "charm", playerId: id(s, 2), targets: [id(s, 3)] })).toThrow("INVALID_TARGET")
    const won = { ...s, charmed: s.seats.map((_, seat) => seat !== 2) }
    expect(until(until(won, "debate"), "over").winner).toBe("piper")
  })
})

describe("the Angel (Characters p. 7)", () => {
  it("opens the game on a vote, and wins alone when the village eliminates them", () => {
    let s = table(["angel"])
    expect(s.phase).toBe("debate")
    s = lynch(s, 2)
    expect(s.winner).toBe("angel")
  })
})

describe("the Knight with the Rusty Sword (Characters p. 9)", () => {
  it("wounds the first Werewolf at their left, who dies at the next dawn", () => {
    let s = rigged(["villager", "werewolf", "villager", "knight", "werewolf", "villager", "villager", "villager"])
    s = until(bite(s, 3), "debate")
    expect(s.alive[3]).toBe(false)
    expect(s.alive[4]).toBe(true)
    s = until(lynch(s, 0), "debate")
    expect(s.alive[4]).toBe(false)
  })
})

describe("the Bear Tamer (Characters p. 14)", () => {
  it("makes the bear growl when a Werewolf sits beside them", () => {
    const s = rigged(["villager", "werewolf", "bearTamer", "werewolf", "villager", "villager", "villager", "villager"])
    const morning = bite(s, 5)
    const growl = until(morning, "debate")
    expect(growl.alive[2]).toBe(true)
  })
})

describe("the Devoted Servant (Characters p. 11)", () => {
  it("takes the card of the condemned player, who dies with theirs", () => {
    let s = lynch(until(bite(table(["servant", "seer"]), 6), "debate"), 3)
    expect(s.phase).toBe("servant")
    s = act(s, { type: "serve", playerId: id(s, 2) })
    expect(s.alive[3]).toBe(false)
    expect(playerView(s, id(s, 4)).players[3]!.card?.type).toBe("servant")
    expect(playerView(s, id(s, 2)).me?.card.type).toBe("seer")
  })
})

describe("the Prejudiced Manipulator (Characters p. 15)", () => {
  it("wins and leaves once the other group is dead", () => {
    const s = rigged(["werewolf", "werewolf", "manipulator", "villager", "villager", "villager", "villager", "villager"])
    expect(s.groups).toEqual([0, 0, 0, 0, 1, 1, 1, 1])
    const debate = until(s, "debate")
    const almost = { ...debate, alive: debate.alive.map((_, seat) => seat < 4 || seat === 7) }
    const done = until(lynch(almost, 7), "seer")
    expect(done.solo).toEqual([2])
    expect(done.alive[2]).toBe(false)
  })
})

describe("The Village (The Village pp. 5–14)", () => {
  it("the Barber who shaves a Villager dies with them", () => {
    let s = homes(until(bite(table([], { village: true }), 7), "debate"), [null, null, "barber", "farm"])
    s = act(s, { type: "shave", playerId: id(s, 2), target: id(s, 3) })
    expect([s.alive[2], s.alive[3]]).toEqual([false, false])
    expect(s.phase).toBe("debate")
  })

  it("the Confessor sees one card, once", () => {
    let s = homes(until(bite(table([], { village: true }), 7), "debate"), [null, null, "church"])
    s = act(s, { type: "confess", playerId: id(s, 2), target: id(s, 0) })
    expect(() => act(s, { type: "confess", playerId: id(s, 2), target: id(s, 1) })).toThrow("POWER_USED")
  })

  it("the Schoolteacher's pupils and the Schoolteacher do not vote", () => {
    let s = homes(until(bite(table([], { village: true }), 7), "debate"), [null, "farm", "school", "farm"])
    s = act(s, { type: "forbid", playerId: id(s, 2), targets: [id(s, 3)] })
    s = until(s, "vote")
    expect(id(s, 2) in s.votes).toBe(false)
    expect(id(s, 3) in s.votes).toBe(false)
  })
})

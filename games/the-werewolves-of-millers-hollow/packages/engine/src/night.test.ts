import { describe, expect, it } from "vitest"
import { CAUGHT_ONE_IN, IDLE_SECONDS, NIGHT_SECONDS } from "./machine"
import { ROLE_KEYS, type RoleKey } from "./roles"
import { act, id, rigged, said, timeout, timedOut, until } from "./test-utils"
import { playerView } from "./view"

// Seats: 0 and 1 Werewolves, 2 Seer, 3 Hunter, 4 Witch, 5 Cupid, 6 Little Girl, 7 Thief; the middle holds two Simple Villagers
const FULL: RoleKey[] = ["werewolf", "werewolf", "seer", "hunter", "witch", "cupid", "littleGirl", "thief", "villager", "villager"]

describe("the Thief (p. 9)", () => {
  it("may keep their card, and is then a Simple Villager in all but name", () => {
    const s = act(rigged(FULL), { type: "steal", playerId: id(rigged(FULL), 7), card: null })
    expect(s.phase).toBe("cupid")
    expect(s.held[7]).toBe(7)
  })

  it("may take a card of the middle, and plays that character", () => {
    const start = rigged(["werewolf", "werewolf", "seer", "hunter", "witch", "cupid", "littleGirl", "thief", "werewolf", "villager"])
    const wolfId = start.ids[8]!
    const step = said(start, { type: "steal", playerId: id(start, 7), card: wolfId })
    expect(step.state.held[7]).toBe(8)
    expect(step.state.middle).toContain(7)
    expect(step.events).toEqual([{ event: { type: "stole", card: { id: wolfId, type: "werewolf" } }, to: [id(start, 7)] }])
  })

  it("must take a Werewolf when both cards of the middle are Werewolves", () => {
    const start = rigged(["villager", "werewolf", "seer", "hunter", "witch", "cupid", "littleGirl", "thief", "werewolf", "werewolf"])
    expect(() => act(start, { type: "steal", playerId: id(start, 7), card: null })).toThrow("MUST_TAKE_WEREWOLF")
    const forced = timeout(start)
    expect(ROLE_KEYS[forced.cards[forced.held[7]!]!]).toBe("werewolf")
  })

  it("is the only one who may act in the Thief's step", () => {
    expect(() => act(rigged(FULL), { type: "steal", playerId: id(rigged(FULL), 2), card: null })).toThrow("NOT_YOUR_TURN")
  })
})

describe("Cupid and the lovers (pp. 6, 12)", () => {
  const cupid = until(rigged(FULL), "cupid")

  it("tells the two lovers and Cupid, and nobody else", () => {
    const step = said(cupid, { type: "couple", playerId: id(cupid, 5), targets: [id(cupid, 2), id(cupid, 0)] })
    expect(step.state.lovers).toEqual([0, 2])
    expect(step.events).toEqual([{ event: { type: "lovers", seats: [0, 2] }, to: [id(cupid, 0), id(cupid, 2), id(cupid, 5)] }])
    expect(playerView(step.state, id(cupid, 0)).me?.lover).toBe(id(cupid, 2))
    expect(playerView(step.state, id(cupid, 3)).me?.lover).toBeNull()
  })

  it("may choose themselves, never the same player twice", () => {
    expect(act(cupid, { type: "couple", playerId: id(cupid, 5), targets: [id(cupid, 5), id(cupid, 1)] }).lovers).toEqual([1, 5])
    expect(() => act(cupid, { type: "couple", playerId: id(cupid, 5), targets: [id(cupid, 1), id(cupid, 1)] })).toThrow("INVALID_TARGET")
  })

  it("are drawn when Cupid lets the time run out", () => {
    expect(timeout(cupid).lovers).toHaveLength(2)
  })
})

describe("the Seer (p. 13)", () => {
  it("sees one card, and only the Seer reads it", () => {
    const seer = until(rigged(FULL), "seer")
    const step = said(seer, { type: "see", playerId: id(seer, 2), target: id(seer, 1) })
    expect(step.events).toEqual([{ event: { type: "seen", seat: 1, card: { id: seer.ids[1], type: "werewolf" } }, to: [id(seer, 2)] }])
    expect(step.state.phase).toBe("wolves")
  })
})

describe("the Werewolves (pp. 4, 13, 19)", () => {
  const wolves = until(rigged(FULL, { thief: false, cupid: false }), "wolves")

  it("end their step at once when they all point at the same Villager", () => {
    const one = act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) })
    expect(one.phase).toBe("wolves")
    const both = act(one, { type: "bite", playerId: id(wolves, 1), target: id(wolves, 3) })
    expect(both.phase).toBe("witch")
    expect(both.victim).toBe(3)
  })

  it("see what the others point at, and may point again", () => {
    const one = act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) })
    expect(playerView(one, id(wolves, 1)).me?.picks).toEqual([{ playerId: id(wolves, 0), target: id(wolves, 3) }, { playerId: id(wolves, 1), target: null }])
    const changed = act(one, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 4) })
    expect(changed.picks[id(wolves, 0)]).toBe(4)
  })

  it("kill nobody when they are split at the end of the time (p. 19)", () => {
    const split = act(act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) }), { type: "bite", playerId: id(wolves, 1), target: id(wolves, 4) })
    expect(split.phase).toBe("wolves")
    expect(timeout(split).victim).toBeNull()
  })

  it("still have a victim when none of them pointed at all, drawn among the players they may choose", () => {
    const victim = timeout(wolves).victim
    expect(victim).not.toBeNull()
    expect([0, 1]).not.toContain(victim)
  })

  it("kill the player most of them point at when the time runs out", () => {
    const three = until(rigged(["werewolf", "werewolf", "werewolf", "seer", "villager", "villager", "villager", "villager", "villager", "villager", "villager", "villager"], { thief: false, cupid: false }), "wolves")
    const picked = act(act(three, { type: "bite", playerId: id(three, 0), target: id(three, 4) }), { type: "bite", playerId: id(three, 1), target: id(three, 4) })
    expect(timeout(picked).alive[4]).toBe(false)
  })

  it("may not choose a Werewolf, a dead player or their own lover", () => {
    expect(() => act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 1) })).toThrow("INVALID_TARGET")
    const lovers = { ...wolves, lovers: [0, 3] }
    expect(() => act(lovers, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) })).toThrow("INVALID_TARGET")
  })

  it("tell nobody but the Werewolves whom they chose", () => {
    const one = act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) })
    const step = said(one, { type: "bite", playerId: id(wolves, 1), target: id(wolves, 3) })
    expect(step.events).toEqual([{ event: { type: "victim", seat: 3 }, to: [id(wolves, 0), id(wolves, 1)] }])
  })
})

describe("the Little Girl (p. 8, reading 'Spying online')", () => {
  const wolves = until(rigged(FULL, { thief: false, cupid: false }), "wolves")

  it("sees what the Werewolves point at, not who points, and they see that someone spies", () => {
    const spying = act(act(wolves, { type: "spy", playerId: id(wolves, 6) }), { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) })
    expect(playerView(spying, id(wolves, 6)).me?.peek).toEqual([id(wolves, 3)])
    expect(playerView(spying, id(wolves, 0)).me?.spying).toBe(true)
    expect(playerView(spying, id(wolves, 2)).me?.peek).toEqual([])
  })

  it("is caught now and then, and then dies instead of the victim", () => {
    let caught = 0
    const tries = 200
    for (let i = 0; i < tries; i++) {
      const spying = act({ ...wolves, rng: (i * 2_654_435_761) >>> 0 }, { type: "spy", playerId: id(wolves, 6) })
      const both = act(act(spying, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) }), { type: "bite", playerId: id(wolves, 1), target: id(wolves, 3) })
      if (both.victim === 6) caught++
      else expect(both.victim).toBe(3)
    }
    expect(caught / tries).toBeGreaterThan(1 / CAUGHT_ONE_IN - 0.1)
    expect(caught / tries).toBeLessThan(1 / CAUGHT_ONE_IN + 0.1)
  })

  it("spies once a night, and only while the Werewolves choose", () => {
    expect(() => act(act(wolves, { type: "spy", playerId: id(wolves, 6) }), { type: "spy", playerId: id(wolves, 6) })).toThrow("NOT_YOUR_TURN")
    expect(() => act(until(wolves, "witch"), { type: "spy", playerId: id(wolves, 6) })).toThrow("INVALID_PHASE")
  })
})

describe("the Witch (pp. 7, 14)", () => {
  const witch = (() => {
    const wolves = until(rigged(FULL, { thief: false, cupid: false }), "wolves")
    return act(act(wolves, { type: "bite", playerId: id(wolves, 0), target: id(wolves, 3) }), { type: "bite", playerId: id(wolves, 1), target: id(wolves, 3) })
  })()

  it("is shown the victim", () => {
    expect(playerView(witch, id(witch, 4)).me?.victim).toBe(id(witch, 3))
    expect(playerView(witch, id(witch, 2)).me?.victim).toBeNull()
  })

  it("saves the victim with her healing potion, once in the game", () => {
    const healed = act(witch, { type: "potion", playerId: id(witch, 4), heal: true, poison: null })
    expect(healed.alive[3]).toBe(true)
    expect(healed.heal).toBe(false)
    expect(healed.phase).toBe("debate")
  })

  it("may heal and poison the same night: then the poisoned player dies alone", () => {
    const both = act(witch, { type: "potion", playerId: id(witch, 4), heal: true, poison: id(witch, 0) })
    expect(both.alive[3]).toBe(true)
    expect(both.alive[0]).toBe(false)
    expect([both.heal, both.poison]).toEqual([false, false])
  })

  it("lets two players die in a night with the poison", () => {
    const two = act(witch, { type: "potion", playerId: id(witch, 4), heal: false, poison: id(witch, 7) })
    expect([two.alive[3], two.alive[7]]).toEqual([false, false])
  })

  it("may not use a potion twice", () => {
    expect(() => act({ ...witch, heal: false }, { type: "potion", playerId: id(witch, 4), heal: true, poison: null })).toThrow("POTION_USED")
    expect(() => act({ ...witch, poison: false }, { type: "potion", playerId: id(witch, 4), heal: false, poison: id(witch, 0) })).toThrow("POTION_USED")
  })
})

describe("hiding who acts at night (reading 'Hiding who is still alive at night')", () => {
  it("calls the step of a character in the middle, for a few seconds drawn from the state", () => {
    // the Seer lies in the middle: the Seer's step is still called
    const s = until(rigged(["werewolf", "werewolf", "villager", "hunter", "witch", "cupid", "littleGirl", "thief", "seer", "villager"]), "seer")
    expect(s.timer!.seconds).toBeGreaterThanOrEqual(IDLE_SECONDS.min)
    expect(s.timer!.seconds).toBeLessThanOrEqual(IDLE_SECONDS.max)
    expect(timedOut(s).state.phase).toBe("wolves")
  })

  it("waits for nobody at night, so that nobody learns who acts", () => {
    const s = until(rigged(FULL), "seer")
    expect(s.timer!.seconds).toBe(NIGHT_SECONDS)
    expect(playerView(s, id(s, 3)).players.every((seat) => !seat.done)).toBe(true)
  })
})

import { describe, expect, it } from "vitest"
import type { CardKey } from "./catalogue"
import { act, cardIn, layout, names, playKey, refusal, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// Playing a card (booklet, pp. 7–8, 10–11): following the lead suit, the special cards played on any turn, leading with a special card, and the Tigress declared as she is played.

/** Three players, Ann leads (Cid dealt), every bid made: Bob's and Cid's hands are the test's. */
function table(bob: CardKey[], cid: CardKey[], ann: CardKey[] = ["parrot-10", "escape", "map-12"]): State {
  return layout({ hands: [ann, bob, cid], bids: [1, 1, 1] })
}

/** The faces a seat may play now. */
const playable = (s: State, playerId: string) => names(s, viewOf(s, playerId).me!.playable)

describe("following suit (pp. 7–8)", () => {
  it("makes a player who plays a suited card play the lead suit when they hold it", () => {
    let s = table(["parrot-2", "map-9", "chest-4"], ["chest-1", "chest-2", "chest-3"])
    s = playKey(s, "ann", "parrot-10")
    expect(playable(s, "bob")).toEqual(["parrot-2"])
    expect(refusal(() => playKey(s, "bob", "map-9"))).toBe("MUST_FOLLOW_SUIT")
    expect(waiting(playKey(s, "bob", "parrot-2"))).toEqual(["cid"])
  })

  it("lets a special card be played on any turn, also by a player who holds the lead suit (pp. 7, 10)", () => {
    let s = table(["parrot-2", "pirate-rosie", "escape"], ["chest-1", "chest-2", "chest-3"])
    s = playKey(s, "ann", "parrot-10")
    expect(playable(s, "bob")).toEqual(["parrot-2", "pirate-rosie", "escape"])
    expect(waiting(playKey(s, "bob", "escape"))).toEqual(["cid"])
  })

  it("treats the Jolly Roger as a suit like the others when it is led", () => {
    let s = table(["jolly-roger-3", "parrot-5", "map-6"], ["chest-1", "chest-2", "chest-3"], ["jolly-roger-12", "escape", "map-12"])
    s = playKey(s, "ann", "jolly-roger-12")
    expect(playable(s, "bob")).toEqual(["jolly-roger-3"])
    expect(refusal(() => playKey(s, "bob", "parrot-5"))).toBe("MUST_FOLLOW_SUIT")
  })

  it("lets a player with none of the lead suit play any card: a trump, another standard suit, a special card (p. 8)", () => {
    let s = table(["map-9", "jolly-roger-2", "mermaid-alyra"], ["chest-1", "chest-2", "chest-3"])
    s = playKey(s, "ann", "parrot-10")
    expect(playable(s, "bob")).toEqual(["map-9", "jolly-roger-2", "mermaid-alyra"])
  })
})

describe("leading with a special card (p. 11)", () => {
  it("leaves the lead to the next card after an Escape: the suit it sets must then be followed", () => {
    let s = table(["map-3", "parrot-4", "chest-9"], ["map-1", "parrot-2", "chest-5"])
    s = playKey(s, "ann", "escape")
    expect(viewOf(s, null).phase).toEqual({ kind: "play", player: "bob", led: null })
    expect(playable(s, "bob")).toEqual(["map-3", "parrot-4", "chest-9"])
    s = playKey(s, "bob", "parrot-4")
    expect(viewOf(s, null).phase).toEqual({ kind: "play", player: "cid", led: "parrot" })
    expect(playable(s, "cid")).toEqual(["parrot-2"])
  })

  it("leaves the trick with no lead suit when a character card leads: every card may be played", () => {
    let s = table(["map-3", "parrot-4", "chest-9"], ["map-1", "parrot-2", "chest-5"], ["pirate-bendt", "escape", "map-11"])
    s = playKey(s, "ann", "pirate-bendt")
    expect(playable(s, "bob")).toEqual(["map-3", "parrot-4", "chest-9"])
    s = playKey(s, "bob", "parrot-4")
    expect(viewOf(s, null).phase).toMatchObject({ led: null })
    expect(playable(s, "cid")).toEqual(["map-1", "parrot-2", "chest-5"])
  })

  it("leaves the trick with no lead suit when a character card comes first after an Escape (reading 2)", () => {
    let s = table(["mermaid-sirena", "parrot-4", "chest-9"], ["map-1", "parrot-2", "chest-5"])
    s = playKey(s, "ann", "escape")
    s = playKey(s, "bob", "mermaid-sirena")
    expect(viewOf(s, null).phase).toMatchObject({ led: null })
    expect(playable(s, "cid")).toEqual(["map-1", "parrot-2", "chest-5"])
  })
})

describe("the Tigress (p. 10)", () => {
  const withTigress = () => table(["tigress", "parrot-4", "chest-9"], ["pirate-rosie", "parrot-2", "chest-5"], ["parrot-10", "escape", "map-12"])

  it("is played as her player declares: a Pirate, who takes a trick of suited cards", () => {
    let s = withTigress()
    s = playKey(s, "ann", "parrot-10")
    s = playKey(s, "bob", "tigress", "pirate")
    expect(s.trick.at(-1)?.as).toBe("pirate")
    s = playKey(s, "cid", "parrot-2")
    expect(viewOf(s, null).lastTrick?.winner).toBe("bob")
  })

  it("as a Pirate ranks with the Pirates: the first one played wins", () => {
    let s = withTigress()
    s = playKey(s, "ann", "parrot-10")
    s = playKey(s, "bob", "tigress", "pirate")
    s = playKey(s, "cid", "pirate-rosie")
    expect(viewOf(s, null).lastTrick?.winner).toBe("bob")
  })

  it("as an Escape loses to every other card", () => {
    let s = withTigress()
    s = playKey(s, "ann", "parrot-10")
    s = playKey(s, "bob", "tigress", "escape")
    s = playKey(s, "cid", "parrot-2")
    expect(viewOf(s, null).lastTrick?.winner).toBe("ann")
    expect(viewOf(s, null).lastTrick?.plays.map((play) => play.as ?? "-")).toEqual(["-", "escape", "-"])
  })

  it("as an Escape that leads leaves the lead to the next card, and as a Pirate that leads leaves no lead suit (p. 11)", () => {
    const leading = (as: "pirate" | "escape") => {
      const s = layout({ hands: [["tigress", "escape"], ["parrot-4", "chest-9"], ["parrot-2", "map-5"]], bids: [1, 0, 0] })
      return playKey(playKey(s, "ann", "tigress", as), "bob", "parrot-4")
    }
    expect(playable(leading("escape"), "cid")).toEqual(["parrot-2"])
    expect(playable(leading("pirate"), "cid")).toEqual(["parrot-2", "map-5"])
  })

  it("must be declared a Pirate or an Escape: anything else is refused with INVALID_CHOICE", () => {
    let s = withTigress()
    s = playKey(s, "ann", "parrot-10")
    const card = cardIn(s, "bob", "tigress")
    expect(refusal(() => act(s, { type: "play", playerId: "bob", card }))).toBe("INVALID_CHOICE")
    expect(refusal(() => act(s, { type: "play", playerId: "bob", card, as: "mermaid" as never }))).toBe("INVALID_CHOICE")
  })

  it("is the only card whose declaration is read: another card ignores one", () => {
    let s = withTigress()
    s = act(s, { type: "play", playerId: "ann", card: cardIn(s, "ann", "parrot-10"), as: "pirate" })
    expect(s.trick[0]).not.toHaveProperty("as")
    expect(viewOf(s, null).trick[0]).not.toHaveProperty("as")
  })
})

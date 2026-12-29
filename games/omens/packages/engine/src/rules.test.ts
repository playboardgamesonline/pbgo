import { describe, expect, it } from "vitest"
import { ABSOLUTES, CARD_KEYS, type CardKey, coloursOf, valueOf } from "./catalogue"
import { roundWinnerOf } from "./machine"
import { teamsOf } from "./round"
import { setupGame, setupStep } from "./setup"
import { act, choose, discarded, handOf, inFront, layout, play, players, refusal, seedOf, take } from "./test-utils"
import type { State } from "./types"
import { playerView } from "./view"

const NAMES = ["ann", "bob", "cid", "dee", "eve", "fay"]
/** Cards of no effect on the tests, to fill the hands. */
const FILL: CardKey[] = ["absolute-31", "absolute-32", "absolute-33", "absolute-34", "absolute-35", "absolute-30"]

/** A bout of end-of-bout cards, one per player: what is discarded and who starts the next. */
function bout(...cards: CardKey[]) {
  let s = layout(cards.map((card, i) => [card, FILL[i]!, i === 0 ? "secret" : (["jealousy", "wrath", "betrayal", "law", "dream"] as const)[i - 1]!]))
  cards.forEach((card, i) => (s = play(s, NAMES[i]!, card)))
  return s
}

describe("the cards", () => {
  it("are 35, worth 1 to 35, of the colours of the player aid", () => {
    expect(CARD_KEYS.map(valueOf)).toEqual(Array.from({ length: 35 }, (_, i) => i + 1))
    const count = (colour: string) => CARD_KEYS.filter((key) => (coloursOf(key) as readonly string[]).includes(colour)).length
    expect([count("green"), count("yellow"), count("red"), count("blue")]).toEqual([9, 9, 9, 11])
    expect(ABSOLUTES).toHaveLength(6)
  })
})

describe("the start", () => {
  it("makes the teams from the Absolutes", () => {
    expect(teamsOf(["absolute-31", "absolute-35", "absolute-30", "absolute-33"])).toEqual([1, 0, 0, 1])
    expect(teamsOf(["absolute-35", "absolute-30", "absolute-31", "absolute-32", "absolute-34"])).toEqual([0, 0, 1, 1, 1])
    expect(teamsOf(["absolute-30", "absolute-31", "absolute-32", "absolute-33", "absolute-34", "absolute-35"])).toEqual([0, 1, 2, 2, 1, 0])
  })

  it.each([4, 5, 6])("deals the hands at %i players, an Absolute in each, and the highest starts", (n) => {
    const { state: s, events } = setupStep({ players: players(n), seed: seedOf(n) })
    s.teams.forEach((team, seat) => {
      const mates = s.teams.filter((other) => other === team).length
      expect(s.hands[seat]).toHaveLength(n === 4 ? 5 : n === 6 ? 4 : mates === 3 ? 5 : 4)
      expect(handOf(s, seat).filter((key) => key.startsWith("absolute"))).toHaveLength(1)
    })
    expect(s.cards).toHaveLength(29 + n)
    const top = s.seats.map((_, seat) => valueOf(handOf(s, seat).at(-1)!))
    expect(top[s.starter]).toBe(Math.max(...top))
    expect(events[0]!.event.kind).toBe("teams")
  })

  it("seats four to six", () => {
    expect(refusal(() => setupGame({ players: players(3) }))).toBe("INVALID_PLAYERS")
  })
})

describe("the end of a bout", () => {
  it("plays the example of the booklet", () => {
    // Day, Feast, Summer, Calm, Secret, Death: Secret wins (and Day), Calm (a red card, and Death), Summer (the only yellow)
    let s = layout([
      ["day", "absolute-30"],
      ["feast", "absolute-31"],
      ["summer", "absolute-32"],
      ["calm", "absolute-33"],
      ["secret", "absolute-34"],
      ["death", "absolute-35"],
    ].map((hand, i) => [...hand, (["life", "love", "hope", "spring", "lie", "riddle"] as const)[i]!]) as CardKey[][])
    for (const [who, card] of [["ann", "day"], ["bob", "feast"], ["cid", "summer"], ["dee", "calm"], ["eve", "secret"]] as const) s = play(s, who, card)
    s = act(s, { type: "secret", playerId: "eve", target: "ann", way: "show" })
    s = choose(s, "eve", "lie")
    s = play(s, "fay", "death")
    expect(discarded(s)).toEqual(["calm", "secret", "summer"])
    expect(s.starter).toBe(4)
    expect(handOf(s, 0)).toEqual(["life", "day", "absolute-30"])
  })

  it.each<[string, CardKey[], CardKey[]]>([
    ["Life: the highest green", ["life", "calm", "lie", "day"], ["calm", "day", "lie"]],
    ["Death: the lowest green", ["death", "love", "night", "summer"], ["love", "night", "summer"]],
    ["Love: another green", ["love", "feast", "summer", "truth"], ["love", "summer", "truth"]],
    ["Friendship: a yellow", ["friendship", "luck", "fear", "day"], ["day", "friendship"]],
    ["Feast: a blue", ["feast", "sadness", "winter", "hope"], ["feast", "sadness"]],
    ["Hope: the lowest", ["hope", "day", "harmony", "pride"], ["hope", "pride"]],
    ["Spring: the only green", ["spring", "day", "autumn", "pride"], ["pride", "spring"]],
    ["Autumn: the only red", ["autumn", "hope", "death", "feast"], ["autumn", "feast"]],
    ["Mischief is of every colour", ["mischief", "life", "summer", "feast"], ["feast", "mischief"]],
    ["Mirror: the lowest wins, Sadness ignored", ["mirror", "sadness", "love", "day"], ["day", "love"]],
    ["Winter: every yellow but Fear", ["winter", "fear", "mirror", "riddle"], ["mirror", "riddle"]],
    ["Harmony cannot discard Fear", ["harmony", "fear", "day", "night"], ["day", "night"]],
    ["Fear leaves by winning", ["fear", "life", "love", "calm"], ["calm", "fear", "love"]],
  ])("%s", (_, cards, gone) => {
    expect(discarded(bout(...cards))).toEqual(gone)
  })

  it("Sadness gives the bout to the second highest", () => {
    const s = bout("sadness", "day", "death", "pride")
    expect(s.bouts).toEqual([0, 0, 0, 1])
  })

  it("Pride has the player on its left start, whoever wins", () => {
    expect(bout("pride", "winter", "death", "day").starter).toBe(1)
  })
})

describe("Luck", () => {
  const start = () => layout([["luck", "life", "fear"], ["truth", "absolute-30", "love"], ["summer", "absolute-31", "hope"], ["death", "absolute-32", "feast"]])
  const luckOut = () => {
    let s = layout([["luck", "life", "fear"], ["winter", "absolute-30", "love"], ["day", "absolute-31", "hope"], ["death", "absolute-32", "feast"]])
    for (const [who, card] of [["ann", "luck"], ["bob", "winter"], ["cid", "day"], ["dee", "death"]] as const) s = play(s, who, card)
    return s
  }

  it("asks for a card of the hand once it is discarded, never Fear", () => {
    const s = luckOut()
    expect(s.stage).toEqual({ kind: "luck", seat: 0 })
    expect(refusal(() => choose(s, "ann", "fear"))).toBe("FEAR_STAYS")
    const next = choose(s, "ann", "life")
    // Ann has Fear alone: her team wins the round
    expect(next.sheet).toEqual([{ team: 0, seat: 0 }])
  })

  it("asks for nothing when it stays", () => {
    let s = start()
    for (const [who, card] of [["ann", "luck"], ["bob", "truth"], ["cid", "summer"], ["dee", "death"]] as const) s = play(s, who, card)
    expect(s.stage.kind).toBe("play")
    expect(handOf(s, 0)).toContain("luck")
  })
})

describe("the lightning", () => {
  const HANDS: CardKey[][] = [
    ["dream", "law", "secret"],
    ["wrath", "life", "absolute-30"],
    ["betrayal", "love", "winter"],
    ["jealousy", "calm", "day"],
  ]

  it("the Dream has another player play in front of its player, who resolves the card", () => {
    let s = play(layout(HANDS), "ann", "dream", "cid")
    expect(playerView(s, "cid").phase).toEqual({ kind: "play", player: "cid", front: "ann" })
    s = play(s, "cid", "betrayal")
    // Betrayal lies in front of Ann: she resolves it, on the Dream in front of Cid
    expect(s.stage).toEqual({ kind: "betrayal", seat: 0 })
    s = take(s, "ann", "cid")
    expect(refusal(() => choose(s, "ann", "dream"))).toBe("ANOTHER_CARD")
    s = choose(s, "ann", "law")
    expect(s.stage).toEqual({ kind: "law", seat: 2 })
    s = act(s, { type: "law", playerId: "cid", side: "lower" })
    // Cid has a card in front of him, so Bob plays, then Dee
    expect(s.stage).toEqual({ kind: "play", seat: 1, front: 1 })
    expect(refusal(() => play(s, "bob", "wrath"))).toBe("LAW_LOWER")
    s = play(s, "bob", "life")
    expect(s.stage).toEqual({ kind: "play", seat: 3, front: 3 })
    expect(inFront(s)).toEqual({ ann: "betrayal", cid: "law", bob: "life" })
  })

  it("the Dream does nothing in front of its own player, and only it is played elsewhere", () => {
    const s = layout(HANDS)
    expect(play(s, "ann", "dream").stage).toEqual({ kind: "play", seat: 1, front: 1 })
    expect(refusal(() => play(s, "ann", "law", "bob"))).toBe("INVALID_TARGET")
  })

  it("Wrath has the player play another card, and lifts the Law", () => {
    let s = act(play(layout(HANDS), "ann", "law"), { type: "law", playerId: "ann", side: "higher" })
    s = take(play(s, "bob", "wrath"), "bob", "ann")
    expect(s.law).toBeNull()
    expect(refusal(() => play(s, "ann", "law"))).toBe("ANOTHER_CARD")
    s = play(s, "ann", "dream", "dee")
    expect(s.stage).toEqual({ kind: "play", seat: 3, front: 0 })
  })

  it("the Law lets a player who cannot obey play any card", () => {
    let s = layout([["law", "life"], ["life", "love", "calm"], ["day", "hope"], ["death", "feast"]])
    s = act(play(s, "ann", "law"), { type: "law", playerId: "ann", side: "higher" })
    expect(play(s, "bob", "calm").table).toHaveLength(2)
  })

  it("Jealousy changes places, and the card taken is not played again", () => {
    let s = layout([["law", "life", "hope"], ["jealousy", "love", "calm"], ["day", "lie", "death"], ["pride", "feast", "luck"]])
    s = act(play(s, "ann", "law"), { type: "law", playerId: "ann", side: "higher" })
    s = take(play(s, "bob", "jealousy"), "bob", "ann")
    expect(inFront(s)).toEqual({ ann: "jealousy", bob: "law" })
    // The Law still binds, as it was announced
    expect(s.law).toBe("higher")
    expect(s.stage).toEqual({ kind: "play", seat: 2, front: 2 })
  })

  it("an effect with nothing to take is skipped", () => {
    const s = layout([["jealousy", "life"], ["love", "calm"], ["day", "hope"], ["death", "feast"]])
    expect(play(s, "ann", "jealousy").stage).toEqual({ kind: "play", seat: 1, front: 1 })
  })

  it("the Secret and the Absolute tell only the two", () => {
    let s = act(play(layout(HANDS), "ann", "secret"), { type: "secret", playerId: "ann", target: "dee", way: "ask" })
    expect(s.stage).toEqual({ kind: "secret-show", seat: 3, to: 0 })
    s = choose(s, "dee", "day")
    s = act(play(s, "bob", "absolute-30"), { type: "absolute", playerId: "bob", target: "ann" })
    s = choose(s, "bob", "life")
    s = choose(s, "bob", "wrath")
    expect(playerView(s, "ann").players[1]!.ready).toBe(true)
    expect(JSON.stringify(playerView(s, "ann"))).not.toContain("wrath")
    s = choose(s, "ann", "dream")
    expect(handOf(s, 0)).toEqual(["law", "wrath"])
    expect(handOf(s, 1)).toEqual(["life", "dream"])
  })
})

describe("the end of a round", () => {
  it("goes to an empty hand, else to the highest last card", () => {
    expect(roundWinnerOf(layout([["absolute-30"], ["life"], ["calm", "day"], []]))).toBe(3)
    expect(roundWinnerOf(layout([["lie"], ["absolute-31"], ["calm", "day"], ["love", "death"]]))).toBe(1)
    expect(roundWinnerOf(layout([["lie", "hope"], ["love", "absolute-31"], ["calm", "day"], ["life", "death"]]))).toBeNull()
  })

  it("shuffles the Absolutes with the rest, keeps the teams, and the winner starts", () => {
    let s: State = layout([["pride", "love"], ["life", "summer", "hope"], ["calm", "death", "lie"], ["feast", "truth", "day"]])
    for (const [who, card] of [["ann", "pride"], ["bob", "hope"], ["cid", "death"], ["dee", "truth"]] as const) s = play(s, who, card)
    expect(s.sheet).toEqual([{ team: 0, seat: 0 }])
    const next = act(s, { type: "deal", playerId: "ann" })
    expect(next.starter).toBe(0)
    expect(next.teams).toEqual(s.teams)
    expect(next.hands.map((hand) => hand.length)).toEqual([5, 5, 5, 5])
  })
})

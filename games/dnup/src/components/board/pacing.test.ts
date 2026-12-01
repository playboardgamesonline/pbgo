import type { CardKey, DnupEvent, Face } from "@dnup/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, timelineOf } from "./pacing"

const face = (id: number, type: CardKey, turned = false): Face => {
  const [top, bottom] = type.split("-").map(Number) as [number, number]
  return { id, type, turned, value: turned ? bottom : top }
}
const lines = (v: number, ...events: DnupEvent[]): LogLine<DnupEvent>[] => events.map((event) => ({ v, event }))

describe("the pace of a move", () => {
  it("paces only the last move: the lines of the moves before it are not played again", () => {
    const log = [...lines(1, { kind: "play", by: "a", area: 0, cards: [face(1, "3-4")] }), ...lines(2, { kind: "rotate", by: "b" })]
    const timeline = timelineOf(log)
    expect(timeline.v).toBe(2)
    expect(timeline.entrances.size).toBe(0)
  })

  it("sends a set played out of its player's hand, and the set discarded as the next turn begins to the pile once it has landed", () => {
    const played = [face(1, "5-7"), face(2, "5-8")]
    const discarded = [face(3, "2-4")]
    const timeline = timelineOf(lines(4, { kind: "play", by: "a", area: 0, cards: played }, { kind: "discard", by: "b", area: 0, cards: discarded }))
    expect(timeline.entrances.get(1)).toEqual({ kind: "hand", by: "a", played: 2, delay: 0 })
    expect(timeline.discards).toEqual([{ face: discarded[0], from: { kind: "set", owner: "b", area: 0, index: 0, size: 1, turned: false, delay: PACE_SETTINGS.play } }])
    expect(timeline.settle).toBeCloseTo(PACE_SETTINGS.play + PACE_SETTINGS.landing)
  })

  it("brings a set taken into the hand of its taker: by its new ids for the taker, who reads them, and as backs for the others", () => {
    const cards = [face(5, "2-5"), face(6, "2-9")]
    const mine = timelineOf(lines(3, { kind: "take", by: "a", target: "b", area: 1, cards, fresh: [40, 41] }))
    expect(mine.entrances.get(41)).toEqual({ kind: "set", owner: "b", area: 1, index: 1, size: 2, turned: false, delay: 0 })
    expect(mine.backs.get("a")?.owner).toBe("b")
    const theirs = timelineOf(lines(3, { kind: "take", by: "a", target: "b", area: 1, cards }))
    expect(theirs.entrances.size).toBe(0)
    expect(theirs.backs.get("a")).toEqual({ kind: "set", owner: "b", area: 1, index: 0, size: 2, turned: false, delay: 0 })
  })

  it("sends a set beaten back into its player's hand, or to the pile when that player has played their last cards (p. 2)", () => {
    const cards = [face(7, "3-6", true)]
    const back = timelineOf(lines(5, { kind: "play", by: "a", area: 0, cards: [face(8, "7-6")] }, { kind: "beaten", owner: "b", area: 0, cards, to: "hand", fresh: [50] }))
    expect(back.entrances.get(50)).toMatchObject({ kind: "set", owner: "b", turned: true, delay: PACE_SETTINGS.play })
    const gone = timelineOf(lines(5, { kind: "beaten", owner: "b", area: 0, cards, to: "discard" }))
    expect(gone.discards.map(({ face: card }) => card.id)).toEqual([7])
    expect(gone.backs.size).toBe(0)
  })

  it("deals a round round the table, and holds the table until the last hand is dealt", () => {
    const timeline = timelineOf(lines(9, { kind: "round", number: 2, first: "a" }))
    expect(timeline.dealAt).toBeCloseTo(PACE_SETTINGS.round)
    expect(timeline.settle).toBeGreaterThan(PACE_SETTINGS.round + 13 * PACE_SETTINGS.dealCard)
  })

  it("waits for nothing for a visitor who asks for less motion", () => {
    const timeline = timelineOf(lines(2, { kind: "play", by: "a", area: 0, cards: [face(1, "3-4")] }), true)
    expect(timeline.settle).toBe(0)
  })
})

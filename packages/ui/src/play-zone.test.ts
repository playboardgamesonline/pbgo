import { describe, expect, it } from "vitest"
import { GAME_SLOT_BASE, gameSlotsFor, layoutRow, PLAY_ZONE_LABELS, PLAY_ZONE_MODES, placesFor, searchModeOf, SLOT_BASE, SLOT_COLUMNS, SLOT_LINE_NARROW, SLOT_LINE_WIDE, slotColumns } from "./play-zone"
import { QUEUE_MODE_LABELS } from "./queue"
import { MAX_SEATS } from "./tables"

const people = (cells: ReturnType<typeof layoutRow<string>>) => cells.map((cell) => cell.person)

describe("the modes of the play zone", () => {
  it("are three, the two searches first and Custom on their right: the tournaments are not a mode", () => {
    expect(PLAY_ZONE_MODES).toEqual(["normal", "ranked", "custom"])
  })

  it("name each mode, and the searches are named as the rest of the hub names them", () => {
    for (const mode of PLAY_ZONE_MODES) expect(PLAY_ZONE_LABELS[mode]).not.toBe("")
    expect(PLAY_ZONE_LABELS.normal).toBe(QUEUE_MODE_LABELS.normal)
    expect(PLAY_ZONE_LABELS.ranked).toBe(QUEUE_MODE_LABELS.ranked)
  })

  it("know which ones are a search", () => {
    expect(searchModeOf("normal")).toBe("normal")
    expect(searchModeOf("ranked")).toBe("ranked")
    expect(searchModeOf("custom")).toBeNull()
  })
})

describe("the row of places", () => {
  it("has at most a place for each seat of the largest table, so that a whole group has a place", () => {
    expect(SLOT_COLUMNS).toBe(MAX_SEATS)
    expect(SLOT_COLUMNS).toBe(12)
  })

  it("holds the visitor in the first place, then the others in the order they are given, then the free places", () => {
    expect(people(layoutRow(["you", "ann", "bob"], 5))).toEqual(["you", "ann", "bob", null, null])
    expect(people(layoutRow(["you"], 3))).toEqual(["you", null, null])
  })

  it("has exactly the places it is asked for, from one to twelve", () => {
    for (const size of [1, 2, 3, 5, 6, 9, 12]) expect(layoutRow(["you"], size)).toHaveLength(size)
  })

  it("holds all twelve places, whatever the game is", () => {
    const cells = layoutRow(["you"], SLOT_COLUMNS)
    expect(cells).toHaveLength(12)
    expect(cells.filter((cell) => cell.person === null)).toHaveLength(11)
  })

  it("is never smaller than the people in it, never larger than a table, and always has the visitor's place", () => {
    expect(layoutRow(["a", "b", "c"], 1)).toHaveLength(3)
    expect(layoutRow(["you"], 40)).toHaveLength(12)
    expect(layoutRow([], 0)).toHaveLength(1)
    expect(layoutRow([], Number.NaN)).toHaveLength(1)
  })

  it("leaves out a person beyond the twelfth", () => {
    const names = Array.from({ length: 15 }, (_, index) => `p${index}`)
    const cells = layoutRow(names, 15)
    expect(cells).toHaveLength(12)
    expect(cells[0]).toEqual({ person: "p0" })
    expect(cells[11]).toEqual({ person: "p11" })
  })
})

describe("the lines of the row of places", () => {
  it("keeps up to nine places on one line of a wide column", () => {
    for (let places = 1; places <= SLOT_LINE_WIDE; places++) expect(slotColumns(places, SLOT_LINE_WIDE)).toBe(places)
  })

  it("breaks more than nine into lines of the same length: two of five, two of six", () => {
    expect(slotColumns(10, SLOT_LINE_WIDE)).toBe(5)
    expect(slotColumns(11, SLOT_LINE_WIDE)).toBe(6)
    expect(slotColumns(12, SLOT_LINE_WIDE)).toBe(6)
  })

  it("has lines of five at the most in a narrow column, as even as they can be: twelve are three lines of four", () => {
    expect(slotColumns(5, SLOT_LINE_NARROW)).toBe(5)
    expect(slotColumns(6, SLOT_LINE_NARROW)).toBe(3)
    expect(slotColumns(8, SLOT_LINE_NARROW)).toBe(4)
    expect(slotColumns(12, SLOT_LINE_NARROW)).toBe(4)
  })

  it("never leaves a last line shorter than the others by more than one place", () => {
    for (const most of [SLOT_LINE_NARROW, SLOT_LINE_WIDE]) {
      for (let places = 1; places <= MAX_SEATS; places++) {
        const columns = slotColumns(places, most)
        const lines = Math.ceil(places / columns)
        expect(columns).toBeLessThanOrEqual(most)
        expect(lines * columns - places).toBeLessThan(lines)
      }
    }
  })
})

describe("how many places the row of a group has", () => {
  it("begins with five, however few people are in it", () => {
    expect(SLOT_BASE).toBe(5)
    for (const people of [0, 1, 2, 3, 4]) expect(placesFor(people)).toBe(5)
  })

  it("gets one more, free, as soon as every place is taken, at the right of the last", () => {
    expect(placesFor(5)).toBe(6)
    expect(placesFor(6)).toBe(7)
    expect(placesFor(7)).toBe(8)
    expect(placesFor(8)).toBe(9)
    expect(placesFor(11)).toBe(12)
  })

  it("never has more places than a table holds, so a full group has no free place", () => {
    expect(placesFor(12)).toBe(12)
    expect(placesFor(40)).toBe(12)
  })

  it("keeps a free place while there is room, and the visitor in the first place as it grows", () => {
    for (let count = 1; count < SLOT_COLUMNS; count++) {
      const cells = layoutRow(Array.from({ length: count }, (_, index) => `p${index}`), placesFor(count))
      expect(cells.filter((cell) => cell.person === null).length).toBeGreaterThan(0)
      expect(cells[0]).toEqual({ person: "p0" })
    }
  })

  it("is not thrown by a count that is not a whole number", () => {
    expect(placesFor(Number.NaN)).toBe(5)
    expect(placesFor(5.9)).toBe(6)
  })
})

describe("how many slots the row of games of a search has", () => {
  const MOST = 5

  it("begins with four, the games that are picked and the free slots after them, however few games are picked", () => {
    expect(GAME_SLOT_BASE).toBe(4)
    for (const games of [0, 1, 2, 3]) expect(gameSlotsFor(games, MOST)).toBe(4)
  })

  it("gets a fifth, free, as soon as the four are taken, the way the row of players gets its places", () => {
    expect(gameSlotsFor(4, MOST)).toBe(5)
  })

  it("never has more slots than a search takes games, so a full row has no free slot", () => {
    expect(gameSlotsFor(5, MOST)).toBe(5)
    expect(gameSlotsFor(40, MOST)).toBe(5)
  })

  it("keeps a free slot while the search can take another game", () => {
    for (let games = 0; games < MOST; games++) expect(gameSlotsFor(games, MOST) - games).toBeGreaterThan(0)
    expect(gameSlotsFor(MOST, MOST) - MOST).toBe(0)
  })

  it("has no more slots than a search takes when that is fewer than the base", () => {
    expect(gameSlotsFor(0, 3)).toBe(3)
  })

  it("is not thrown by a count that is not a whole number", () => {
    expect(gameSlotsFor(Number.NaN, MOST)).toBe(4)
    expect(gameSlotsFor(3.9, MOST)).toBe(4)
    expect(gameSlotsFor(4.9, MOST)).toBe(5)
  })
})

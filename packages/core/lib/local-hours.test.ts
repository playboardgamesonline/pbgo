import { describe, expect, it } from "vitest"
import { countryHoursOf, countryName, localHeatmapOf, localTime, peakLabel, peakOf, playingNowOf } from "./local-hours"

// Monday 14 December 2026, 12:00 UTC
const NOON = Date.UTC(2026, 11, 14, 12) / 1000

describe("localTime", () => {
  it("reads the day and the hour in the time zone, half hours included", () => {
    expect(localTime(NOON * 1000, "Asia/Manila")).toEqual({ day: 0, hour: 20, minute: 0 })
    expect(localTime(NOON * 1000, "Europe/Paris")).toEqual({ day: 0, hour: 13, minute: 0 })
    expect(localTime(NOON * 1000, "Asia/Kolkata")).toEqual({ day: 0, hour: 17, minute: 30 })
    expect(localTime(NOON * 1000, "America/New_York")).toEqual({ day: 0, hour: 7, minute: 0 })
  })

  it("crosses the day when the zone is ahead", () => {
    expect(localTime(Date.UTC(2026, 11, 14, 20), "Asia/Manila")).toEqual({ day: 1, hour: 4, minute: 0 })
  })

  it("answers null for a zone the runtime does not know", () => {
    expect(localTime(NOON * 1000, "Mars/Olympus")).toBeNull()
  })
})

describe("localHeatmapOf", () => {
  it("puts each player at their own local hour, and leaves out a row with no zone", () => {
    const cells = localHeatmapOf([
      { at: NOON, tz: "Asia/Manila", country: "PH", people: 3 },
      { at: NOON, tz: "Europe/Paris", country: "FR", people: 2 },
      { at: NOON, tz: null, country: null, people: 9 },
    ])
    expect(cells[0]![20]).toBe(3)
    expect(cells[0]![13]).toBe(2)
    expect(cells.flat().reduce((a, b) => a + b, 0)).toBe(5)
  })
})

describe("countryHoursOf", () => {
  it("sums each country in its local hours, the busiest first, with its main zone and peak", () => {
    const rows = [
      { at: NOON, tz: "Asia/Manila", country: "PH", people: 4 },
      { at: NOON + 3600, tz: "Asia/Manila", country: "PH", people: 2 },
      { at: NOON, tz: "Europe/Paris", country: "FR", people: 1 },
    ]
    const [ph, fr] = countryHoursOf(rows)
    expect(ph).toMatchObject({ country: "PH", name: "Philippines", tz: "Asia/Manila", people: 6, peak: 19 })
    expect(ph!.hours[20]).toBe(4)
    expect(fr).toMatchObject({ country: "FR", name: "France", people: 1 })
  })
})

describe("peakOf", () => {
  it("finds the three busiest hours in a row, round midnight too", () => {
    const hours = Array.from({ length: 24 }, () => 0)
    hours[23] = 5
    hours[0] = 5
    expect(peakOf(hours)).toBe(22)
    expect(peakOf(Array.from({ length: 24 }, () => 0))).toBeNull()
    expect(peakLabel(22)).toBe("22:00–01:00")
  })
})

describe("playingNowOf", () => {
  it("gives the clock of each zone now, the most people first", () => {
    const rows = [
      { tz: "Europe/Paris", country: "FR", people: 1 },
      { tz: "Asia/Manila", country: "PH", people: 3 },
      { tz: null, country: "US", people: 2 },
    ]
    expect(playingNowOf(rows, Date.UTC(2026, 11, 14, 6, 41))).toEqual([
      { country: "PH", name: "Philippines", tz: "Asia/Manila", people: 3, clock: "14:41" },
      { country: "FR", name: "France", tz: "Europe/Paris", people: 1, clock: "07:41" },
    ])
  })

  it("names a country, or says it is unknown", () => {
    expect(countryName("in")).toBe("India")
    expect(countryName(null)).toBe("Unknown")
  })
})

import { describe, expect, it } from "vitest"
import { lettering, LETTERING_WEIGHT, letteringOf } from "./lettering"
import { PLATE_FONT } from "./seat/seat"
import { TABLE_FONT } from "./seat/table-text"

const file = { url: "https://cdn.sanity.io/files/x/production/a.woff2", name: "a.woff2" }

describe("the lettering of the table", () => {
  it("is the fonts the game uploaded, each before the kit's own as its fallback", () => {
    const { display, body } = letteringOf({ fontDisplay: file, fontBody: file })
    expect(display).toBe(`"Site Title", ${PLATE_FONT}`)
    expect(body).toBe(`"Site Body", ${TABLE_FONT}`)
  })

  it("is the kit's own for a game that uploaded none, or when no game is shown", () => {
    expect(letteringOf({ fontDisplay: null, fontBody: null, fontAccent: null })).toEqual({ display: PLATE_FONT, body: TABLE_FONT, accent: PLATE_FONT, weight: LETTERING_WEIGHT })
    expect(letteringOf(null)).toEqual({ display: PLATE_FONT, body: TABLE_FONT, accent: PLATE_FONT, weight: LETTERING_WEIGHT })
  })

  it("follows each file on its own", () => {
    expect(letteringOf({ fontDisplay: file, fontBody: null, fontAccent: null })).toMatchObject({ display: `"Site Title", ${PLATE_FONT}`, body: TABLE_FONT })
    expect(letteringOf({ fontDisplay: null, fontBody: file, fontAccent: null })).toMatchObject({ display: PLATE_FONT, body: `"Site Body", ${TABLE_FONT}` })
  })

  it("writes the accent in the accent font the game uploaded, else in its display font", () => {
    expect(letteringOf({ fontDisplay: file, fontBody: file, fontAccent: file }).accent).toBe(`"Site Accent", "Site Title", ${PLATE_FONT}`)
    expect(letteringOf({ fontDisplay: file, fontBody: null, fontAccent: null }).accent).toBe(`"Site Title", ${PLATE_FONT}`)
    expect(letteringOf({ fontDisplay: null, fontBody: null, fontAccent: file }).accent).toBe(`"Site Accent", ${PLATE_FONT}`)
  })

  it("is the fonts the game brings itself, after the ones it uploaded", () => {
    const own = { display: '"Pica"', body: '"Garamond"' }
    expect(lettering({ display: false, body: false, own })).toMatchObject({ display: `"Pica", ${PLATE_FONT}`, body: `"Garamond", ${TABLE_FONT}`, accent: `"Pica", ${PLATE_FONT}` })
    expect(lettering({ display: true, body: false, own }).display).toBe(`"Site Title", "Pica", ${PLATE_FONT}`)
  })

  it("writes the figures in the family the game names for them, before any other", () => {
    expect(lettering({ display: true, body: false, own: { figures: '"Figures"' } }).display).toBe(`"Figures", "Site Title", ${PLATE_FONT}`)
  })

  it("is bold at 700", () => {
    expect(LETTERING_WEIGHT).toBe(700)
  })
})

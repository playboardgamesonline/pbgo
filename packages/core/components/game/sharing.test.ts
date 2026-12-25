import { afterEach, describe, expect, it, vi } from "vitest"
import { SOCIAL_NAMES } from "@pbgo/ui/brands"
import type { GameBinding } from "../../lib/binding"
import type { Locale } from "../../lib/i18n"
import { baseSkin, fill } from "../../lib/skin"
import { generateShareImage, shareImage, shareLogoSize, socialPostUrl, type ShareLook, type ShareRow, type ShareText } from "./sharing"

const ADA: ShareRow = { rank: 1, nickname: "Ada", color: "#d94f4f", total: 12, winner: true }
const BOB: ShareRow = { rank: 2, nickname: "Bob", color: "#4f8bd9", total: 7, winner: false }
const CY: ShareRow = { rank: 3, nickname: "Cy", color: "#4fd98b", total: -3, winner: false }

const LOOK: ShareLook = { logo: null, display: "Title", body: "Text", ground: "#101010", brand: "Brand", crown: "/crown.png" }
const SITE = "Play Board Games Online"

/** How many pictures the last stubbed canvas drew: with no logo and no photo of the table, the crown is the only one. */
let pictures = 0

/** The font each text of the last stubbed canvas was drawn in, in drawing order like the texts. */
let fonts: string[] = []

/** A `document` whose canvas records every text drawn on it, in drawing order; the rest of the 2D context does nothing. A letter is 0.4 of the size of its font wide. */
function stubDocument() {
  pictures = 0
  fonts = []
  const drawn: string[] = []
  const gradient = { addColorStop: () => {} }
  const properties: Record<string | symbol, unknown> = {}
  const context = new Proxy(properties, {
    get: (target, name) => {
      if (name === "fillText") return (text: string) => (fonts.push(String(target.font)), drawn.push(text))
      if (name === "measureText") return (text: string) => ({ width: text.length * 0.4 * Number(/(\d+)px/.exec(String(target.font))?.[1]) })
      if (name === "drawImage") return () => void (pictures += 1)
      if (name === "createLinearGradient" || name === "createRadialGradient") return () => gradient
      return name in target ? target[name] : () => {}
    },
    set: (target, name, value) => {
      target[name] = value
      return true
    },
  })
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toBlob: (done: (blob: Blob) => void) => done(new Blob(["png"], { type: "image/png" })),
  }
  vi.stubGlobal("Path2D", class {})
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 144
      naturalHeight = 140
      onload = () => {}
      set src(_: string) {
        queueMicrotask(() => this.onload())
      }
    },
  )
  vi.stubGlobal("document", { fonts: { load: async () => [] }, createElement: () => canvas, querySelector: () => null })
  vi.stubGlobal("window", { innerWidth: 1440, innerHeight: 900 })
  return drawn
}

/** What the page's `useText()` returns, built from the real texts of the language. */
function textsIn(locale: Locale): ShareText {
  const { texts } = baseSkin({} as GameBinding, locale)
  return (key, params) => fill(texts[key], params)
}

/** Every text of the image but the date, the third one: it follows the clock and the time zone of the machine. */
async function drawnTexts(locale: Locale, rows: ShareRow[], { lost = false, scored = true } = {}) {
  const drawn = stubDocument()
  await shareImage({ lines: rows, title: "Courtisans", lost, scored }, LOOK, null, locale, textsIn(locale))
  return drawn.filter((_, i) => i !== 2)
}

describe("shareImage", () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each<[Locale, string, string, string]>([
    ["fr", "12 points · Victoire", "7 pts", "-3 pts"],
    ["en", "12 points · Victory", "7 pts", "-3 pts"],
    ["es", "12 puntos · Victoria", "7 pts", "-3 pts"],
    ["de", "12 Punkte · Sieg", "7 Pkt.", "-3 Pkt."],
  ])("writes the headline and the points in the visitor's language (%s)", async (locale, headline, bob, cy) => {
    expect(await drawnTexts(locale, [ADA, BOB, CY])).toEqual(["Courtisans", SITE, "Ada", headline, "2", bob, "Bob", "3", cy, "Cy"])
  })

  it("names every winner and gives the points of the first one", async () => {
    const eve: ShareRow = { ...BOB, nickname: "Eve", total: 12, winner: true }
    expect(await drawnTexts("en", [ADA, eve])).toEqual(["Courtisans", SITE, "Ada", " & ", "Eve", "12 points · Victory"])
  })

  it("writes neither a score nor a rank for a game that counts no points", async () => {
    const rows = [{ ...ADA, total: 0 }, { ...BOB, total: 0 }]
    expect(await drawnTexts("fr", rows, { scored: false })).toEqual(["Courtisans", SITE, "Ada", "Victoire", "Bob"])
  })

  it("names nobody at the left when nobody won", async () => {
    expect(await drawnTexts("fr", [BOB])).toEqual(["Courtisans", SITE, "2", "7 pts", "Bob"])
  })

  it("cuts a name that is wider than its row", async () => {
    const texts = await drawnTexts("fr", [ADA, { ...BOB, nickname: "Bartholomew-Maximilian" }], { scored: false })
    expect(texts.at(-1)).toMatch(/^Bartholomew.*…$/)
  })

  it("draws every logo over about the same area, whatever its shape", () => {
    const area = ({ width, height }: { width: number; height: number }) => width * height
    expect(area(shareLogoSize(300, 200))).toBeCloseTo(area(shareLogoSize(1200, 400)))
    expect(shareLogoSize(3000, 100).width).toBeLessThanOrEqual(280)
    expect(shareLogoSize(100, 3000).height).toBeLessThanOrEqual(120)
  })

  it("says how long the game lasted, beside the date", async () => {
    const drawn = stubDocument()
    await shareImage({ lines: [ADA], title: "Courtisans", scored: true, seconds: 24 * 60 }, LOOK, null, "fr", textsIn("fr"))
    expect(drawn.slice(0, 3)).toEqual(["Courtisans", SITE, "24 min"])
  })

  describe("of a table that lost together", () => {
    // Nobody won, and every player has the score of the table
    const together = [ADA, BOB, CY].map((row) => ({ ...row, rank: 1, total: 12, winner: false }))

    it("names the whole table under a defeat headline, with nobody at the right of the foot", async () => {
      expect(await drawnTexts("en", together, { lost: true })).toEqual(["Courtisans", SITE, "Ada", ", ", "Bob", " & ", "Cy", "12 points · Defeat"])
    })

    it("draws no crown, where a victory draws one", async () => {
      await drawnTexts("en", together, { lost: true })
      expect(pictures).toBe(0)
      await drawnTexts("en", [ADA, BOB, CY])
      expect(pictures).toBe(1)
    })

    it("shrinks the names of a long table to fit the image, and leaves a short line as it is", async () => {
      const sizeOf = (font?: string) => Number(/^400 (\d+)px/.exec(String(font))?.[1])
      await drawnTexts("en", together, { lost: true })
      expect(sizeOf(fonts[3])).toBe(92)
      const eight = Array.from({ length: 8 }, (_, i) => ({ ...ADA, nickname: `Player${i}`, rank: 1, winner: false }))
      await drawnTexts("en", eight, { lost: true })
      expect(sizeOf(fonts[3])).toBeLessThan(92)
      expect(sizeOf(fonts[3])).toBeGreaterThanOrEqual(40)
    })

    it("reads in the visitor's language", async () => {
      expect((await drawnTexts("fr", together, { lost: true })).at(-1)).toBe("12 points · Défaite")
      expect((await drawnTexts("es", together, { lost: true })).at(-1)).toBe("12 puntos · Derrota")
      expect((await drawnTexts("de", together, { lost: true })).at(-1)).toBe("12 Punkte · Niederlage")
      expect((await drawnTexts("fr", together, { lost: true, scored: false })).at(-1)).toBe("Défaite")
    })
  })
})

describe("generateShareImage", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("names the file and hands the visitor's texts to the image it generates", async () => {
    const drawn = stubDocument()
    const file = await generateShareImage({ lines: [ADA, BOB], title: "Courtisans", scored: true }, LOOK, "courtisans-ABCD", "de", textsIn("de"))
    expect(file.name).toBe("courtisans-ABCD.png")
    expect(drawn).toContain("12 Punkte · Sieg")
    expect(drawn).toContain("7 Pkt.")
  })
})

describe("socialPostUrl", () => {
  it("fills the post with the text and the link of the game, encoded", () => {
    const url = new URL(socialPostUrl("threads", "Ada & Bob · Victory", "https://example.com/game/odin"))
    expect(url.searchParams.get("text")).toBe("Ada & Bob · Victory")
    expect(url.searchParams.get("url")).toBe("https://example.com/game/odin")
    expect(new URL(socialPostUrl("whatsapp", "Ada", "https://example.com")).searchParams.get("text")).toBe("Ada\nhttps://example.com")
  })

  it("leads to every network over https", () => {
    for (const social of SOCIAL_NAMES) expect(socialPostUrl(social, "a", "https://example.com")).toMatch(/^https:\/\//)
  })
})

import { CATALOGUE } from "@schadenfreude/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { MISSING_CATALOG } from "../lib/catalog"
import { WORD_KEYS } from "../lib/words"
import { getClientCatalog } from "./catalog"

const picture = (seed: number) => ({ _type: "image", asset: { _type: "reference", _ref: `image-${String(seed).padStart(40, "a")}-500x700-webp` } })

const load = (fetch: () => Promise<unknown>, locale = "fr") => getClientCatalog({ game: { slug: "schadenfreude", sanityProjectId: "abcd1234" }, locale, sanity: { fetch } } as unknown as LoaderContext)

const project = {
  game: { cardBack: picture(90), scoreTrack: picture(91), markerArcher: picture(92), markerWitch: null, markerKnight: null, markerQueen: null, markerViking: null, aidArcher: picture(93), motif: null },
  texts: { start: { _type: "localeString", en: "Go", fr: "Partez" }, plays: { _type: "localeString", en: "Plays" } },
  cards: CATALOGUE.map(({ id }, index) => ({ category: id.split(":")[0], value: Number(id.split(":")[1]), image: picture(index) })),
}

it("gives every card its own picture, by the name the engine gives it", async () => {
  const { pictures } = await load(async () => project)
  expect(new Set(Object.values(pictures.faces)).size).toBe(50)
  expect(pictures.faces["jester:10"]).toContain(project.cards.find((card) => card.category === "jester" && card.value === 10)!.image.asset._ref.split("-")[1])
  expect(pictures.track).toContain("abcd1234")
  expect(pictures.markers).toMatchObject({ archer: expect.stringContaining("https://"), witch: null })
  expect(pictures.aids).toMatchObject({ archer: expect.stringContaining("https://"), witch: null })
})

it("reads a word in the language, else in English, else says that it is missing", async () => {
  const { words } = await load(async () => project)
  expect(Object.keys(words)).toEqual([...WORD_KEYS])
  expect(words).toMatchObject({ start: "Partez", plays: "Plays", takes: "[missing: takes]" })
})

it("says what is missing when Sanity cannot be read", async () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(await load(() => Promise.reject(new Error("down")))).toEqual(MISSING_CATALOG)
  quiet.mockRestore()
})

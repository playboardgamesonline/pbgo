import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { bonusTileId } from "./bonus-tiles.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { suitId } from "./suits.ts"
import { TEXTS_ID } from "./texts.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run Hanabi's own seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the Hanabi seed", () => {
  const seed = buildSeedDocs()
  const everything = (store: MemoryStore, options: RunOptions) => run({ store, docs: buildSeedDocs(), slots: ART_SLOTS, options })

  it("writes every document as a draft in one transaction, and nothing else", async () => {
    const store = new MemoryStore()
    const result = await everything(store, apply)
    expect(result.seedCount).toBe(seed.length)
    expect(result.written).toBe(seed.length)
    expect(store.writes).toHaveLength(1)
    expect(store.writes[0]).toHaveLength(seed.length)
    expect(store.docs.size).toBe(seed.length)
    expect([...store.docs.keys()].every(isDraft)).toBe(true)
    expect(store.uploads).toEqual([])
    expect(result.orphans).toEqual([])
  })

  it("does nothing the second time", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(again.plan.every((item) => item.action === "unchanged" && item.changes.length === 0)).toBe(true)
    expect(store.writes).toHaveLength(1)
  })

  it("does nothing once the drafts were published in the Studio, and creates no draft", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    for (const doc of seed) store.publish(doc._id)
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(again.plan.every((item) => item.action === "unchanged")).toBe(true)
    expect([...store.docs.keys()].some(isDraft)).toBe(false)
  })

  it("makes a draft from a published document that lost a field, and leaves the published one as it is", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    for (const doc of seed) store.publish(doc._id)
    const id = suitId("red")
    store.edit(id, (doc) => {
      delete doc.name
    })
    const published = structuredClone(store.docs.get(id))

    const result = await everything(store, apply)

    expect(result.plan.filter((item) => item.action !== "unchanged").map((item) => [item.id, item.action])).toEqual([[id, "create-from-published"]])
    expect(store.docs.get(id)).toEqual(published)
    expect(store.docs.get(`drafts.${id}`)?.name).toEqual(seed.find((doc) => doc._id === id)?.name)
  })

  it("keeps a hex code edited in the Studio, and replaces it only when asked for that document", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    const id = suitId("red")
    store.edit(`drafts.${id}`, (doc) => {
      doc.color = "#D8412F"
    })

    const kept = await everything(store, apply)
    expect(kept.written).toBe(0)
    expect(store.docs.get(`drafts.${id}`)?.color).toBe("#D8412F")

    const replaced = await everything(store, { apply: true, overwrite: true, only: [id] })
    expect(replaced.written).toBe(1)
    expect(store.docs.get(`drafts.${id}`)?.color).toBe("#E40137")
  })

  it("adds the words of a rating removed from the texts draft, and keeps the others as they were edited", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${TEXTS_ID}`, (doc) => {
      delete doc.ratingDivine
      ;(doc.ratingRisible as { line: Record<string, string> }).line.en = "Edited in the Studio."
    })

    const result = await everything(store, apply)

    expect(result.plan.filter((item) => item.action !== "unchanged").map((item) => [item.id, item.action])).toEqual([[TEXTS_ID, "update"]])
    const texts = store.docs.get(`drafts.${TEXTS_ID}`) as Record<string, { label: Record<string, string>; line: Record<string, string> }>
    expect(texts.ratingDivine?.label.fr).toBe("Divine")
    expect(texts.ratingRisible?.line.en).toBe("Edited in the Studio.")
  })

  describe("with art", () => {
    it("places each file by its slot name or by the owner's file name, and lists the unknown files", async () => {
      const dir = await temp.create({
        [`${cardId("red", 3)}.png`]: await imageOf("#e40137", { width: 70, height: 200 }),
        "CARD_MULTICOLOR_1.png": await imageOf("#99d5f2", { width: 70, height: 200 }),
        "PICTOGRAM_SNOWFLAKE.png": await imageOf("#c4dbee", { width: 64, height: 56 }),
        "DECORATION_FIREWORK_RED.png": await imageOf("#ed1943", { width: 64, height: 62 }),
        "card-back.jpg": await imageOf("#222222", { width: 70, height: 200 }, "jpeg"),
        "BACKGROUND_HANABI.png": await imageOf("#271c46", { width: 48, height: 68 }),
        "TOKEN_CLUE_TOP.png": await imageOf("#111111", { width: 64, height: 64 }),
        "CARD_BONUS_CLUE.png": await imageOf("#ffffff", { width: 75, height: 40 }),
        "TOKEN_RED.png": await imageOf("#e0eaf4"),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(cardId("red", 3))?.card)
      isImage(draft(cardId("multi", 1))?.card)
      isImage(draft(suitId("blue"))?.pictogram)
      isImage(draft(suitId("red"))?.firework)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(GAME_ID)?.mat)
      isImage(draft(GAME_ID)?.clueToken)
      isImage(draft(bonusTileId(1))?.icon)

      expect(result.art?.uploaded).toBe(8)
      expect(store.uploads).toHaveLength(8)
      // the pictograms as small PNGs are not the owner's pictograms: no slot takes them
      expect(result.art?.loaded.scan.unmatched).toEqual(["TOKEN_RED.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 8)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(cardId("red", 4))?.card).toBeUndefined()
    })

    it("warns about a card that is not in the proportions of the owner's faces, and still places it", async () => {
      const dir = await temp.create({ "card-red-3.png": await imageOf("#e40137", { width: 50, height: 70 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["card-red-3.png is 50×70, expected 7:20"])
    })
  })
})

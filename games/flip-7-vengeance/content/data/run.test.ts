import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { SETTINGS_ID } from "./settings.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the Flip 7: With a Vengeance seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

/** A face as the owner's files are: an SVG of 652 by 1024, kept as it is by the seed. */
const svgFace = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="326" height="512" viewBox="0 0 652 1024"><rect width="652" height="1024" fill="${fill}"/></svg>`

describe("the Flip 7: With a Vengeance seed", () => {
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
    store.edit(SETTINGS_ID, (doc) => {
      delete doc.publisher
    })
    const published = structuredClone(store.docs.get(SETTINGS_ID))

    const result = await everything(store, apply)

    expect(result.plan.filter((item) => item.action !== "unchanged").map((item) => [item.id, item.action])).toEqual([[SETTINGS_ID, "create-from-published"]])
    expect(store.docs.get(SETTINGS_ID)).toEqual(published)
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)?.publisher).toEqual(seed.find((doc) => doc._id === SETTINGS_ID)?.publisher)
  })

  it("never replaces what an editor typed in the Studio", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${cardId("action", "steal")}`, (doc) => {
      doc.quantity = 3
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${cardId("action", "steal")}`)?.quantity).toBe(3)
  })

  it("keeps a Spanish name an editor worded again", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    expect(store.docs.get(`drafts.${cardId("special", "lucky-13")}`)?.name).toEqual({ _type: "localeString", en: "Lucky 13", fr: "13 Porte-bonheur", es: "13 de la suerte", de: "Lucky 13" })
    store.edit(`drafts.${cardId("special", "lucky-13")}`, (doc) => {
      ;(doc.name as Record<string, string>).es = "Trece de la suerte"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${cardId("special", "lucky-13")}`)?.name).toEqual({ _type: "localeString", en: "Lucky 13", fr: "13 Porte-bonheur", es: "Trece de la suerte", de: "Lucky 13" })
  })

  describe("with art", () => {
    it("places each file by its slot name, aliases, the figures of the numbers, the owner's file names and unknown files included", async () => {
      const dir = await temp.create({
        // the figure printed on a number fills the slot of its key: case and `_` do not matter
        "7.png": await imageOf("#d8412f", { width: 50, height: 70 }),
        "Minus_4.png": await imageOf("#c0392b", { width: 50, height: 70 }),
        "Steal.png": await imageOf("#f39c12", { width: 50, height: 70 }),
        // the owner's own names, as they are in their folder, SVGs kept as they are
        "CARD_SPECIAL_LUCKY_THIRTEEN.svg": svgFace("#2980b9"),
        "CARD_NUMBER_13.svg": svgFace("#16a085"),
        "CARD_MODIFIER_DIVIDE_2.svg": svgFace("#8e44ad"),
        "card-back.jpg": await imageOf("#222222", { width: 50, height: 70 }, "jpeg"),
        "logo.png": await imageOf("#eeeeee", { width: 64, height: 64 }),
        "typo-card.png": await imageOf("#778899"),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(cardId("number", "7"))?.image)
      isImage(draft(cardId("number", "13"))?.image)
      isImage(draft(cardId("special", "lucky-13"))?.image)
      isImage(draft(cardId("modifier", "minus-4"))?.image)
      isImage(draft(cardId("modifier", "divide-2"))?.image)
      isImage(draft(cardId("action", "steal"))?.image)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(SETTINGS_ID)?.logo)

      expect(result.art?.uploaded).toBe(8)
      expect(store.uploads).toHaveLength(8)
      expect(result.art?.loaded.scan.unmatched).toEqual(["typo-card.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 8)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(cardId("number", "8"))?.image).toBeUndefined()
      expect(draft(cardId("special", "zero"))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.bust).toBeUndefined()
    })

    it("warns about a card that is not in the proportions of the others, and still places it", async () => {
      const dir = await temp.create({ "number-7.png": await imageOf("#d8412f", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["number-7.png is 100×100, expected 5:7"])
    })

    it("refuses two files for one slot: `7.png` next to `CARD_NUMBER_07.svg`", async () => {
      const dir = await temp.create({
        "7.png": await imageOf("#d8412f", { width: 50, height: 70 }),
        "CARD_NUMBER_07.svg": svgFace("#f2c230"),
      })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

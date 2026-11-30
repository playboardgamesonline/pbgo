import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { SETTINGS_ID } from "./settings.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the dnup seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A face of the owner's cards is 192 by 296; their files are SVGs, which the seed keeps as they are. */
const FACE = { width: 192, height: 296 }
const svg = (color: string, { width, height } = FACE) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${color}"/></svg>`

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the dnup seed", () => {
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
    store.edit(`drafts.${cardId("1-7")}`, (doc) => {
      doc.quantity = 3
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${cardId("1-7")}`)?.quantity).toBe(3)
  })

  it("fills the gaps of a draft of the settings that holds something else already, and keeps it: the rulebooks that `pnpm game-rules` put there", async () => {
    const store = new MemoryStore()
    const rulebook = { _type: "file", asset: { _type: "reference", _ref: "file-0123456789abcdef0123456789abcdef01234567-pdf" } }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", rulesPdfEnFile: rulebook })

    const result = await everything(store, apply)

    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)).toMatchObject({ rulesPdfEnFile: rulebook, creditsAuthors: "Kei Kajino", publisher: "Asmodee" })
  })

  describe("with art", () => {
    it("places each file by its slot, under the names of the owner's files, unknown files apart", async () => {
      const dir = await temp.create({
        // the names of the owner's files fill the slots of their pictures as they are; case and `_` do not matter
        "CARD_2_4.svg": svg("#c8a2c8"),
        "CARD_3_4_D4.svg": svg("#7ec8c8"),
        "CARD_1_5_STAR.svg": svg("#f0f0a0"),
        "card_7_6_d5.SVG": svg("#a0c8f0"),
        "CARD_BACK.svg": svg("#191717"),
        "ICON_ACTION_D.svg": svg("#40a040", { width: 152, height: 65 }),
        "ICON_01.svg": svg("#00dc00", { width: 62, height: 62 }),
        "LOGO_DNUP_1080.png": await imageOf("#ffffff", { width: 918, height: 555 }),
        "CARD_3_4_D3.svg": svg("#778899"),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      for (const key of ["2-4", "3-4-d4", "1-5-star", "7-6-d5"] as const) isImage(draft(cardId(key))?.image)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(GAME_ID)?.actionRotate)
      isImage(draft(SETTINGS_ID)?.favicon)
      isImage(draft(SETTINGS_ID)?.logo)

      expect(result.art?.uploaded).toBe(8)
      expect(store.uploads).toHaveLength(8)
      expect(store.uploads.filter((file) => file.contentType === "image/svg+xml")).toHaveLength(7)
      expect(result.art?.loaded.scan.unmatched).toEqual(["CARD_3_4_D3.svg"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 8)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(cardId("3-4"))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.mat).toBeUndefined()
      expect(draft(GAME_ID)?.actionPlay).toBeUndefined()
    })

    it("warns about a raster face that is not in the proportions of a card, and still places it", async () => {
      const dir = await temp.create({ "card-2-4.png": await imageOf("#d8412f", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["card-2-4.png is 100×100, expected 192:296"])
    })

    it("accepts a raster face in the proportions of the owner's cards without a warning, 192 by 296", async () => {
      const dir = await temp.create({ "CARD_2_4.png": await imageOf("#d8412f", FACE) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual([])
    })

    it("refuses two files for one slot: `CARD_BACK.svg` next to `back.png`", async () => {
      const dir = await temp.create({
        "CARD_BACK.svg": svg("#191717"),
        "back.png": await imageOf("#191717", FACE),
      })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

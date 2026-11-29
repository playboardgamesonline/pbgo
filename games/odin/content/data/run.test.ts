import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { cardId } from "./cards.ts"
import { colorId } from "./colors.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { SETTINGS_ID } from "./settings.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the Odin seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A face of the owner's art is 338 by 676. */
const FACE = { width: 338, height: 676 }

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the Odin seed", () => {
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

  it("fills the gaps of a settings draft that already holds the rulebooks, and keeps them", async () => {
    const store = new MemoryStore()
    // what `pnpm game-rules` leaves: a settings draft that holds the rulebook files and nothing of the seed
    const rulebook = { _type: "file", asset: { _type: "reference", _ref: "file-abc-pdf" } }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", rulesPdfEnFile: rulebook, rulesPdfFrFile: rulebook })
    const result = await everything(store, apply)
    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)).toMatchObject({ rulesPdfEnFile: rulebook, rulesPdfFrFile: rulebook, publisher: "Helvetiq", creditsAuthors: "Gary Kim, Hope S. Hwang et Yohan Goh" })
  })

  it("never replaces what an editor typed in the Studio", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${colorId("pink")}`, (doc) => {
      ;(doc.name as Record<string, unknown>).fr = "Rose vif"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect((store.docs.get(`drafts.${colorId("pink")}`)?.name as Record<string, unknown>).fr).toBe("Rose vif")
  })

  it("keeps a language an editor adds later: the Spanish name, which the seed leaves empty, survives a new run", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${colorId("red")}`, (doc) => {
      ;(doc.name as Record<string, unknown>).es = "(typed in the Studio)"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${colorId("red")}`)?.name).toEqual({ _type: "localeString", fr: "Rouge", en: "Red", es: "(typed in the Studio)" })
  })

  describe("with art", () => {
    it("places each file by its slot, under the names of the owner's files, unknown files apart", async () => {
      const dir = await temp.create({
        // the names of the owner's files (`CARD_RED_3.png`, `CARD_BACK.png`, `LOGO_ODIN.png`, `FAVICON_ODIN.png`) fill the slots of their pictures as they are; case and `_` do not matter
        "CARD_RED_3.png": await imageOf("#a3182b", FACE),
        "Card_Blue_9.PNG": await imageOf("#2f6fd8", FACE),
        "card-pink-1.webp": await imageOf("#e86fb4", FACE, "webp"),
        "CARD_BACK.png": await imageOf("#2a1a4a", FACE),
        "LOGO_ODIN.png": await imageOf("#eeeeee", { width: 128, height: 64 }),
        "FAVICON_ODIN.png": await imageOf("#1f8fc0", { width: 64, height: 64 }),
        "typo-card.png": await imageOf("#778899"),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(cardId("red", 3))?.image)
      isImage(draft(cardId("blue", 9))?.image)
      isImage(draft(cardId("pink", 1))?.image)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(SETTINGS_ID)?.logo)
      isImage(draft(SETTINGS_ID)?.favicon)

      expect(result.art?.uploaded).toBe(6)
      expect(store.uploads).toHaveLength(6)
      expect(result.art?.loaded.scan.unmatched).toEqual(["typo-card.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 6)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(cardId("red", 4))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.mat).toBeUndefined()
    })

    it("warns about a face that is not in the proportions of the owner's card files, and still places it", async () => {
      const dir = await temp.create({ "card-red-3.png": await imageOf("#a3182b", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["card-red-3.png is 100×100, expected 338:676"])
    })

    it("accepts the owner's proportions without a warning, 338 by 676", async () => {
      const dir = await temp.create({ "CARD_RED_3.png": await imageOf("#a3182b", FACE) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual([])
    })

    it("refuses two files for one slot: `LOGO_ODIN.png` next to `logo.png`", async () => {
      const dir = await temp.create({
        "LOGO_ODIN.png": await imageOf("#eeeeee", { width: 128, height: 64 }),
        "logo.png": await imageOf("#dddddd", { width: 128, height: 64 }),
      })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

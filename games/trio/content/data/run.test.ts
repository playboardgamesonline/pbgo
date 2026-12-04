import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { SETTINGS_ID } from "./settings.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the Trio seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A face and the back of the owner's cards are 378 by 591. */
const FACE = { width: 378, height: 591 }

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the Trio seed", () => {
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
    store.edit(`drafts.${cardId(7)}`, (doc) => {
      doc.quantity = 2
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${cardId(7)}`)?.quantity).toBe(2)
  })

  it("fills the gaps of a draft of the settings that holds something else already, and keeps it: the three rulebooks that `pnpm game-rules` put there", async () => {
    const store = new MemoryStore()
    const rulebook = (hash: string) => ({ _type: "file", asset: { _type: "reference", _ref: `file-${hash}-pdf` } })
    const rulebooks = {
      rulesPdfEnFile: rulebook("0123456789abcdef0123456789abcdef01234567"),
      rulesPdfFrFile: rulebook("1123456789abcdef0123456789abcdef01234567"),
      rulesPdfDeFile: rulebook("2123456789abcdef0123456789abcdef01234567"),
    }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", ...rulebooks })

    const result = await everything(store, apply)

    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)).toMatchObject({ ...rulebooks, creditsAuthors: "Kaya Miyano", publisher: "Cocktail Games" })
  })

  describe("with art", () => {
    it("places each file by its slot, under the names of the owner's files, unknown files apart", async () => {
      const dir = await temp.create({
        // the names of the owner's files fill the slots of their pictures as they are, the leading space of the faces included; case, spaces and `_` do not matter
        " cartes_TOP_trio_1.png": await imageOf("#9b2483", FACE),
        " cartes_TOP_trio_19.png": await imageOf("#d4a73b", FACE),
        " cartes_TOP_trio_34.png": await imageOf("#28b3bd", FACE),
        "cartes_verso.png": await imageOf("#4d4d4d", FACE),
        "LOGO_TRIO_WHITE.png": await imageOf("#ffffff", { width: 1080, height: 256 }),
        "FAVICON_TRIO.png": await imageOf("#44ab48", { width: 512, height: 512 }),
        "LOGO_TRIO.png": await imageOf("#000000", { width: 1080, height: 257 }),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      for (const number of [1, 7, 12] as const) isImage(draft(cardId(number))?.image)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(SETTINGS_ID)?.logo)
      isImage(draft(SETTINGS_ID)?.favicon)

      expect(result.art?.uploaded).toBe(6)
      expect(store.uploads).toHaveLength(6)
      expect(result.art?.loaded.scan.unmatched).toEqual(["LOGO_TRIO.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 6)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(cardId(2))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.mat).toBeUndefined()
    })

    it("warns about a face that is not in the proportions of a card, and still places it", async () => {
      const dir = await temp.create({ "card-7.png": await imageOf("#d4a73b", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["card-7.png is 100×100, expected 378:591"])
    })

    it("accepts a face in the proportions of the owner's cards without a warning, 378 by 591", async () => {
      const dir = await temp.create({ " cartes_TOP_trio_19.png": await imageOf("#d4a73b", FACE) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual([])
    })

    it.each<[string, string, string]>([
      ["the back", "cartes_verso.png", "back.png"],
      ["the favicon, which the owner has in two sizes", "FAVICON_TRIO.png", "FAVICON.png"],
    ])("refuses two files for one slot: %s", async (_name, first, second) => {
      const dir = await temp.create({ [first]: await imageOf("#4d4d4d", FACE), [second]: await imageOf("#5d5d5d", FACE) })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { advancedCardId } from "./advanced-cards.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { AUTHORS, SETTINGS_ID } from "./settings.ts"
import { specialCardId } from "./special-cards.ts"
import { suitedCardId } from "./suited-cards.ts"
import { suitId } from "./suits.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the Skull King seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A face, the back and the bid cards of the owner's folder are 500 by 700; the back of the bid cards reads crosswise, 700 by 500; a pictogram is 100 by 100. */
const FACE = { width: 500, height: 700 }
const CROSSWISE = { width: 700, height: 500 }
const PICTOGRAM = { width: 100, height: 100 }

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the Skull King seed", () => {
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

  it("never replaces what an editor typed in the Studio, and keeps a language an editor added", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${specialCardId("escape")}`, (doc) => {
      doc.quantity = 4
      ;(doc.name as Record<string, string>).es = "Huida"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${specialCardId("escape")}`)?.quantity).toBe(4)
    expect((store.docs.get(`drafts.${specialCardId("escape")}`)?.name as Record<string, string>).es).toBe("Huida")
  })

  it("fills the gaps of a draft of the settings that holds something else already, and keeps it: the English rulebook that `pnpm game-rules` put there", async () => {
    const store = new MemoryStore()
    const rulebooks = { rulesPdfEnFile: { _type: "file", asset: { _type: "reference", _ref: "file-0123456789abcdef0123456789abcdef01234567-pdf" } } }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", ...rulebooks })

    const result = await everything(store, apply)

    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)).toMatchObject({ ...rulebooks, creditsAuthors: AUTHORS, publisher: "Grandpa Beck’s Games" })
  })

  describe("with art", () => {
    it("places each file by its slot, under the names of the owner's files, unknown files apart", async () => {
      const dir = await temp.create({
        // the names of the owner's files fill the slots of their pictures as they are; case and `_` do not matter
        "CARD_PARROT_07.png": await imageOf("#3e8f3a", FACE),
        "CARD_JOLLY_ROGER_14.png": await imageOf("#1c1c1c", FACE),
        "CARD_PIRATE_ROSIE.png": await imageOf("#b3262d", FACE),
        "CARD_ESCAPE.png": await imageOf("#4a7fb5", FACE),
        "CARD_KRAKEN.png": await imageOf("#7a2a4c", FACE),
        "CARD_BACK.png": await imageOf("#3d2412", FACE),
        "CARD_BID_00_04.png": await imageOf("#e8d9b5", FACE),
        "CARD_BID_BACK.png": await imageOf("#8a5a1c", CROSSWISE),
        "PICTOGRAM_JOLLY_ROGER.png": await imageOf("#202020", PICTOGRAM),
        "LOGO_SKULL_KING.png": await imageOf("#e7b53c", { width: 2000, height: 2000 }),
        "FAVICON_SKULL_KING.png": await imageOf("#d9a441", { width: 1200, height: 1200 }),
        "PICTOGRAM_BADGE_PARROT_01.png": await imageOf("#3e8f3a", PICTOGRAM),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(suitedCardId("parrot", 7))?.image)
      isImage(draft(suitedCardId("jolly-roger", 14))?.image)
      isImage(draft(specialCardId("pirate-rosie"))?.image)
      isImage(draft(specialCardId("escape"))?.image)
      isImage(draft(advancedCardId("kraken"))?.image)
      isImage(draft(suitId("jolly-roger"))?.pictogram)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(GAME_ID)?.bidCardLow)
      isImage(draft(GAME_ID)?.bidCardBack)
      isImage(draft(SETTINGS_ID)?.logo)
      isImage(draft(SETTINGS_ID)?.favicon)

      expect(result.art?.uploaded).toBe(11)
      expect(store.uploads).toHaveLength(11)
      expect(result.art?.loaded.scan.unmatched).toEqual(["PICTOGRAM_BADGE_PARROT_01.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 11)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(suitedCardId("parrot", 8))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.bidCardHigh).toBeUndefined()
      expect(draft(GAME_ID)?.mat).toBeUndefined()
    })

    it("warns about a face that is not in the proportions of a card, and still places it", async () => {
      const dir = await temp.create({ "CARD_TIGRESS.png": await imageOf("#b3262d", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["CARD_TIGRESS.png is 100×100, expected 5:7"])
    })

    it("accepts the faces of the owner's cards, 500 by 700, and the back of the bid cards across, 700 by 500, without a warning", async () => {
      const dir = await temp.create({ "CARD_SKULL_KING.png": await imageOf("#2b2b2b", FACE), "CARD_BID_BACK.png": await imageOf("#8a5a1c", CROSSWISE) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images.map((image) => image.warnings)).toEqual([[], []])
    })

    it.each<[string, string, string]>([
      ["the back", "CARD_BACK.png", "back.png"],
      ["a suited face, by its two names", "CARD_MAP_03.png", "card-map-3.png"],
    ])("refuses two files for one slot: %s", async (_name, first, second) => {
      const dir = await temp.create({ [first]: await imageOf("#3d2412", FACE), [second]: await imageOf("#4d3422", FACE) })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

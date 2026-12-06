import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { imageOf, MemoryStore, TempFolders } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { colorCardId } from "./color-cards.ts"
import { colorId } from "./colors.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { rocketCardId } from "./rocket-cards.ts"
import { AUTHOR, PUBLISHER, SETTINGS_ID } from "./settings.ts"
import { taskCardId } from "./task-cards.ts"
import { taskTokenId } from "./task-tokens.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run The Crew's seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A face of a card, a token and a square icon: sizes of no file of the owner's, which has none of these yet. */
const FACE = { width: 500, height: 780 }
const TOKEN = { width: 200, height: 200 }

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("The Crew's seed", () => {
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
    store.edit(`drafts.${colorId("pink")}`, (doc) => {
      const name = doc.name as Record<string, string>
      name.fr = "Rose fuchsia"
      name.es = "Rosa"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${colorId("pink")}`)?.name).toEqual({ _type: "localeString", en: "Pink", fr: "Rose fuchsia", es: "Rosa" })
  })

  it("fills the gaps of a draft of the settings that holds something else already, and keeps it: the English rulebook that `pnpm game-rules` put there", async () => {
    const store = new MemoryStore()
    const rulebooks = { rulesPdfEnFile: { _type: "file", asset: { _type: "reference", _ref: "file-0123456789abcdef0123456789abcdef01234567-pdf" } } }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", ...rulebooks })

    const result = await everything(store, apply)

    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)).toMatchObject({ ...rulebooks, creditsAuthors: AUTHOR, publisher: PUBLISHER.name })
  })

  describe("with art", () => {
    it("places each file by its slot, under the slot's name or the name of the platform's picture, unknown files apart", async () => {
      const dir = await temp.create({
        // a file is named after its slot; case and `_` do not matter
        "color-card-pink-7.png": await imageOf("#d4508f", FACE),
        "Rocket_Card_4.PNG": await imageOf("#1d2a52", FACE),
        "task-card-yellow-9.png": await imageOf("#e9c93a", FACE),
        "task-token-omega.png": await imageOf("#2a2350", TOKEN),
        "pictogram-blue.png": await imageOf("#3a6fc4", TOKEN),
        "card-back.png": await imageOf("#101830", FACE),
        "task-card-back.png": await imageOf("#18203a", FACE),
        "radio-token-red.png": await imageOf("#c0392b", TOKEN),
        "distress-token-active.png": await imageOf("#6b7a8f", TOKEN),
        // the pictures of the platform's entry fill the logo and the favicon under their own names
        "game-the-crew-the-quest-for-planet-nine-logo.png": await imageOf("#ffffff", { width: 1530, height: 634 }),
        "game-the-crew-the-quest-for-planet-nine-icon.png": await imageOf("#2c3e50", { width: 512, height: 512 }),
        // a picture of the press kit, the box: no slot
        "691868_The_Crew_3DBox.png": await imageOf("#0b1226", { width: 177, height: 250 }),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(colorCardId("pink", 7))?.image)
      isImage(draft(rocketCardId(4))?.image)
      isImage(draft(taskCardId("yellow", 9))?.image)
      isImage(draft(taskTokenId("omega"))?.image)
      isImage(draft(colorId("blue"))?.pictogram)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(GAME_ID)?.taskCardBack)
      isImage(draft(GAME_ID)?.radioTokenRed)
      isImage(draft(GAME_ID)?.distressTokenActive)
      isImage(draft(SETTINGS_ID)?.logo)
      isImage(draft(SETTINGS_ID)?.favicon)

      expect(result.art?.uploaded).toBe(11)
      expect(store.uploads).toHaveLength(11)
      expect(result.art?.loaded.scan.unmatched).toEqual(["691868_The_Crew_3DBox.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 11)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(colorCardId("pink", 8))?.image).toBeUndefined()
      expect(draft(taskCardId("pink", 7))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.radioTokenGreen).toBeUndefined()
      expect(draft(GAME_ID)?.mat).toBeUndefined()
    })

    it("warns about a favicon that is not square, and still places it", async () => {
      const dir = await temp.create({ "favicon.png": await imageOf("#2c3e50", { width: 300, height: 200 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["favicon.png is 300×200, expected 1:1"])
    })

    it("checks no proportions on the cards and the tokens until the owner's files are there to set them", async () => {
      const dir = await temp.create({ "color-card-blue-3.png": await imageOf("#3a6fc4", FACE), "task-token-arrow-2.png": await imageOf("#2a2350", { width: 300, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images.map((image) => image.warnings)).toEqual([[], []])
    })

    it.each<[string, string, string]>([
      ["the back", "card-back.png", "back.png"],
      ["a face, by two spellings of its name", "color-card-pink-1.png", "Color_Card_Pink_1.png"],
    ])("refuses two files for one slot: %s", async (_name, first, second) => {
      const dir = await temp.create({ [first]: await imageOf("#101830", FACE), [second]: await imageOf("#202840", FACE) })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { missionId } from "./missions.ts"
import { AUTHORS, SETTINGS_ID } from "./settings.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the Pili Pili seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A card, a Mission card and their backs are 150 by 233 in the owner's cut files. */
const CARD = { width: 150, height: 233 }

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the Pili Pili seed", () => {
  const seed = buildSeedDocs()
  const everything = (store: MemoryStore, options: RunOptions) => run({ store, docs: buildSeedDocs(), slots: ART_SLOTS, options })

  it("writes every document as a draft in one transaction, and nothing else", async () => {
    const store = new MemoryStore()
    const result = await everything(store, apply)
    expect(result.seedCount).toBe(seed.length)
    expect(result.written).toBe(seed.length)
    expect(store.writes).toHaveLength(1)
    expect([...store.docs.keys()].every(isDraft)).toBe(true)
    expect(store.uploads).toEqual([])
    expect(result.orphans).toEqual([])
  })

  it("writes 95 documents: the 56 cards, the 36 Mission cards, the game, the settings and the texts", () => {
    expect(seed).toHaveLength(95)
    expect(seed.filter((doc) => doc._type === "card")).toHaveLength(56)
    expect(seed.filter((doc) => doc._type === "mission")).toHaveLength(36)
  })

  it("does nothing the second time", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(again.plan.every((item) => item.action === "unchanged" && item.changes.length === 0)).toBe(true)
  })

  it("does nothing once the drafts were published in the Studio, and creates no draft", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    for (const doc of seed) store.publish(doc._id)
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect([...store.docs.keys()].some(isDraft)).toBe(false)
  })

  it("never replaces what an editor typed in the Studio", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${missionId("swap-7")}`, (doc) => {
      ;(doc.name as Record<string, string>).fr = "Troc"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect((store.docs.get(`drafts.${missionId("swap-7")}`)?.name as Record<string, string>).fr).toBe("Troc")
  })

  it("fills the gaps of a draft of the settings that holds something else already, and keeps it: the rulebook that `pnpm game-rules` put there", async () => {
    const store = new MemoryStore()
    const rulebooks = { rulesPdfFrFile: { _type: "file", asset: { _type: "reference", _ref: "file-0123456789abcdef0123456789abcdef01234567-pdf" } } }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", ...rulebooks })
    const result = await everything(store, apply)
    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    expect(store.docs.get(`drafts.${SETTINGS_ID}`)).toMatchObject({ ...rulebooks, creditsAuthors: AUTHORS, publisher: "ATM Gaming" })
  })

  describe("with art", () => {
    it("places each file by its slot, under the engine's key or the slot's name, unknown files apart", async () => {
      const dir = await temp.create({
        "n-17.png": await imageOf("#2a6fb0", CARD),
        "joker.png": await imageOf("#c2311f", CARD),
        "forehead-2.png": await imageOf("#f2e3c4", CARD),
        "mission-hot-3-8.png": await imageOf("#e0a020", CARD),
        "card-back.png": await imageOf("#111111", CARD),
        "mission-back.png": await imageOf("#a01010", CARD),
        "pili.png": await imageOf("#d02020", { width: 70, height: 109 }),
        "favicon.png": await imageOf("#d02020", { width: 70, height: 109 }),
        "back.png": await imageOf("#111111", CARD),
      })
      const store = new MemoryStore()
      const result = await everything(store, { ...apply, artDir: dir })
      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(cardId("n-17"))?.image)
      isImage(draft(cardId("joker"))?.image)
      isImage(draft(missionId("forehead-2"))?.image)
      isImage(draft(missionId("hot-3-8"))?.image)
      isImage(draft(GAME_ID)?.cardBack)
      isImage(draft(GAME_ID)?.missionBack)
      isImage(draft(GAME_ID)?.piliCounter)
      isImage(draft(SETTINGS_ID)?.favicon)
      expect(result.art?.loaded.scan.unmatched).toEqual(["back.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 8)
      expect(draft(cardId("n-18"))?.image).toBeUndefined()
    })

    it("accepts the owner's cut cards, 150 by 233, without a warning, and warns about a face in other proportions", async () => {
      const dir = await temp.create({ "n-1.png": await imageOf("#2a6fb0", CARD), "n-2.png": await imageOf("#2a6fb0", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images.map((image) => image.warnings)).toEqual([[], ["n-2.png is 100×100, expected 150:233"]])
    })

    it("refuses two files for one slot: a card by its key and by its slot's name", async () => {
      const dir = await temp.create({ "n-3.png": await imageOf("#2a6fb0", CARD), "card-n-3.png": await imageOf("#2a6fb1", CARD) })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

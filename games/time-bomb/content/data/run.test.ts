import { run } from "@pbgo/content-kit/seed"
import type { RunOptions } from "@pbgo/content-kit/seed"
import { MemoryStore, TempFolders, imageOf } from "@pbgo/content-kit/testing"
import { afterEach, describe, expect, it } from "vitest"
import { ART_SLOTS } from "./art-manifest.ts"
import { GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { roleCardId } from "./role-cards.ts"
import { SETTINGS_ID } from "./settings.ts"
import { teamId } from "./teams.ts"
import { wireCardId } from "./wire-cards.ts"

// The runner itself is tested in @pbgo/content-kit; these tests run the TimeBomb seed and art slots through it.

const apply: RunOptions = { apply: true, overwrite: false, only: [] }
const dry: RunOptions = { apply: false, overwrite: false, only: [] }

const isDraft = (id: string) => id.startsWith("drafts.")

/** A face or a back of the owner's art is 330 by 600. */
const CARD = { width: 330, height: 600 }

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

describe("the TimeBomb seed", () => {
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

  it("only fills the gaps of a settings draft that holds the rulebook already, and keeps the rulebook", async () => {
    const store = new MemoryStore()
    // what `pnpm game-rules` leaves in the dataset before the seed runs: a draft of `settings` with the French rulebook
    const rulebook = { _type: "file", asset: { _type: "reference", _ref: "file-0123456789abcdef-pdf" } }
    store.put({ _id: `drafts.${SETTINGS_ID}`, _type: "settings", rulesPdfFrFile: rulebook })

    const result = await everything(store, apply)

    expect(result.plan.find((item) => item.id === SETTINGS_ID)?.action).toBe("update")
    const draft = store.docs.get(`drafts.${SETTINGS_ID}`)
    expect(draft?.rulesPdfFrFile).toEqual(rulebook)
    expect(draft?.publisher).toBe("IELLO")
    expect(draft?.creditsAuthors).toBe("Yusuke Sato")
  })

  it("never replaces what an editor typed in the Studio", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${wireCardId("safe")}`, (doc) => {
      doc.quantity = 30
    })
    store.edit(`drafts.${roleCardId("moriarty", 3)}`, (doc) => {
      doc.face = 4
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${wireCardId("safe")}`)?.quantity).toBe(30)
    expect(store.docs.get(`drafts.${roleCardId("moriarty", 3)}`)?.face).toBe(4)
  })

  it("keeps a language an editor adds later: the Spanish name of a team, which the seed leaves empty, survives a new run", async () => {
    const store = new MemoryStore()
    await everything(store, apply)
    store.edit(`drafts.${teamId("sherlock")}`, (doc) => {
      ;(doc.name as Record<string, unknown>).es = "(typed in the Studio)"
    })
    const again = await everything(store, apply)
    expect(again.written).toBe(0)
    expect(store.docs.get(`drafts.${teamId("sherlock")}`)?.name).toEqual({ _type: "localeString", fr: "Équipe Sherlock", en: "Sherlock team", es: "(typed in the Studio)" })
  })

  describe("with art", () => {
    it("places each file by its slot and the names of the owner's files, and lists the files that fill no slot", async () => {
      const dir = await temp.create({
        // the names of the owner's files fill the slots of their pictures as they are; case and `_` do not matter
        "CARD_SHERLOCK_1.png": await imageOf("#1d4e7a", CARD),
        "Card_Moriarty_3.PNG": await imageOf("#8c1a2a", CARD),
        "CARD_ROLE_BACK.png": await imageOf("#2e5d1f", CARD),
        "CARD_WIRE_DEFUSE.png": await imageOf("#c8a040", CARD),
        "CARD_BOMB.png": await imageOf("#e0602a", CARD, "webp"),
        "TOKEN_PLIERS.png": await imageOf("#9a6a3a", { width: 367, height: 245 }),
        "LOGO_TIME_BOMB.png": await imageOf("#eeeeee", { width: 64, height: 64 }),
        // the two pictures whose names the rulebook contradicts, and a round-counter token: no slot takes them
        "CARD_WIRE_BACK.png": await imageOf("#5a4a3a", CARD),
        "CARD_WIRE_SAFE.png": await imageOf("#7a4a2a", CARD),
        "TOKEN_ROUND_1.png": await imageOf("#b08040", { width: 163, height: 148 }),
        "notes.txt": "not an image",
      })
      const store = new MemoryStore()

      const result = await everything(store, { ...apply, artDir: dir })

      const draft = (id: string) => store.docs.get(`drafts.${id}`)
      const isImage = (value: unknown) => expect(value).toMatchObject({ _type: "image", asset: { _type: "reference" } })
      isImage(draft(roleCardId("sherlock", 1))?.image)
      isImage(draft(roleCardId("moriarty", 3))?.image)
      isImage(draft(GAME_ID)?.roleCardBack)
      isImage(draft(wireCardId("defusing"))?.image)
      isImage(draft(wireCardId("bomb"))?.image)
      isImage(draft(GAME_ID)?.wireCutters)
      isImage(draft(SETTINGS_ID)?.logo)

      expect(result.art?.uploaded).toBe(7)
      expect(store.uploads).toHaveLength(7)
      expect(result.art?.loaded.scan.unmatched).toEqual(["CARD_WIRE_BACK.png", "CARD_WIRE_SAFE.png", "TOKEN_ROUND_1.png"])
      expect(result.art?.loaded.scan.missing).toHaveLength(ART_SLOTS.length - 7)
      // Unfilled slots leave the documents without an image: nothing is invented
      expect(draft(wireCardId("safe"))?.image).toBeUndefined()
      expect(draft(GAME_ID)?.wireCardBack).toBeUndefined()
      expect(draft(GAME_ID)?.mat).toBeUndefined()
    })

    it("places the two wire pictures once the art step has given them the names of their slots", async () => {
      const dir = await temp.create({
        "wire-safe.png": await imageOf("#5a4a3a", CARD),
        "wire-card-back.png": await imageOf("#7a4a2a", CARD),
      })
      const store = new MemoryStore()
      const result = await everything(store, { ...apply, artDir: dir })
      expect(result.art?.uploaded).toBe(2)
      expect(store.docs.get(`drafts.${wireCardId("safe")}`)?.image).toMatchObject({ _type: "image" })
      expect(store.docs.get(`drafts.${GAME_ID}`)?.wireCardBack).toMatchObject({ _type: "image" })
    })

    it("warns about a face that is not in the proportions of the owner's cards, and still places it", async () => {
      const dir = await temp.create({ "sherlock-2.png": await imageOf("#1d4e7a", { width: 100, height: 100 }) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual(["sherlock-2.png is 100×100, expected 330:600"])
    })

    it("accepts the owner's proportions without a warning, 330 by 600", async () => {
      const dir = await temp.create({ "CARD_SHERLOCK_2.png": await imageOf("#1d4e7a", CARD) })
      const result = await everything(new MemoryStore(), { ...dry, artDir: dir })
      expect(result.art?.loaded.images[0]?.warnings).toEqual([])
    })

    it("refuses two files for one slot: `sherlock-1.png` next to `CARD_SHERLOCK_1.png`", async () => {
      const dir = await temp.create({
        "sherlock-1.png": await imageOf("#1d4e7a", CARD),
        "CARD_SHERLOCK_1.png": await imageOf("#2d5e8a", CARD),
      })
      await expect(everything(new MemoryStore(), { ...dry, artDir: dir })).rejects.toThrow()
    })
  })
})

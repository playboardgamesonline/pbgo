import { join } from "node:path"
import { run } from "@pbgo/content-kit/seed"
import { documentProblems, imageOf, MemoryStore, TempFolders, type TypeDef, type Types } from "@pbgo/content-kit/testing"
import { afterEach, expect, it } from "vitest"
import { GAME_DIR, PROJECT_ID } from "./config.ts"
import { ART_SLOTS } from "./data/art-manifest.ts"
import { buildSeedDocs } from "./data/index.ts"
import { WORD_KEYS } from "./data/texts.ts"

const temp = new TempFolders()
afterEach(() => temp.cleanUp())

/** Imported from a computed path, so that typechecking the content does not follow it into the Studio */
const studio = async () => {
  const config = ((await import(/* @vite-ignore */ join(GAME_DIR, "apps/studio/sanity.config.ts"))) as { default: { projectId: string; schema: { types: TypeDef[] } } }).default
  return { projectId: config.projectId, types: new Map(config.schema.types.map((type) => [type.name, type])) as Types }
}

it("writes documents that the Studio of the same project accepts", async () => {
  const { projectId, types } = await studio()
  expect(projectId).toBe(PROJECT_ID)
  expect(buildSeedDocs().flatMap((doc) => documentProblems(doc, types))).toEqual([])
})

it("fills every word of the board in the Studio, and no other", async () => {
  const { types } = await studio()
  const board = (types.get("texts")?.fields ?? []).filter((field) => (field as { group?: string }).group === "board").map((field) => field.name)
  expect(board.sort()).toEqual([...WORD_KEYS].sort())
})

it("places every picture in a draft, and does nothing the second time", async () => {
  const picture = await imageOf("red")
  const square = await imageOf("red", { width: 40, height: 40 })
  const files = Object.fromEntries(ART_SLOTS.map((slot) => [`${slot.name}.png`, slot.ratio?.[0] === slot.ratio?.[1] ? square : picture]))
  const dir = await temp.create(files)
  const store = new MemoryStore()
  const options = { apply: true, overwrite: false, only: [], artDir: dir }
  await run({ store, docs: buildSeedDocs(), slots: ART_SLOTS, options })
  expect([...store.docs.keys()].every((id) => id.startsWith("drafts."))).toBe(true)
  const cards = [...store.docs.values()].filter((doc) => doc._type === "card")
  expect(cards).toHaveLength(50)
  expect(cards.every((card) => "image" in card)).toBe(true)
  expect((await run({ store, docs: buildSeedDocs(), slots: ART_SLOTS, options })).written).toBe(0)
})

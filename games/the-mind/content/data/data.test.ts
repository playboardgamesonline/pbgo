import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { run } from "@pbgo/content-kit/seed"
import { MemoryStore } from "@pbgo/content-kit/testing"
import { expect, it } from "vitest"
import { PROJECT_ID, REPO_ROOT } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildSeedDocs } from "./index.ts"

it("has a document for each of the 12 levels, and a picture slot for each", () => {
  const docs = buildSeedDocs()
  expect(docs.filter(({ _type }) => _type === "level")).toHaveLength(12)
  expect(new Set(docs.map(({ _id }) => _id)).size).toBe(docs.length)
  expect(ART_SLOTS.every(({ docId }) => docs.some(({ _id }) => _id === docId))).toBe(true)
})

it("writes drafts only, and nothing the second time", async () => {
  const store = new MemoryStore()
  const seed = () => run({ store, docs: buildSeedDocs(), slots: ART_SLOTS, options: { apply: true, overwrite: false, only: [] } })
  await seed()
  expect([...store.docs.keys()].every((id) => id.startsWith("drafts."))).toBe(true)
  expect((await seed()).written).toBe(0)
})

it("writes to the project of the registry", () => {
  const registry = readFileSync(resolve(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
  expect(registry.split('slug: "the-mind",')[1]!.match(/sanityProjectId: "([^"]+)"/)![1]).toBe(PROJECT_ID)
})

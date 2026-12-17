import { CARD_KEYS, GAME, MISSION_KEYS, MISSIONS, OPTIONS, engineTextKeys, isSharedErrorCode } from "@pili-pili/engine"
import type { CardKey as EngineCardKey, MissionKey as EngineMissionKey, MissionKind as EngineMissionKind } from "@pili-pili/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { CARD_KEYS as STUDIO_CARD_KEYS, MISSION_KEYS as STUDIO_MISSION_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardKey as StudioCardKey, MissionKey as StudioMissionKey } from "../../apps/studio/schemaTypes/constants.ts"
import { MISSION_CARDS, type MissionKind } from "../data/missions.ts"
import { seedDocs } from "../data/test-fixtures.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the 56 faces of the deck and the 36 Mission cards, with what each Mission does, are a contract between the three
// ("append only, never rename", says the engine's catalogue).
//
// This folder has its own tsconfig. The engine is a dependency that only Vitest reads here: the seed runs directly with Node and never imports it. The engine loads `@pbgo/engine-kit`, whose `EngineError` has
// a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const docsOfType = (type: string) => seedDocs().filter((doc) => doc._type === type)

describe("the Studio and the seed against the engine", () => {
  it("list the 56 faces of the engine's catalogue, in its order: the 55 numbered cards, then the Joker", () => {
    expect([...STUDIO_CARD_KEYS]).toEqual([...CARD_KEYS])
    expect(docsOfType("card").map((doc) => doc.key)).toEqual([...CARD_KEYS])
  })

  it("list the 36 Mission cards of the engine, in its order", () => {
    expect([...STUDIO_MISSION_KEYS]).toEqual([...MISSION_KEYS])
    expect(Object.keys(MISSION_CARDS)).toEqual([...MISSION_KEYS])
    expect(docsOfType("mission").map((doc) => doc.key)).toEqual([...MISSION_KEYS])
  })

  it("tell each Mission card by what the engine says it does: its kind, the cards passed and their direction, the bet it forbids, its hot numbers", () => {
    for (const key of MISSION_KEYS) {
      const engine = MISSIONS[key]
      const seed = MISSION_CARDS[key as StudioMissionKey]
      expect(seed.kind, key).toBe(engine.kind)
      if (engine.kind === "pass") expect(seed, key).toEqual({ kind: "pass", count: engine.count, direction: engine.direction })
      if (engine.kind === "pass-hand") expect(seed, key).toEqual({ kind: "pass-hand", direction: engine.direction })
      if (engine.kind === "no-bet") expect(seed, key).toEqual({ kind: "no-bet", forbidden: engine.forbidden })
      if (engine.kind === "hot") expect(seed, key).toEqual({ kind: "hot", from: engine.numbers[0], to: engine.numbers.at(-1) })
    }
  })

  it("agree at compile time on the card keys, the Mission keys and kinds: a key added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioMissionKey>().toEqualTypeOf<EngineMissionKey>()
    expectTypeOf<MissionKind>().toEqualTypeOf<EngineMissionKind>()
    expectTypeOf<StudioCardKey>().toEqualTypeOf<EngineCardKey>()
  })
})

describe("the seed's words of the engine", () => {
  const items = () => (seedDocs().find((doc) => doc._type === "texts")?.engineTexts ?? []) as { _key: string; key: string }[]

  it("hold the keys the engine asks of the game's Sanity, no more and no fewer, in its order: the option of the Missions, then the score lines", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect(items().map((item) => item.key)).toEqual([...required, ...optional])
    expect(Object.keys(OPTIONS)).toEqual(["missions"])
  })

  it("are keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
  })
})

describe("the seed's messages of the game's own error codes", () => {
  const messages = () => (seedDocs().find((doc) => doc._type === "texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer", () => {
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("leave the shared codes to the platform, which words them, and are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) {
      expect(isSharedErrorCode(message.code), message.code).toBe(false)
      expect(message._key, message.code).toBe(message.code)
    }
  })
})

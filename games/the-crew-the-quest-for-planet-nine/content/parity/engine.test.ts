import { COLOR_CARDS, COLORS, CREW_ERROR_CODES, FIRST_MISSION, GAME, LAST_MISSION, MISSION, OPTIONS, ROCKET_CARDS, ROCKET_VALUES, TASK_KEYS, TOKENS, VALUES, colorKey, engineTextKeys, isSharedErrorCode } from "@the-crew-the-quest-for-planet-nine/engine"
import type { Color as EngineColor, RocketValue as EngineRocketValue, Token as EngineToken, Value as EngineValue } from "@the-crew-the-quest-for-planet-nine/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { COLOR_KEYS, ROCKET_VALUES as STUDIO_ROCKET_VALUES, TASK_TOKEN_KEYS, VALUES as STUDIO_VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardValue as StudioValue, ColorKey as StudioColor, RocketValue as StudioRocketValue, TaskTokenKey as StudioToken } from "../../apps/studio/schemaTypes/constants.ts"
import { seedDocs } from "../data/test-fixtures.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the four colors, the values of the color cards and of the rockets, and the ten task tokens are a contract
// between the three ("append only, never rename", says the engine's catalogue). The 50 missions are the engine's data only: the Studio has no list of them.
//
// This folder has its own tsconfig. The engine is a dependency that only Vitest reads here: the seed runs directly with Node and never imports it. The engine loads `@pbgo/engine-kit`, whose
// `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const docs = () => seedDocs()
const docsOfType = (type: string) => docs().filter((doc) => doc._type === type)

describe("the Studio and the seed against the engine", () => {
  it("list the colors of the engine, in its order (p. 3)", () => {
    expect([...COLOR_KEYS]).toEqual([...COLORS])
    expect(docsOfType("color").map((doc) => doc.key)).toEqual([...COLORS])
  })

  it("value the color cards and the task cards 1 to 9, and the rockets 1 to 4, as the engine does (p. 2)", () => {
    expect([...STUDIO_VALUES]).toEqual([...VALUES])
    expect([...STUDIO_ROCKET_VALUES]).toEqual([...ROCKET_VALUES])
  })

  it("seed the 36 color cards of the engine's catalogue, color by color and value by value, each once", () => {
    const cards = docsOfType("colorCard").map((doc) => colorKey(doc.color as EngineColor, doc.value as EngineValue))
    expect(cards).toEqual([...COLOR_CARDS])
  })

  it("seed the 4 rocket cards of the engine's catalogue, 1 to 4", () => {
    expect(docsOfType("rocketCard").map((doc) => `rocket-${String(doc.value)}`)).toEqual([...ROCKET_CARDS])
  })

  it("seed the 36 task cards the engine lays, one for each color card (p. 8)", () => {
    const tasks = docsOfType("taskCard").map((doc) => colorKey(doc.color as EngineColor, doc.value as EngineValue))
    expect(tasks).toEqual([...TASK_KEYS])
  })

  it("list the ten task tokens of the engine, in its order (p. 14)", () => {
    expect([...TASK_TOKEN_KEYS]).toEqual([...TOKENS])
    expect(docsOfType("taskToken").map((doc) => doc.key)).toEqual([...TOKENS])
  })

  it("agree at compile time on the colors, the values, the rockets and the tokens: a key added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioColor>().toEqualTypeOf<EngineColor>()
    expectTypeOf<StudioValue>().toEqualTypeOf<EngineValue>()
    expectTypeOf<StudioRocketValue>().toEqualTypeOf<EngineRocketValue>()
    expectTypeOf<StudioToken>().toEqualTypeOf<EngineToken>()
  })
})

describe("the options", () => {
  it("are the mission alone, a number from the first to the last of the logbook, the first by default", () => {
    expect(Object.keys(OPTIONS)).toEqual([MISSION])
    expect(OPTIONS[MISSION]).toMatchObject({ type: "number", defaultValue: FIRST_MISSION, min: FIRST_MISSION, max: LAST_MISSION })
    expect([FIRST_MISSION, LAST_MISSION]).toEqual([1, 50])
  })
})

describe("the seed's words of the engine", () => {
  const items = () => (docs().find((doc) => doc._type === "texts")?.engineTexts ?? []) as { _key: string; key: string }[]

  it("hold the keys the engine asks of the game's Sanity, no more and no fewer, in the order of its option and its score lines", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect(items().map((item) => item.key)).toEqual([...required, ...optional])
  })

  it("are keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    // Every character outside letters, digits, `_` and `-` becomes `_` (`core/server/settings.ts`): the items are paired by `_key` when the seed merges
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
  })
})

describe("the seed's messages of the game's own error codes", () => {
  const messages = () => (docs().find((doc) => doc._type === "texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer", () => {
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("are the codes the engine refuses with that are its own: what it throws, but the shared ones", () => {
    expect([...ERROR_CODES].sort()).toEqual(CREW_ERROR_CODES.filter((code) => !isSharedErrorCode(code)).sort())
  })

  it("leave the shared codes to the platform, which words them", () => {
    for (const { code } of messages()) expect(isSharedErrorCode(code), code).toBe(false)
  })

  it("are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) expect(message._key, message.code).toBe(message.code)
  })
})

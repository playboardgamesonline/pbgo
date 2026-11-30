import { engineTextKeys, FACES, GAME, isSharedErrorCode, OPTIONS, ROLE_CARDS, TEAM_KEYS as ENGINE_TEAMS, TIME_BOMB_ERROR_CODES, WIRE_CARDS, WIRE_KEYS as ENGINE_WIRES, WIRES } from "@time-bomb/engine"
import type { TeamKey as EngineTeam, WireKey as EngineWire } from "@time-bomb/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { ERROR_CODES } from "../../src/lib/site.ts"
import { FACE_NUMBERS, FACES_PER_TEAM, TEAM_KEYS, WIRE_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { TeamKey as StudioTeam, WireKey as StudioWire } from "../../apps/studio/schemaTypes/constants.ts"
import { ROLE_CARD_LIST } from "../data/role-cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"
import { WIRE_CARD_LIST } from "../data/wire-cards.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the keys of the teams and of the wire cards, the faces of each team and the copies in the box are a contract
// between the three ("append only, never rename", says the engine's catalogue).
//
// This folder has its own tsconfig. The engine is a dev dependency that only Vitest reads: the seed runs directly with Node and never imports it. The engine loads `@pbgo/engine-kit`, whose `EngineError` has a
// parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const docsById = () => new Map(seedDocs().map((doc) => [doc._id, doc]))

describe("the teams", () => {
  it("are the engine's in the Studio: every key once, in the order of the engine", () => {
    expect([...TEAM_KEYS]).toEqual([...ENGINE_TEAMS])
    expect(seedDocs().filter((doc) => doc._type === "team").map((doc) => doc.key)).toEqual([...ENGINE_TEAMS])
  })

  it("agree at compile time: a key added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioTeam>().toEqualTypeOf<EngineTeam>()
  })
})

describe("the role cards", () => {
  it("have the faces of the engine's box: five of the Sherlock team, three of the Moriarty team", () => {
    expect(FACES_PER_TEAM).toEqual(FACES)
    expect(Math.max(...FACE_NUMBERS)).toBe(Math.max(...Object.values(FACES)))
  })

  it("are seeded one for each role card of the engine, its team and its face, in the order of the engine", () => {
    expect(ROLE_CARD_LIST.map(({ team, face }) => ({ team, face }))).toEqual([...ROLE_CARDS])
    const byId = docsById()
    for (const { team, face, id } of ROLE_CARD_LIST) expect({ team: byId.get(id)?.team, face: byId.get(id)?.face }, id).toEqual({ team, face })
    expect(seedDocs().filter((doc) => doc._type === "roleCard")).toHaveLength(ROLE_CARDS.length)
  })
})

describe("the wire cards", () => {
  it("are the engine's kinds in the Studio and the seed: every key once, in the order of the engine", () => {
    expect([...WIRE_KEYS]).toEqual([...ENGINE_WIRES])
    expect(WIRE_CARD_LIST.map(({ key }) => key)).toEqual([...ENGINE_WIRES])
  })

  it("agree at compile time: a kind added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioWire>().toEqualTypeOf<EngineWire>()
  })

  it("give each kind the copies of the engine's box, 40 wire cards in all", () => {
    const byId = docsById()
    for (const { key, id } of WIRE_CARD_LIST) expect(byId.get(id)?.quantity, key).toBe(WIRES[key])
    const total = WIRE_CARD_LIST.reduce((sum, { id }) => sum + (byId.get(id)?.quantity as number), 0)
    expect(total).toBe(40)
    expect(total).toBe(WIRE_CARDS.length)
  })
})

describe("the options", () => {
  it("are none: the role cards and the wire cards of a table are the tables of pp. 8 and 9, which no setting moves", () => {
    expect(OPTIONS).toEqual({})
  })
})

describe("the words of the engine", () => {
  const keysInSeed = () => ((seedDocs().find((doc) => doc._type === "texts")?.engineTexts as { key: string }[] | undefined) ?? []).map((item) => item.key)

  it("are none: no option, and no line of score since the game counts no points (p. 12)", () => {
    expect(GAME.scoreLines).toEqual([])
    expect(engineTextKeys(GAME)).toEqual({ required: [], optional: [] })
  })

  it("are the keys the engine asks of the game's Sanity in the seed, no more and no fewer: none", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect([...keysInSeed()].sort()).toEqual([...required, ...optional].sort())
  })

  it("leave no message to write in Sanity: the engine refuses with the codes the platform words, and with none of its own", () => {
    expect(TIME_BOMB_ERROR_CODES.filter((code) => !isSharedErrorCode(code))).toEqual([])
  })
})

describe("the messages of the game's own refusals", () => {
  const messages = () => ((seedDocs().find((doc) => doc._type === "texts")?.errorMessages as { code: string }[] | undefined) ?? []).map((message) => message.code)

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer: none, since the engine throws none of its own", () => {
    expect(ERROR_CODES).toEqual(TIME_BOMB_ERROR_CODES.filter((code) => !isSharedErrorCode(code)))
    expect([...messages()].sort()).toEqual([...ERROR_CODES].sort())
  })
})

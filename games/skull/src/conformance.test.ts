import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State } from "@skull/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The ids of the discs the others hold: a view counts them. What a disc on a mat is stays hidden too, and its id says nothing of it (`game.test.ts`)
const secretsFor = (state: State, viewer: string | null) => state.players.flatMap(({ id, hand }) => (id === viewer ? [] : hand))

// The contract of an engine, played the way the server plays it: whole games at several table sizes, with the checks of every step. The sentences it fails with say which rule of the contract the engine breaks.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)

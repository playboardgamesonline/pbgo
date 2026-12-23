import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { GAME } from "./game"
import { secretsFor } from "./test-utils"
import { OWN_ERROR_CODES } from "./types"

// The contract of an engine, played the way the server plays it: whole games at several table sizes, with the checks of every step. It runs here until the binding exists; the skill `engine-board`
// moves it to the binding's `src/conformance.test.ts` (moved, not copied), with the binding's `ERROR_CODES`, which are `OWN_ERROR_CODES`.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: OWN_ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 180_000)

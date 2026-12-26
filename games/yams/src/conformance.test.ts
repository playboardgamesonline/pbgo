import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME } from "@yams/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// Nothing is secret in Yam's: the dice and every sheet are public. The contract of an engine, played the way the server plays it: whole games at several table sizes and for each variant of the options, with the
// checks of every step.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor: () => [] })
  expect(problems).toEqual([])
}, 120_000)

import { describe, expect, it } from "vitest"
import { RESTART_EVERY_MS, restartsAlone } from "./board-restart"

describe("restartsAlone", () => {
  it("draws a board that stops for the first time again", () => expect(restartsAlone(null, 0)).toBe(true))
  it("leaves a board that stops again at once to the player", () => expect(restartsAlone(1000, 1000 + RESTART_EVERY_MS)).toBe(false))
  it("draws it again when it had been playing for a while", () => expect(restartsAlone(1000, 1001 + RESTART_EVERY_MS)).toBe(true))
})

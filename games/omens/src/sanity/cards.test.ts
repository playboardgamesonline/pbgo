import { CARD_KEYS, valueOf } from "@omens/engine"
import { describe, expect, it } from "vitest"
import { CARDS } from "../../apps/studio/schemaTypes/constants"

describe("the Studio's cards", () => {
  it("are every card the engine knows, in its order, under the value printed on it", () => {
    expect(CARDS.map(({ value }) => value)).toEqual([...CARD_KEYS])
    for (const [i, { title }] of CARDS.entries()) expect(title.split(" · ")[0]).toBe(String(valueOf(CARD_KEYS[i]!)))
  })
})

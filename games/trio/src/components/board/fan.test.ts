import { describe, expect, it } from "vitest"
import { fanKeysFor, NO_FAN } from "./fan"

const hand = (count: number, low = 0, high = 0) => ({ count, low, high })

describe("the names of the cards of an opponent's hand", () => {
  it("are new for a hand that comes in, and the same object when nothing changed", () => {
    const dealt = fanKeysFor(NO_FAN, hand(5))
    expect(dealt.keys).toEqual(["back-0", "back-1", "back-2", "back-3", "back-4"])
    expect(fanKeysFor(dealt, hand(5))).toBe(dealt)
  })

  it("let the card at the end a card is revealed from leave, the others keeping their names (leaflet p. 3: the lowest or the highest card)", () => {
    const dealt = fanKeysFor(NO_FAN, hand(5))
    const low = fanKeysFor(dealt, hand(4, 1, 0))
    expect(low.keys).toEqual(["back-1", "back-2", "back-3", "back-4"])
    const high = fanKeysFor(low, hand(3, 1, 1))
    expect(high.keys).toEqual(["back-1", "back-2", "back-3"])
  })

  it("bring the cards of a turn that failed back to the ends they left, named after the cards they are, the first revealed outermost (p. 4: back to their place in the sorted hand)", () => {
    const dealt = fanKeysFor(NO_FAN, hand(6))
    const out = fanKeysFor(fanKeysFor(fanKeysFor(dealt, hand(5, 1, 0)), hand(4, 2, 0)), hand(3, 2, 1))
    expect(out.keys).toEqual(["back-2", "back-3", "back-4"])
    const back = fanKeysFor(out, hand(6), { low: ["card-1", "card-2"], high: ["card-9"] })
    expect(back.keys).toEqual(["card-1", "card-2", "back-2", "back-3", "back-4", "card-9"])
  })

  it("keep the hand as it is when the cards out of it were won in a trio: they do not come back", () => {
    const dealt = fanKeysFor(NO_FAN, hand(5))
    const out = fanKeysFor(fanKeysFor(dealt, hand(4, 1, 0)), hand(3, 2, 0))
    const won = fanKeysFor(out, hand(3))
    expect(won.keys).toEqual(out.keys)
  })

  it("name the hand anew when it cannot be told from the one before (a table opened in the middle of a turn, a rig of the debug panel)", () => {
    const opened = fanKeysFor(NO_FAN, hand(4, 1, 0))
    expect(opened.keys).toHaveLength(4)
    const rigged = fanKeysFor(opened, hand(7))
    expect(rigged.keys).toHaveLength(7)
    expect(new Set(rigged.keys).size).toBe(7)
  })
})

import { describe, expect, it, vi } from "vitest"
import { chachaBlock } from "./chacha"
import { createRng, createSaveableRng, randomSeed, restoreRng, shuffle, sideSeed } from "./rng"

function draws(rng: () => number, count: number): number[] {
  return Array.from({ length: count }, () => rng())
}

describe("createRng", () => {
  it("draws the numbers it always drew (pinned: a change here would change every game already played)", () => {
    expect(draws(createRng(42), 4)).toEqual([0.6011037519201636, 0.44829055899754167, 0.8524657934904099, 0.6697340414393693])
  })

  it("only uses the low 32 bits of the seed", () => {
    expect(draws(createRng(2 ** 40 + 7), 2)).toEqual([0.011704753153026104, 0.06195825757458806])
    expect(draws(createRng(2 ** 40 + 7), 2)).toEqual(draws(createRng(7), 2))
  })

  it("stays in [0, 1)", () => {
    const rng = createRng(1)
    for (let i = 0; i < 1000; i++) {
      const value = rng()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe("saveable stream", () => {
  it("draws the same numbers as createRng for the same seed", () => {
    expect(draws(createSaveableRng(42), 6)).toEqual(draws(createRng(42), 6))
  })

  it("starts at the low 32 bits of the seed and moves with every draw", () => {
    expect(createSaveableRng(7).save()).toBe(7)
    expect(createSaveableRng(2 ** 40 + 7).save()).toBe(7)
    const rng = createSaveableRng(42)
    draws(rng, 3)
    expect(rng.save()).toBe(1199730185)
  })

  it("carries on from a saved position as the original would have", () => {
    const original = createSaveableRng(2024)
    draws(original, 5)
    const restored = restoreRng(original.save())
    expect(draws(restored, 10)).toEqual(draws(original, 10))
  })

  it("restores from a position that went through jsonb", () => {
    const original = createSaveableRng(99)
    draws(original, 3)
    const stored = JSON.parse(JSON.stringify({ rng: original.save() })) as { rng: number }
    expect(draws(restoreRng(stored.rng), 4)).toEqual(draws(original, 4))
  })

  it("keeps a restored stream saveable, step after step", () => {
    const reference = createRng(5)
    const expected = draws(reference, 9)
    let position = createSaveableRng(5).save()
    const seen: number[] = []
    for (let step = 0; step < 3; step++) {
      const rng = restoreRng(position)
      seen.push(...draws(rng, 3))
      position = rng.save()
    }
    expect(seen).toEqual(expected)
  })

  it("refuses a position that is not an unsigned 32-bit integer (it would silently restart the stream)", () => {
    for (const bad of [undefined, null, Number.NaN, -1, 1.5, 2 ** 32, Number.POSITIVE_INFINITY, "7"]) {
      expect(() => restoreRng(bad as unknown as number)).toThrow(RangeError)
    }
    expect(() => restoreRng(0)).not.toThrow()
    expect(() => restoreRng(2 ** 32 - 1)).not.toThrow()
  })
})

describe("shuffle", () => {
  it("shuffles the same way for the same seed (pinned)", () => {
    expect(shuffle([0, 1, 2, 3, 4, 5, 6, 7], createRng(2024))).toEqual([7, 0, 1, 2, 5, 3, 4, 6])
  })

  it("returns a permutation and leaves its input alone", () => {
    const cards = [1, 2, 3, 4, 5, 6]
    const shuffled = shuffle(cards, createRng(3))
    expect(cards).toEqual([1, 2, 3, 4, 5, 6])
    expect([...shuffled].sort()).toEqual(cards)
  })

  it("does not draw anything for fewer than two items", () => {
    const rng = vi.fn(() => 0.5)
    expect(shuffle([], rng)).toEqual([])
    expect(shuffle([1], rng)).toEqual([1])
    expect(rng).not.toHaveBeenCalled()
  })
})

describe("sideSeed", () => {
  it("only depends on the high bits of the game seed, so a side stream says nothing about the shuffle", () => {
    expect(sideSeed(5 * 2 ** 32 + 123, 1)).toBe(1842868962)
    expect(sideSeed(5 * 2 ** 32 + 999, 1)).toBe(1842868962)
    expect(sideSeed(6 * 2 ** 32 + 123, 1)).toBe(741218851)
  })

  it("gives every stream its own seed", () => {
    expect(sideSeed(5 * 2 ** 32 + 123, 2)).toBe(1043244751)
    expect(sideSeed(5 * 2 ** 32, 3, 4, 5)).toBe(1159422745)
    expect(sideSeed(5 * 2 ** 32, 3, 4)).not.toBe(sideSeed(5 * 2 ** 32, 3, 4, 5))
  })

  it("is an unsigned 32-bit integer", () => {
    for (const seed of [0, 1, 2 ** 32, 2 ** 51 + 12345]) {
      const side = sideSeed(seed, 1, 2)
      expect(Number.isInteger(side)).toBe(true)
      expect(side).toBeGreaterThanOrEqual(0)
      expect(side).toBeLessThan(2 ** 32)
    }
  })
})

describe("a secret seed", () => {
  const SECRET = "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f"
  const OTHER = SECRET.replace(/f$/, "e")

  it("draws the numbers it always drew (pinned: a change here would change every game in play)", () => {
    expect(draws(createRng(SECRET), 4)).toEqual([0.48895247117616236, 0.4144557623658329, 0.4649008244741708, 0.286298556253314])
  })

  it("draws the words of ChaCha20 in order, block after block", () => {
    const key = Uint32Array.from([0x03020100, 0x07060504, 0x0b0a0908, 0x0f0e0d0c, 0x13121110, 0x17161514, 0x1b1a1918, 0x1f1e1d1c])
    const words = [...chachaBlock(key, 0, [0, 0, 0]), ...chachaBlock(key, 1, [0, 0, 0])]
    expect(draws(createRng(SECRET), 32)).toEqual(words.map((word) => word / 2 ** 32))
  })

  it("counts whole: a seed that differs by its last bit is another stream", () => {
    const [one, two] = [draws(createRng(SECRET), 50), draws(createRng(OTHER), 50)]
    expect(one.filter((value) => two.includes(value))).toEqual([])
  })

  it("spreads its numbers evenly", () => {
    const rng = createRng(SECRET)
    const tenths = Array.from({ length: 10 }, () => 0)
    for (let i = 0; i < 20_000; i++) tenths[Math.floor(rng() * 10)]!++
    for (const count of tenths) expect(Math.abs(count - 2000)).toBeLessThan(200)
  })

  it("carries on from a saved position that went through jsonb, wherever it stopped", () => {
    for (const drawn of [0, 1, 15, 16, 17, 40]) {
      const original = createSaveableRng(SECRET)
      draws(original, drawn)
      const { rng } = JSON.parse(JSON.stringify({ rng: original.save() })) as { rng: string }
      expect(draws(restoreRng(rng), 20)).toEqual(draws(original, 20))
    }
  })

  it("refuses what is no secret seed and no position of one, and never says what it was given", () => {
    for (const bad of ["", "7", SECRET.slice(1), `${SECRET}0`, SECRET.toUpperCase(), `${SECRET}:0`]) expect(() => createSaveableRng(bad)).toThrow(RangeError)
    for (const bad of ["", "7", SECRET, `${SECRET}:`, `${SECRET}:-1`, `${SECRET}:01`, `${SECRET}:1.5`, `${SECRET}:1\n`]) expect(() => restoreRng(bad)).toThrow(/^Not a saved random position: keep what `save\(\)` returned$/)
    expect(() => sideSeed("7", 1)).toThrow(RangeError)
  })

  it("gives side streams that are secret seeds of their own, one for each set of parts", () => {
    const sides = [sideSeed(SECRET), sideSeed(SECRET, 0), sideSeed(SECRET, 1), sideSeed(SECRET, 2), sideSeed(SECRET, 3, 4), sideSeed(SECRET, 3), sideSeed(SECRET, 4, 3), sideSeed(SECRET, 3, 4, 5), sideSeed(OTHER, 1)]
    expect(new Set([SECRET, ...sides]).size).toBe(sides.length + 1)
    for (const side of sides) expect(side).toMatch(/^[0-9a-f]{64}$/)
    expect(sideSeed(SECRET, 1)).toBe(sideSeed(SECRET, 1))
  })
})

describe("randomSeed", () => {
  it("is a secret seed, another one each time", () => {
    const seeds = Array.from({ length: 50 }, () => randomSeed())
    for (const seed of seeds) expect(seed).toMatch(/^[0-9a-f]{64}$/)
    expect(new Set(seeds).size).toBe(50)
    expect(() => createSaveableRng(seeds[0]!)).not.toThrow()
  })
})

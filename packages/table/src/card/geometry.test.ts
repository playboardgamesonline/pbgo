import type { BufferGeometry } from "three"
import { describe, expect, it } from "vitest"
import { cardGeometry, cornerRadius, edgeGeometry, roundedRect, wallGeometry } from "./geometry"

/** Vertices are 32-bit floats: compare to about seven digits */
const DIGITS = 6

const box = (geo: BufferGeometry) => {
  geo.computeBoundingBox()
  return geo.boundingBox!
}

const expectPoint = (actual: number[], expected: number[]) => {
  expect(actual).toHaveLength(expected.length)
  expected.forEach((value, i) => expect(actual[i]).toBeCloseTo(value, DIGITS))
}

describe("cornerRadius", () => {
  it("is 6% of the smaller side unless the game sets its own", () => {
    expect(cornerRadius({ width: 1.3, height: 1.9 })).toBeCloseTo(0.078, 12)
    expect(cornerRadius({ width: 2, height: 1 })).toBeCloseTo(0.06, 12)
    expect(cornerRadius({ width: 1.3, height: 1.9, radius: 0.2 })).toBe(0.2)
    expect(cornerRadius({ width: 1.3, height: 1.9, radius: 0 })).toBe(0)
  })
})

describe("cardGeometry", () => {
  it("is one geometry per size, shared by every card", () => {
    expect(cardGeometry(1.3, 1.9)).toBe(cardGeometry(1.3, 1.9))
    expect(cardGeometry(1.3, 1.9)).not.toBe(cardGeometry(1.3, 1.9, 0.2))
    expect(cardGeometry(1.3, 1.9)).not.toBe(cardGeometry(1.4, 1.9))
  })

  it("is centred on the origin, in the XY plane, as wide and high as asked", () => {
    const b = box(cardGeometry(1.3, 1.9))
    expectPoint(b.min.toArray(), [-0.65, -0.95, 0])
    expectPoint(b.max.toArray(), [0.65, 0.95, 0])
  })

  it("lays the picture edge to edge: the UVs run from 0 to 1 both ways", () => {
    const geo = cardGeometry(1.3, 1.9)
    const pos = geo.attributes.position!
    const uv = geo.attributes.uv!
    let lowU = 1
    let highU = 0
    let lowV = 1
    let highV = 0
    for (let i = 0; i < uv.count; i++) {
      expect(uv.getX(i)).toBeCloseTo((pos.getX(i) + 0.65) / 1.3, DIGITS)
      expect(uv.getY(i)).toBeCloseTo((pos.getY(i) + 0.95) / 1.9, DIGITS)
      lowU = Math.min(lowU, uv.getX(i))
      highU = Math.max(highU, uv.getX(i))
      lowV = Math.min(lowV, uv.getY(i))
      highV = Math.max(highV, uv.getY(i))
    }
    expectPoint([lowU, highU, lowV, highV], [0, 1, 0, 1])
  })

  it("rounds the corners: no vertex sits on the square's corner", () => {
    const geo = cardGeometry(1.3, 1.9)
    const pos = geo.attributes.position!
    for (let i = 0; i < pos.count; i++) expect(Math.abs(pos.getX(i)) === 0.65 && Math.abs(pos.getY(i)) === 0.95).toBe(false)
  })
})

describe("edgeGeometry", () => {
  it("extrudes the card's shape from z = 0 to its thickness, in two groups: the caps and the rim", () => {
    const geo = edgeGeometry(1.3, 1.9, 0.0065)
    const b = box(geo)
    expect(b.min.z).toBeCloseTo(0, DIGITS)
    expect(b.max.z).toBeCloseTo(0.0065, DIGITS)
    expect(b.max.x).toBeCloseTo(0.65, DIGITS)
    expect(geo.groups.map((g) => g.materialIndex)).toEqual([0, 1])
  })

  it("is one geometry per size and thickness", () => {
    expect(edgeGeometry(1.3, 1.9, 0.0065)).toBe(edgeGeometry(1.3, 1.9, 0.0065))
    expect(edgeGeometry(1.3, 1.9, 0.0065)).not.toBe(edgeGeometry(1.3, 1.9, 0.01))
  })
})


describe("wallGeometry", () => {
  it("is the edge of the card alone, as thick as it is, one per size", () => {
    const geo = wallGeometry(1.3, 1.9, 0.02)
    expect(box(geo).max.z).toBeCloseTo(0.02, DIGITS)
    expect(geo.groups).toEqual([])
    const normal = geo.getAttribute("normal")
    for (let i = 0; i < normal.count; i++) expect(normal.getZ(i)).toBeCloseTo(0, DIGITS)
    expect(wallGeometry(1.3, 1.9, 0.02)).toBe(geo)
  })
})

describe("a card as round as it is wide", () => {
  it("is a true circle: every point of its outline is as far from the middle", () => {
    for (const { x, y } of roundedRect(2, 2, 1).getPoints(16)) expect(Math.hypot(x, y)).toBeCloseTo(1, DIGITS)
  })
})

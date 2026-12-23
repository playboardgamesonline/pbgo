import { Quaternion, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { onTable, type Pose } from "../pose"
import { gatherPlan } from "./gather"
import { pileSlot } from "./pack"
import { TRANSITIONS } from "./settings"

const size = { width: 1, height: 1.4 }
const at = { x: 0, z: 0 }
const s = TRANSITIONS.roundEnd
const blank = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 })
/** Cards round a table, some face up, some face down */
const table = (count: number) => Array.from({ length: count }, (_, i) => onTable(Math.cos(i * 2.4) * 6, Math.sin(i * 2.4) * 4, { yaw: i, face: i % 2 ? "up" : "down", y: 0.03 + (i % 3) * 0.02 }))
const at60 = (length: number) => Array.from({ length: Math.ceil(length * 60) + 1 }, (_, i) => i / 60)

describe("gatherPlan", () => {
  it("starts from where the cards lie, and leaves them there while the table is looked at", () => {
    const from = table(12)
    const plan = gatherPlan(from, { size, at, wait: 2 })
    from.forEach((pose, card) => {
      const now = plan.pose(blank(), card, 1.9)
      expect(now.position.distanceTo(pose.position)).toBeLessThan(1e-9)
      expect(now.quaternion.angleTo(pose.quaternion)).toBeLessThan(1e-6)
    })
  })

  it("ends as the draw pile lies: square, face down, one card per height", () => {
    const deck = { x: 3, z: -1, yaw: 0.4, scale: 0.8 }
    const plan = gatherPlan(table(26), { size, at, settle: deck })
    const ends = Array.from({ length: 26 }, (_, card) => plan.pose(blank(), card, plan.length)).sort((a, b) => a.position.y - b.position.y)
    ends.forEach((pose, slot) => {
      const place = pileSlot(deck, slot)
      expect(pose.position.distanceTo(place.position)).toBeLessThan(1e-6)
      expect(pose.quaternion.angleTo(place.quaternion)).toBeLessThan(1e-6)
      expect(pose.scale).toBeCloseTo(0.8)
    })
  })

  it("never jumps: from one frame to the next no card goes farther than a quick hand would take it", () => {
    const plan = gatherPlan(table(40), { size, at, settle: { x: 4, z: -2, yaw: 1 }, wait: 0.5 })
    for (let card = 0; card < 40; card += 3) {
      let before = plan.pose(blank(), card, 0)
      for (const time of at60(plan.length)) {
        const now = plan.pose(blank(), card, time)
        expect(now.position.distanceTo(before.position)).toBeLessThan(0.7)
        expect(now.quaternion.angleTo(before.quaternion)).toBeLessThan(0.35)
        before = now
      }
    }
  })

  it("lays the cards one above the other from the left, and keeps them so until the pile is put away", () => {
    const from = table(30)
    const plan = gatherPlan(from, { size, at })
    const order = from.map((pose, card) => ({ card, x: pose.position.x })).sort((a, b) => a.x - b.x)
    const closing = s.gatherMost + s.gather + s.rest
    for (const time of [closing, closing + s.close * 0.5, closing + s.close * 0.99]) {
      const heights = order.map(({ card }) => plan.pose(blank(), card, time).position.y)
      for (let i = 1; i < heights.length; i++) expect(heights[i]!).toBeGreaterThan(heights[i - 1]!)
    }
  })

  it("never sinks into the table, standing or tapped", () => {
    const plan = gatherPlan(table(20), { size, at })
    const corner = new Vector3()
    for (const time of at60(plan.length))
      for (let card = 0; card < 20; card++) {
        const pose = plan.pose(blank(), card, time)
        if (time < s.gatherMost + s.gather) continue
        for (const y of [-0.7, 0.7]) expect(corner.set(0, y, 0).applyQuaternion(pose.quaternion).add(pose.position).y).toBeGreaterThan(-0.03)
      }
  })

  it("takes about as long for a whole pack as for a few cards", () => {
    expect(gatherPlan(table(100), { size, at }).length - gatherPlan(table(6), { size, at }).length).toBeLessThan(1)
  })
})

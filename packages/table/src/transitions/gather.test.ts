import { Quaternion, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { onTable, type Pose } from "../pose"
import { gatherPlan, takeOrder } from "./gather"
import { pileSlot } from "./pack"
import { TRANSITIONS } from "./settings"

const size = { width: 1, height: 1.4 }
const at = { x: 0, z: 0 }
const s = TRANSITIONS.roundEnd
const blank = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 })
/** Cards round a table, some face up, some face down */
const table = (count: number) => Array.from({ length: count }, (_, i) => onTable(Math.cos(i * 2.4) * 6, Math.sin(i * 2.4) * 4, { yaw: i, face: i % 2 ? "up" : "down", y: 0.03 + (i % 3) * 0.02 }))
/** A row of overlapping cards in front of each of `seats` players */
const spread = (seats: number, cards: number) =>
  Array.from({ length: seats * cards }, (_, i) => {
    const angle = (Math.floor(i / cards) / seats) * Math.PI * 2
    const along = ((i % cards) - (cards - 1) / 2) * 0.45
    return onTable(Math.sin(angle) * 4 + Math.cos(angle) * along, Math.cos(angle) * 4 - Math.sin(angle) * along, { yaw: angle, face: "up", y: 0.03 + (i % cards) * 0.01 })
  })
/** A hand held near the camera, each card a little over the one before */
const held = (count: number) => Array.from({ length: count }, (_, i) => ({ ...onTable((i - count / 2) * 0.5, 4, { y: 4 + i * 0.02, face: "up" }), scale: 0.6 }))
/** A pile of cards on the table */
const stack = (count: number) => Array.from({ length: count }, (_, i) => onTable(2, -1, { y: 0.03 + i * 0.02, face: "up" }))
const at60 = (length: number) => Array.from({ length: Math.ceil(length * 60) + 1 }, (_, i) => i / 60)

/** The second the heap lies there, for a table where every card has waited its turn */
const heaped = s.gatherMost + s.gather + s.landMost + s.rest * 0.5

describe("takeOrder", () => {
  it("takes the nearest of the middle first, never a card from under another, or never one before those it lies on", () => {
    const from = [onTable(3, 0), onTable(1, 0, { y: 0.03 }), onTable(1.3, 0, { y: 0.05 }), onTable(6, 0)]
    expect(takeOrder(from, at, 1, "top")).toEqual([2, 1, 0, 3])
    expect(takeOrder(from, at, 1, "bottom")).toEqual([1, 2, 0, 3])
  })
})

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

  it("ends face up, on a discard pile that keeps the cards so", () => {
    const plan = gatherPlan(table(8), { size, at, settle: { x: 3, z: 0 }, up: true })
    for (let card = 0; card < 8; card++) expect(plan.pose(blank(), card, plan.length).quaternion.angleTo(onTable(0, 0, { face: "up" }).quaternion)).toBeLessThan(1e-6)
  })

  it("turns no card on itself: one that lies straight comes to the heap, face down, about as straight as it lay", () => {
    for (const face of ["up", "down"] as const) {
      const from = Array.from({ length: 5 }, (_, i) => onTable(i * 1.2 - 2.4, 0, { face }))
      const plan = gatherPlan(from, { size, at })
      for (let time = 0; time < plan.length; time += 1 / 30)
        from.forEach((_, card) => {
          // the long side of the card, which a card turned head over foot keeps in its plane
          const side = new Vector3(1, 0, 0).applyQuaternion(plan.pose(blank(), card, time).quaternion)
          expect(side.x).toBeGreaterThan(0.9)
        })
    }
  })

  it("never jumps: from one frame to the next no card goes farther than a quick hand would take it", () => {
    const plan = gatherPlan(table(40), { size, at, settle: { x: 4, z: -2, yaw: 1 }, wait: 0.5 })
    for (let card = 0; card < 40; card += 3) {
      let before = plan.pose(blank(), card, 0)
      for (const time of at60(plan.length)) {
        const now = plan.pose(blank(), card, time)
        expect(now.position.distanceTo(before.position)).toBeLessThan(0.7)
        expect(now.quaternion.angleTo(before.quaternion)).toBeLessThan(0.65)
        before = now
      }
    }
  })

  it("brings them closer in a loose heap: apart from each other, near the middle, a little turned, not in a line", () => {
    const from = table(60)
    const plan = gatherPlan(from, { size, at })
    const lies = from.map((_, card) => plan.pose(blank(), card, heaped))
    for (const [i, a] of lies.entries()) {
      expect(Math.hypot(a.position.x, a.position.z)).toBeLessThanOrEqual(s.spread + 1e-6)
      for (const b of lies.slice(i + 1)) expect(Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z)).toBeGreaterThan(0.1)
    }
    expect(new Set(lies.map((pose) => pose.quaternion.toArray().map((v) => v.toFixed(3)).join())).size).toBeGreaterThan(40)
  })

  it("never takes a card through another: two cards that overlap keep which one is above, from the first second to the last", () => {
    // cards in front of the players, and the same with a pile beside them
    for (const from of [spread(4, 7), spread(6, 3), spread(3, 12), [...spread(4, 3), ...stack(12)], [...held(8), ...stack(30)]]) {
      const plan = gatherPlan(from, { size, at, settle: { x: 0, z: -0.7 }, over: 0.3, top: 0.3 })
      let before = from.map((pose, card) => plan.pose(blank(), card, 0) && pose)
      const passed = new Set<string>()
      for (const time of at60(plan.length)) {
        const now = from.map((_, card) => plan.pose(blank(), card, time))
        for (let i = 0; i < now.length; i++)
          for (let j = i + 1; j < now.length; j++) {
            const near = (poses: Pose[]) => Math.hypot(poses[i]!.position.x - poses[j]!.position.x, poses[i]!.position.z - poses[j]!.position.z) < 0.6
            if (near(before) && near(now) && Math.sign(before[i]!.position.y - before[j]!.position.y) !== Math.sign(now[i]!.position.y - now[j]!.position.y)) passed.add(`${i} and ${j} at ${time.toFixed(2)}`)
          }
        before = now
      }
      expect([...passed]).toEqual([])
    }
  })

  it("lays the heap over the piles that are in the middle, and beside none that is far", () => {
    const lowest = (piles: { x: number; z: number; top: number }[]) => {
      const plan = gatherPlan(table(60), { size, at, piles })
      return Math.min(...Array.from({ length: 60 }, (_, card) => plan.pose(blank(), card, heaped).position.y))
    }
    expect(lowest([{ x: 0.5, z: 0, top: 0.4 }])).toBeGreaterThan(0.4)
    expect(lowest([{ x: 9, z: 0, top: 0.4 }])).toBeLessThan(0.2)
  })

  it("pours the pile onto the draw pile from the bottom, one card after the other", () => {
    const plan = gatherPlan(table(12), { size, at, settle: { x: 3, z: 0 }, over: 0.3, top: 0.5 })
    const down = Array.from({ length: 12 }, (_, card) => {
      const end = plan.pose(blank(), card, plan.length).position.y
      return { end, time: at60(plan.length).find((time) => time > 2 && Math.abs(plan.pose(blank(), card, time).position.y - end) < 1e-3)! }
    }).sort((a, b) => a.end - b.end)
    expect(down[0]!.end).toBeGreaterThan(0.3)
    expect(down.at(-1)!.end).toBeCloseTo(0.5)
    for (let i = 1; i < down.length; i++) expect(down[i]!.time).toBeGreaterThan(down[i - 1]!.time)
  })

  it("never sinks into the table", () => {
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
    expect(gatherPlan(table(100), { size, at }).length - gatherPlan(table(6), { size, at }).length).toBeLessThan(2)
  })
})

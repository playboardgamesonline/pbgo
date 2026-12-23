import { PerspectiveCamera, type Quaternion, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import type { CardSize } from "../card/geometry"
import { SCREEN_HAND_SETTINGS, SCREEN_MIDDLE_SETTINGS, type ScreenHandSettings, screenHandFit, screenHandLayout, screenMiddleLayout, screenViewOf } from "./screen-hand-layout"

const CARD: CardSize = { width: 1.3, height: 1.9 }

/** The settings with the block of cards drawn square to the screen: no turn, no fan, no curve, and all the width of the picture to spread in, so that the numbers can be read off the poses */
const SQUARE: ScreenHandSettings = { ...SCREEN_HAND_SETTINGS, rotation: { x: 0, y: 0, z: 0 }, fan: 0, curve: 0, room: 1 }

/** The picture's edges at the distance the hand stands, for a camera with this field of view and aspect ratio */
function viewOf(fov: number, aspect: number, distance = SCREEN_HAND_SETTINGS.distance) {
  const camera = new PerspectiveCamera(fov, aspect, 0.1, 100)
  camera.updateProjectionMatrix()
  return screenViewOf({ m00: camera.projectionMatrix.elements[0]!, m11: camera.projectionMatrix.elements[5]! }, distance)
}

const VIEW = viewOf(34, 1.6)

const roll = (pose: { quaternion: Quaternion }) => {
  const up = new Vector3(0, 1, 0).applyQuaternion(pose.quaternion)
  return Math.atan2(-up.x, up.y)
}

describe("the edges of the picture", () => {
  it("are where the lens says at the distance of the hand: its half height, and that times the aspect ratio for its half width", () => {
    expect(VIEW.halfHeight).toBeCloseTo(6 * Math.tan((17 * Math.PI) / 180), 6)
    expect(VIEW.halfWidth).toBeCloseTo(VIEW.halfHeight * 1.6, 6)
    expect(VIEW.distance).toBe(6)
  })
})

describe("the hand held at the bottom left", () => {
  it("keeps its first card `inset` of the picture's half height in from the left edge, and flush with it, a hair past, at no inset", () => {
    const [first] = screenHandLayout(3, VIEW, CARD, SQUARE)
    const width = CARD.width * first!.scale
    expect(first!.position.x - width / 2).toBeCloseTo(-VIEW.halfWidth - width * 0.02 + SQUARE.inset * VIEW.halfHeight, 6)
    const [flush] = screenHandLayout(3, VIEW, CARD, { ...SQUARE, inset: 0 })
    expect(flush!.position.x - width / 2).toBeCloseTo(-VIEW.halfWidth - width * 0.02, 6)
  })

  it("has the bottom of its cards cut by the bottom edge of the picture", () => {
    const [first] = screenHandLayout(3, VIEW, CARD, SQUARE)
    const height = CARD.height * first!.scale
    expect(first!.position.y - height / 2).toBeLessThan(-VIEW.halfHeight)
    // and no more than the settings say: the middle of the card stands `y` of its height above the edge
    expect(first!.position.y).toBeCloseTo(-VIEW.halfHeight + height * SQUARE.y, 6)
  })

  it("stands in front of the camera, at the distance asked for", () => {
    for (const pose of screenHandLayout(4, VIEW, CARD)) expect(pose.position.z).toBeLessThan(-VIEW.distance + 0.2)
    for (const pose of screenHandLayout(4, VIEW, CARD, SQUARE)) expect(Math.abs(pose.position.z + VIEW.distance)).toBeLessThan(0.1)
  })

  it("is as big as a share of the picture's height, whatever the window", () => {
    const [near] = screenHandLayout(3, viewOf(34, 1.6, 6), CARD)
    const [far] = screenHandLayout(3, viewOf(34, 1.6, 12), CARD)
    const [wide] = screenHandLayout(3, viewOf(34, 2.4, 6), CARD)
    // The height of a card, over the half height of the picture at the card's distance, is the same
    expect((CARD.height * near!.scale) / viewOf(34, 1.6, 6).halfHeight).toBeCloseTo(SCREEN_HAND_SETTINGS.size, 6)
    expect((CARD.height * far!.scale) / viewOf(34, 1.6, 12).halfHeight).toBeCloseTo(SCREEN_HAND_SETTINGS.size, 6)
    // A wider window is as high, so the cards are as big
    expect(wide!.scale).toBeCloseTo(near!.scale, 6)
  })

  it("grows to the right: the cards that are there stay where they are as others come", () => {
    const two = screenHandLayout(2, VIEW, CARD, SQUARE)
    const four = screenHandLayout(4, VIEW, CARD, SQUARE)
    expect(four[0]!.position.x).toBeCloseTo(two[0]!.position.x, 6)
    expect(four[1]!.position.x).toBeCloseTo(two[1]!.position.x, 6)
    expect(four[3]!.position.x).toBeGreaterThan(four[2]!.position.x)
  })

  it("overlaps its cards a little, the later ones over the earlier", () => {
    const hand = screenHandLayout(4, VIEW, CARD, SQUARE)
    const width = CARD.width * hand[0]!.scale
    expect(hand[1]!.position.x - hand[0]!.position.x).toBeCloseTo(width * SQUARE.step, 6)
    expect(hand[1]!.position.x - hand[0]!.position.x).toBeLessThan(width)
    expect(hand[1]!.position.z).toBeGreaterThan(hand[0]!.position.z)
  })

  it("opens as a fan and hangs at the ends: the cards turn and sink with their distance from the middle", () => {
    const hand = screenHandLayout(5, VIEW, CARD, { ...SQUARE, fan: 0.1, curve: 0.05 })
    const middle = hand[2]!
    expect(hand[0]!.position.y).toBeLessThan(middle.position.y)
    expect(hand[4]!.position.y).toBeCloseTo(hand[0]!.position.y, 6)
    expect(hand[0]!.quaternion.angleTo(hand[1]!.quaternion)).toBeGreaterThan(0.05)
    expect(hand[2]!.quaternion.angleTo(hand[2]!.quaternion)).toBe(0)
  })

  it("stands its middle where `anchor` says when it has one, whatever the number of cards", () => {
    const S: ScreenHandSettings = { ...SQUARE, anchor: -0.3 }
    for (const count of [1, 2, 3]) {
      const hand = screenHandLayout(count, VIEW, CARD, S)
      const { scale, step } = screenHandFit(count, VIEW, CARD, S)
      const last = hand[count - 1]!
      const first = hand[0]!
      expect(last.position.x - first.position.x).toBeCloseTo((count - 1) * step, 5)
      expect((first.position.x + last.position.x) / 2, `middle of ${count}`).toBeCloseTo(-0.3 * VIEW.halfWidth, 5)
      expect(scale).toBeGreaterThan(0)
    }
  })

  it("is centred: a card alone stands straight, and the cards of a hand lean apart by the same angle on each side of its middle (the owner's, 2026-12-16)", () => {
    // the roll of a card in the picture: the angle of its own up direction away from the screen's up, positive when it leans to the left
    expect(roll(screenHandLayout(1, VIEW, CARD)[0]!)).toBeCloseTo(0, 6)
    for (const count of [2, 3, 5]) {
      const hand = screenHandLayout(count, VIEW, CARD)
      hand.forEach((pose, i) => expect(roll(pose), `card ${i} of ${count}`).toBeCloseTo(-roll(hand[count - 1 - i]!), 6))
      expect(roll(hand[0]!)).toBeGreaterThan(0)
    }
    expect(SCREEN_HAND_SETTINGS.rotation.y).toBe(0)
    expect(SCREEN_HAND_SETTINGS.rotation.z).toBe(0)
  })

  it("brings the card under the pointer forward, over its neighbours, and opens the hand round it", () => {
    const flat = screenHandLayout(4, VIEW, CARD, SQUARE)
    const raised = screenHandLayout(4, VIEW, CARD, SQUARE, 2)
    expect(raised[2]!.position.z).toBeGreaterThan(flat[2]!.position.z + 0.05)
    const moved = raised.map((pose, i) => pose.position.x - flat[i]!.position.x)
    expect(moved[2]).toBeCloseTo(0, 6)
    expect(moved[3]).toBeGreaterThan(0)
    expect(moved[1]).toBeCloseTo(-moved[3]!, 6)
    expect(moved[0]).toBeCloseTo(moved[1]! / 2, 6)
    expect(Math.abs(roll(screenHandLayout(4, VIEW, CARD, undefined, 3)[3]!))).toBeLessThan(Math.abs(roll(screenHandLayout(4, VIEW, CARD)[3]!)))
  })

  it("moves no other card for a visitor who asks for less motion", () => {
    const flat = screenHandLayout(4, VIEW, CARD, SQUARE)
    const still = screenHandLayout(4, { ...VIEW, still: true }, CARD, SQUARE, 2)
    for (const i of [0, 1, 3]) expect(still[i]!.position.distanceTo(flat[i]!.position)).toBe(0)
  })

  it("has no slot for no card", () => {
    expect(screenHandLayout(0, VIEW, CARD)).toEqual([])
  })
})

describe("a hand that is wider than its room", () => {
  const TIGHT: ScreenHandSettings = { ...SQUARE, room: 0.5 }
  const room = TIGHT.room * 2 * VIEW.halfWidth

  const widthOf = (count: number) => {
    const hand = screenHandLayout(count, VIEW, CARD, TIGHT)
    const half = (CARD.width * hand[0]!.scale) / 2
    return hand[count - 1]!.position.x + half - (hand[0]!.position.x - half)
  }

  it("keeps the size and the spacing it is asked for while it fits", () => {
    expect(screenHandFit(2, VIEW, CARD, TIGHT).scale).toBeCloseTo((VIEW.halfHeight * TIGHT.size) / CARD.height, 6)
    expect(widthOf(2)).toBeLessThanOrEqual(room)
  })

  it("packs its cards closer, so as to fit the room, before it shrinks them", () => {
    const wanted = screenHandFit(1, VIEW, CARD, TIGHT)
    const packed = screenHandFit(5, VIEW, CARD, TIGHT)
    expect(packed.scale).toBeCloseTo(wanted.scale, 9)
    expect(packed.step).toBeLessThan(wanted.step)
  })

  it("shrinks its cards once packing is not enough, and never takes more than the room, whatever the number of cards", () => {
    for (const count of [5, 8, 12, 20]) expect(widthOf(count), `${count} cards`).toBeLessThanOrEqual(room + 1e-9)
    expect(screenHandFit(20, VIEW, CARD, TIGHT).scale).toBeLessThan(screenHandFit(1, VIEW, CARD, TIGHT).scale)
  })
})

describe("a card picked in the hand, and the cards shown in the middle of the screen", () => {
  const view = screenViewOf({ m00: 1, m11: 1.6 }, 6)
  const card = { width: 1, height: 1.4 }

  it("raises a card picked by `lift` of its height and moves it right, and leaves the others where they were", () => {
    const flat = screenHandLayout(3, view, card)
    const lifted = screenHandLayout(3, view, card, SCREEN_HAND_SETTINGS, -1, [1])
    const height = card.height * flat[1]!.scale
    expect(lifted[1]!.position.y - flat[1]!.position.y).toBeGreaterThan(height * SCREEN_HAND_SETTINGS.lift * 0.9)
    expect(lifted[1]!.position.x).toBeGreaterThan(flat[1]!.position.x)
    for (const i of [0, 2]) expect(lifted[i]!.position.toArray()).toEqual(flat[i]!.position.toArray())
  })

  it("lays the cards of the middle side by side, centred on the picture, square to it and in front of the camera", () => {
    const poses = screenMiddleLayout(2, view, card)
    expect(poses[0]!.position.x).toBeCloseTo(-poses[1]!.position.x)
    for (const pose of poses) {
      expect(pose.position.z).toBeCloseTo(-view.distance, 1)
      expect(pose.quaternion.w).toBe(1)
      expect(card.height * pose.scale).toBeCloseTo(view.halfHeight * SCREEN_MIDDLE_SETTINGS.size)
    }
    expect(screenMiddleLayout(0, view, card)).toEqual([])
  })
})

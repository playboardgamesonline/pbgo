import { Euler, Quaternion, Vector3 } from "three"
import type { CardSize } from "../card/geometry"
import type { Pose } from "../pose"

/**
 * Where the picture's edges are at the distance the hand stands from the camera: half its width and half its height, in world units. The hand is laid in the camera's own frame (x to the right, y up, the camera looks down -z), so the edges of the screen are where these say
 * whatever the window and the view.
 */
export type ScreenView = {
  distance: number
  halfWidth: number
  halfHeight: number
  /** The visitor asks for less motion: the hand does not open round the card under the pointer */
  still?: boolean
}

/** `ScreenView` of a camera whose projection has `m00` and `m11` (the first and second diagonal elements of its projection matrix), for things `distance` in front of it */
export function screenViewOf({ m00, m11 }: { m00: number; m11: number }, distance: number): ScreenView {
  return { distance, halfWidth: distance / m00, halfHeight: distance / m11 }
}

/**
 * How a hand is held at the bottom left of the screen. The numbers are Courtisans' hand: big cards, in a block that leans a little, the first one flush with the left edge and the bottom of every card cut by the bottom edge of the picture. A plain object that a debug
 * panel edits.
 */
export const SCREEN_HAND_SETTINGS = {
  /** How far in front of the camera the hand stands, in world units. How big it looks does not depend on it, since a card is a share of the picture's height: it only sets the units the poses are in, and keeps the hand nearer than anything on the table */
  distance: 6,
  /** A card's height as a share of the picture's half height: 0.66 is a third of the screen */
  size: 0.66,
  /** The distance between two cards as a share of a card's width: under 1 they overlap */
  step: 0.9,
  /** How far the middle of the hand lies from the left edge, as a share of the picture's half width (0: the first card is flush with the edge) */
  x: 0,
  /** Where the middle of the hand stands, as a share of the picture's half width from its middle (-1 the left edge, 0 the middle), whatever the number of cards: the hand opens on both sides of it. Null (the default) holds the hand at the left edge with `x` and `inset` */
  anchor: null as number | null,
  /** The gap kept between the left edge of the screen and the first card, as a share of the picture's half height, the same on every screen shape (the owner's, 2026-12-14: a hand is never flush with the edge; Courtisans' is, at 0) */
  inset: 0.1,
  /** How high the middle of a card stands above the bottom edge of the picture, as a share of the card's height: under 0.5 the bottom of the cards is cut off by the edge. 0.25 shows the top three quarters of a card, the owner's rule for a hand held on the screen (2026-12-02) */
  y: 0.25,
  /** How the block of cards is turned, in radians: pitch, yaw and roll. Only the pitch leans it back a little: no yaw and no roll, so that the fan is centred (the owner's, 2026-12-16): a card alone stands straight, two lean apart by the same angle on each side of the middle */
  rotation: { x: -0.11, y: 0, z: 0 },
  /** How much each card turns about its own axis per card from the middle of the hand, in radians: the cards open as a fan, gently */
  fan: 0.06,
  /** How far each card sinks per card from the middle, as a share of its height: the ends hang lower */
  curve: 0.045,
  /** How far a card advances toward the camera while the pointer is on it, as a share of its height, so that it lies over the cards beside it */
  raise: 0.08,
  /** How the hand opens round the card under the pointer: how far the cards beside it step aside, as a share of a card's width, each one after them half as far, and how much of its own turn in the fan it gives up (1: it stands straight) */
  part: 0.12,
  straighten: 0.6,
  /** How far a card that is picked rises, as a share of its height, so that its whole face, the text at its foot included, is read above the bottom edge (`picked` of `screenHandLayout`), and how far it moves to the right, as a share of its width, so that the first card is clear of the left edge */
  lift: 0.1,
  liftRight: 0.04,
  /** The most of the picture's width the hand takes, the gap at the left edge included, as a share of it (a hand that is wider packs its cards closer, then shrinks them) */
  room: 0.5,
  /** The closest the cards pack, as a share of a card's width, before the hand shrinks to fit the room */
  packed: 0.3,
}
export type ScreenHandSettings = typeof SCREEN_HAND_SETTINGS

type Knob = [label: string, min: number, max: number, step: number]

/** The knobs a debug panel can offer for `SCREEN_HAND_SETTINGS`: every number but the three of the rotation, which is drawn as the three it is */
export const SCREEN_HAND_FIELDS = {
  distance: ["distance from the camera", 2, 20, 0.1],
  size: ["card size", 0.2, 1.5, 0.01],
  step: ["spacing", 0.2, 1.5, 0.01],
  x: ["shift right", -0.5, 1, 0.005],
  inset: ["gap at the left edge", 0, 0.3, 0.005],
  y: ["height of a card's middle", -0.5, 1, 0.005],
  fan: ["fan", 0, 0.6, 0.005],
  curve: ["curve", 0, 0.3, 0.005],
  raise: ["advance under the pointer", 0, 0.6, 0.005],
  part: ["cards beside it step aside", 0, 0.5, 0.005],
  straighten: ["it straightens", 0, 1, 0.05],
  lift: ["rise of a card picked", 0, 0.8, 0.005],
  liftRight: ["shift right of a card picked", 0, 0.5, 0.005],
  room: ["room taken", 0.2, 1, 0.01],
  packed: ["closest spacing", 0.1, 1, 0.01],
} satisfies Partial<Record<keyof ScreenHandSettings, Knob>>

const block = new Quaternion()
const roll = new Quaternion()
const euler = new Euler()
const pivot = new Vector3()

/** How big a hand of `count` cards is drawn and how far apart: the size and the spacing the settings ask for, packed closer when the hand would take more than the room, and shrunk when packing is not enough. Both in world units: `scale` of the cards, `step` between two */
export function screenHandFit(count: number, view: ScreenView, card: CardSize, S: ScreenHandSettings = SCREEN_HAND_SETTINGS): { scale: number; step: number } {
  const wanted = (view.halfHeight * S.size) / card.height
  const width = card.width * wanted
  // The room is counted from the left edge of the picture, so the gap kept there (`inset`) is taken out of it
  const room = S.room * 2 * view.halfWidth - (S.inset ?? 0) * view.halfHeight
  if (count <= 1) return { scale: wanted, step: width * S.step }
  const step = width * S.step
  if ((count - 1) * step + width <= room) return { scale: wanted, step }
  const packed = (room - width) / (count - 1)
  if (packed >= width * S.packed) return { scale: wanted, step: packed }
  // Packed as close as it goes and still too wide: the cards shrink, with the spacing they keep, until the hand is as wide as the room
  const fitted = room / ((count - 1) * S.packed + 1)
  const scale = fitted / card.width
  return { scale, step: fitted * S.packed }
}

/**
 * The slots of a hand of `count` cards held at the bottom left of the screen, in the camera's own frame (x to the right, y up, the camera looks down -z): the poses of cards that stand `view.distance` in front of it. The first card is flush with the left edge of the picture
 * and the hand grows to the right, so the cards already in it stay where they are as others come. The card at index `raised` (-1: none) advances toward the camera so that it lies over its neighbours, straightens, and the cards beside it step aside (`part`, `straighten`), and the cards at the indexes of `picked` rise by `lift` of their height, so that a card picked is read whole. Courtisans' hand, in `SCREEN_HAND_SETTINGS`.
 */
export function screenHandLayout(count: number, view: ScreenView, card: CardSize, S: ScreenHandSettings = SCREEN_HAND_SETTINGS, raised = -1, picked: readonly number[] = []): Pose[] {
  if (count <= 0) return []
  const { scale, step } = screenHandFit(count, view, card, S)
  const height = card.height * scale
  const width = card.width * scale
  block.setFromEuler(euler.set(S.rotation.x, S.rotation.y, S.rotation.z))
  // The middle of the hand: the first card's middle is half a card (less a hair that hangs past the edge) in from the left edge
  const anchored = S.anchor ?? null
  pivot.set(anchored !== null ? anchored * view.halfWidth : -view.halfWidth - width * 0.02 + width / 2 + ((count - 1) * step) / 2 + S.x * view.halfWidth + (S.inset ?? 0) * view.halfHeight, -view.halfHeight + height * S.y, -view.distance)
  const opens = raised >= 0 && raised < count && !view.still
  return Array.from({ length: count }, (_, i) => {
    const t = i - (count - 1) / 2
    const rise = picked.includes(i) ? height * S.lift : 0
    // The hand opens round the card under the pointer: those on its right go right, those on its left go left, less and less the further they are
    const beside = opens ? i - raised : 0
    const aside = beside === 0 ? 0 : (Math.sign(beside) * width * (S.part ?? 0)) / 2 ** (Math.abs(beside) - 1)
    const position = new Vector3(t * step + aside + (rise > 0 ? width * S.liftRight : 0), -Math.abs(t) * height * S.curve + rise, (i === raised || rise > 0 ? height * S.raise : 0) + i * 0.01).applyQuaternion(block).add(pivot)
    const quaternion = new Quaternion().copy(block).multiply(roll.setFromEuler(euler.set(0, 0, -t * S.fan * (opens && i === raised ? 1 - (S.straighten ?? 0) : 1))))
    return { position, quaternion, scale }
  })
}

/** How the cards of a reveal are shown in the middle of the screen: a card's height as a share of the picture's half height, the distance between two as a share of a card's width, and how high their middle stands above the middle of the picture, as a share of its half height */
export const SCREEN_MIDDLE_SETTINGS = { size: 0.8, apart: 1.12, y: 0.08 }
export type ScreenMiddleSettings = typeof SCREEN_MIDDLE_SETTINGS

/**
 * The slots of `count` cards shown side by side in the middle of the screen, in the camera's own frame (the frame of a `ScreenHand`): for the cards a player is shown to be read (a Priest's look, a Baron's comparison), which are for the viewer's eyes, so that they
 * stand square to the screen, big and in the middle, whatever the seat the cards come from. They stand `view.distance` in front of the camera, facing it.
 */
export function screenMiddleLayout(count: number, view: ScreenView, card: CardSize, S: ScreenMiddleSettings = SCREEN_MIDDLE_SETTINGS): Pose[] {
  if (count <= 0) return []
  const scale = (view.halfHeight * S.size) / card.height
  const step = card.width * scale * S.apart
  return Array.from({ length: count }, (_, i) => ({
    position: new Vector3((i - (count - 1) / 2) * step, S.y * view.halfHeight, -view.distance + i * 0.01),
    quaternion: new Quaternion(),
    scale,
  }))
}

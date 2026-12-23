import { Euler, Quaternion, Vector3 } from "three"

/** Where a card is and how it lies: a position, an orientation, a uniform scale, and the pause (seconds) before it flies there from its `from` pose */
export type Pose = { position: Vector3; quaternion: Quaternion; scale: number; delay?: number }

/** Height of a card lying on the table: just above the surface, so its edge and shadow never fight with it */
export const RESTING_HEIGHT = 0.03

/** Lying face up: the front looks at the sky */
export const FACE_UP = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0))
/** Lying face down: the back looks at the sky */
export const FACE_DOWN = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0))

/** How far a card is turned at random, in radians (a third of a degree): the pile is not a block cut by a machine, and nobody sees a card askew */
export const LEAN = 0.006
/** The most a game can ask, in radians (half a degree) */
export const LEAN_MOST = 0.009
const Y = new Vector3(0, 1, 0)

/** A number between -1 and 1 that depends on the key alone (FNV-1a): the same on every render and for every player */
export function hashRandom(key: string) {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return ((h >>> 0) / 4294967295) * 2 - 1
}

const leanAngle = (key: string, amplitude = LEAN) => hashRandom(key) * Math.min(amplitude, LEAN_MOST)

/** A turn about the vertical axis of at most `amplitude` radians (never more than `LEAN_MOST`), always the same for the same key: a hair, so that a pile looks laid by a careful hand */
export const lean = (key: string, amplitude = LEAN) => new Quaternion().setFromAxisAngle(Y, leanAngle(key, amplitude))

export type OnTable = {
  /** Height of the card's centre above the table; raise it by a small step per card to build a pile (default `RESTING_HEIGHT`) */
  y?: number
  /** Default: up */
  face?: "up" | "down"
  /** Turn about the vertical axis, in radians */
  yaw?: number
  /** Key of the card or of its pile: tilts the card a hair, always the same way (see `lean`) */
  lean?: string
  /** Amplitude of that turn, in radians (default `LEAN`, `LEAN_MOST` at most) */
  leanAmplitude?: number
  scale?: number
  /** Seconds before the card flies there */
  delay?: number
}

/** A card lying flat on the table at (x, z) */
export function onTable(x: number, z: number, { y = RESTING_HEIGHT, face = "up", yaw = 0, lean: key, leanAmplitude, scale = 1, delay }: OnTable = {}): Pose {
  const angle = yaw + (key === undefined ? 0 : leanAngle(key, leanAmplitude))
  // A new quaternion every time: the poses of a board are mutated by nobody, but they must never alias FACE_UP / FACE_DOWN
  const quaternion = new Quaternion().setFromAxisAngle(Y, angle).multiply(face === "up" ? FACE_UP : FACE_DOWN)
  const pose: Pose = { position: new Vector3(x, y, z), quaternion, scale }
  if (delay !== undefined) pose.delay = delay
  return pose
}

export type Offset = { x?: number; y?: number; z?: number }

/** The same pose moved by an offset: a card lifted under the pointer, nudged toward the player. The original is left alone */
export function shifted(pose: Pose, { x = 0, y = 0, z = 0 }: Offset): Pose {
  const next: Pose = { position: pose.position.clone().add(new Vector3(x, y, z)), quaternion: pose.quaternion.clone(), scale: pose.scale }
  if (pose.delay !== undefined) next.delay = pose.delay
  return next
}

import { Matrix4, type Object3D, Quaternion, Vector3 } from "three"
import type { Pose } from "../pose"

/** What names a card across mounts: the game's own id for it */
export type CardId = string | number

/** Where a card was last seen, in the world, and what it looked like (`look`: what a card that leaves the table for good needs to be swept away, `Sweep`) */
type Sighting = { position: Vector3; quaternion: Quaternion; scale: Vector3; at: number; look?: unknown; swept?: boolean; to?: Landing }

/** Where the card that came back for a sighting goes, in the world, and whether it lies face up there */
export type Landing = { x: number; y: number; z: number; scale: number; up: boolean }

/** A card that left the table and that no card with its id came back for: where it was in the world and what it looked like */
export type Orphan = { id: CardId; position: Vector3; quaternion: Quaternion; scale: Vector3; look: unknown; to?: Landing }

export type PoseMemoryOptions = {
  /** Milliseconds a sighting stays good for (default 1000): a card that comes back later than that is a new card */
  maxAge?: number
  /** How many cards it keeps track of at once; the oldest sighting goes first (default 512) */
  capacity?: number
  /** The clock, in milliseconds (default `performance.now`) */
  now?: () => number
}

export type PoseMemory = {
  /**
   * Writes down where a card is in the world, for a card with the same id that appears a moment later. `look` is what it looked like, for the sweep of a card that does not come back. `drawn` false for a card that goes before it was ever on the screen (React
   * takes a component down and up again as it first draws it): it left no place, so it is none of the cards of a round that ends
   */
  remember: (id: CardId, object: Object3D, look?: unknown, drawn?: boolean) => void
  /** Where the card named `id` was last seen, in the frame of `object`'s parent, for `object` to fly from. Null when it was not seen, was seen too long ago, or is already at `target`. A sighting is handed back once */
  recall: (id: CardId, object: Object3D, target: Pose) => Pose | null
  /**
   * The cards that left the table at least `after` milliseconds ago with a look and that nobody has asked for yet: a card that may have left for good (the cards of a round, gone when the next one is dealt). Each is handed back once, and
   * stays in the memory, so that a card with its id that comes a moment later still finds it (and the sweep lets go of it: `has`). The oldest first
   */
  orphans: (after: number) => Orphan[]
  /** Whether the memory still holds where the card named `id` was: false once a card with that id has asked for it, or it is too old */
  has: (id: CardId) => boolean
  /**
   * Every card that left its place in the last `within` milliseconds with a look, whether a card with its id came back for it or not: the cards of a round that ends, those that go away and those that go to another place of the table
   * (`Sweep` gathers them all). The latest sighting of each id, oldest first
   */
  departures: (within: number) => Orphan[]
}

// How close a pose has to be to another to count as the same one
const SAME = { distance: 0.01, angle: 0.01, scale: 0.01 }

const placed = new Matrix4()
const inverse = new Matrix4()
const scale = new Vector3()

/** Where `target`, a pose in the frame of `parent`, is in the world */
function landingIn(parent: Object3D | null, target: Pose): Landing {
  parent?.updateWorldMatrix(true, false)
  const at = target.position.clone()
  const up = new Vector3(0, 0, 1).applyQuaternion(target.quaternion)
  if (parent) {
    at.applyMatrix4(parent.matrixWorld)
    up.transformDirection(parent.matrixWorld)
  }
  return { x: at.x, y: at.y, z: at.z, scale: target.scale * (parent ? parent.matrixWorld.getMaxScaleOnAxis() : 1), up: up.y > 0 }
}

/** What the table remembers of the cards that left it: where they were, so a card that appears with the same id starts from there instead of popping into place */
export function createPoseMemory({ maxAge = 1000, capacity = 512, now = () => performance.now() }: PoseMemoryOptions = {}): PoseMemory {
  const seen = new Map<CardId, Sighting>()
  // The latest departures with a look, kept after a card came back for them, for the end of a round
  const left = new Map<CardId, Sighting>()

  return {
    remember(id, object, look, drawn = true) {
      // The matrix cached on the object can be older than its position (a card that was never drawn has none): work it out from the chain of parents
      object.updateWorldMatrix(true, false)
      const sighting: Sighting = { position: new Vector3(), quaternion: new Quaternion(), scale: new Vector3(), at: now(), look }
      object.matrixWorld.decompose(sighting.position, sighting.quaternion, sighting.scale)
      // Delete first so the card goes to the back of the line: the oldest sighting is the first in the map
      seen.delete(id)
      seen.set(id, sighting)
      for (const oldest of seen.keys()) {
        if (seen.size <= capacity) break
        seen.delete(oldest)
      }
      if (!drawn) return
      left.delete(id)
      if (look !== undefined) left.set(id, sighting)
      for (const [old, was] of left) {
        if (left.size <= capacity && sighting.at - was.at <= maxAge) break
        left.delete(old)
      }
    },

    recall(id, object, target) {
      const sighting = seen.get(id)
      if (!sighting) return null
      seen.delete(id)
      if (now() - sighting.at > maxAge) return null
      sighting.to = landingIn(object.parent, target)

      // The sighting is in the world; the card is placed in the frame of its parent
      const parent = object.parent
      if (parent) {
        parent.updateWorldMatrix(true, false)
        inverse.copy(parent.matrixWorld).invert()
      } else {
        inverse.identity()
      }
      placed.compose(sighting.position, sighting.quaternion, sighting.scale).premultiply(inverse)
      const pose: Pose = { position: new Vector3(), quaternion: new Quaternion(), scale: 1 }
      placed.decompose(pose.position, pose.quaternion, scale)
      pose.scale = scale.x

      const there = pose.position.distanceTo(target.position) < SAME.distance && pose.quaternion.angleTo(target.quaternion) < SAME.angle && Math.abs(pose.scale - target.scale) < SAME.scale
      return there ? null : pose
    },

    orphans(after) {
      const found: Orphan[] = []
      const time = now()
      for (const [id, sighting] of seen) {
        if (sighting.look === undefined || sighting.swept || time - sighting.at < after || time - sighting.at > maxAge) continue
        sighting.swept = true
        found.push({ id, position: sighting.position, quaternion: sighting.quaternion, scale: sighting.scale, look: sighting.look })
      }
      return found
    },

    departures(within) {
      const time = now()
      const found: Orphan[] = []
      for (const [id, sighting] of left) {
        if (time - sighting.at > within) continue
        found.push({ id, position: sighting.position, quaternion: sighting.quaternion, scale: sighting.scale, look: sighting.look, to: sighting.to })
      }
      return found
    },

    has(id) {
      const sighting = seen.get(id)
      return !!sighting && now() - sighting.at <= maxAge
    },
  }
}

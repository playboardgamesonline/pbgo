"use client"

import { useFrame } from "@react-three/fiber"
import { easing } from "maath"
import { useRef } from "react"
import { type Camera, type Group, Quaternion, MeshMatcapMaterial, type Texture, Vector3 } from "three"
import { studioLight } from "../model/studio-light"
import { CROWN_SHAPE, crownGeometry } from "./crown-geometry"

/** The beat the crown takes now and then: how much brighter it grows at its top */
const GLOW_BEAT = 0.22
/** How fast the crown turns about its own vertical, in radians a second */
const SPIN = 0.7
/** Scratch vectors of the frame loop, so that it allocates nothing */
const CENTRE = new Vector3()
const AWAY = new Vector3()
const TO = new Vector3()
const UP = new Vector3()
const NORMAL = new Vector3()
const FLAT = new Vector3()
const TURN = new Quaternion()
const STANDS = new Vector3()
const VERTICAL = new Vector3(0, 1, 0)

/**
 * Where a thing that stands on the table at `at` is to go, along the table, to be seen `reach` farther from the camera and straight above it on the screen (`out`, at the height of `at`), and the way up it is to stand (`up`) so that it is seen upright: the points
 * seen straight above `at` lie in the plane through the camera, `at` and the screen's up, and the thing goes along the table and rises in that plane. Standing on the vertical of the table it would lean toward the side of the screen it is on.
 */
export function screenUp(camera: Camera, at: Vector3, reach: number, out: Vector3, up: Vector3): void {
  camera.getWorldPosition(TO)
  TO.subVectors(at, TO)
  UP.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(TURN))
  NORMAL.crossVectors(TO, UP).normalize()
  // along the table, in that plane, away from the camera
  FLAT.set(NORMAL.z, 0, -NORMAL.x)
  if (FLAT.lengthSq() < 1e-12) FLAT.set(TO.x, 0, TO.z)
  if (FLAT.lengthSq() < 1e-12) FLAT.set(0, 0, -1)
  FLAT.normalize()
  if (FLAT.x * TO.x + FLAT.z * TO.z < 0) FLAT.negate()
  out.copy(at).addScaledVector(FLAT, reach)
  // the vertical of the table, laid in that plane
  up.set(0, 1, 0).addScaledVector(NORMAL, -NORMAL.y).normalize()
}

/** The mesh and its material, one of each for every crown of the page: the beat follows the clock, so it is the same for all. Built on first use, in the browser */
let shared: { geometry: ReturnType<typeof crownGeometry>; material: MeshMatcapMaterial } | null = null
function crownMesh() {
  shared ??= { geometry: crownGeometry(), material: new MeshMatcapMaterial({ matcap: studioLight(), vertexColors: true }) }
  return shared
}

const noRaycast = () => null

/** A picture a game shows over the avatar of the player of the turn in place of the crown: its texture and its proportions, width over height (TimeBomb's wire cutters) */
export type TurnMarker = { texture: Texture; aspect: number }

/** The picture of a `TurnMarker`, a sprite that always faces the camera, standing on its foot: `size` is its height, given by the group it is in */
function MarkerSprite({ marker }: { marker: TurnMarker }) {
  return (
    <sprite center={[0.5, 0]} scale={[marker.aspect, 1, 1]} raycast={noRaycast}>
      <spriteMaterial map={marker.texture} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

/**
 * Crown of the player whose turn it is: a soft, rounded crown in 3D (`crownGeometry`: a thick band rising into five points, gold going to orange downward, in the soft light of a matcap), built in code with no file to load, that turns slowly over their avatar and bobs. It does not travel around the
 * table. A game can show its own picture instead (`marker`: a sprite that always faces the camera and bobs the same way, with no spin). `position`: the centre of the avatar. `reach`: how far from that centre, along the table, the near side of the crown stands, on the side away from the camera: with the avatar's radius, the crown stands just behind the edge of the avatar that the screen shows at
 * its top, so it is centred above the round of the avatar at every seat and for any turn of the camera. `size`: its height. `yaw`: how far the frame it stands in is turned about the vertical (the frame of a seat): the crown takes it back, so that the world is its frame.
 */
export function TurnCrown({
  show,
  position,
  size = 0.9,
  reach = 0,
  yaw = 0,
  marker,
}: {
  show: boolean
  position: [number, number, number]
  size?: number
  reach?: number
  yaw?: number
  marker?: TurnMarker | null
}) {
  const anchor = useRef<Group>(null)
  const ref = useRef<Group>(null)
  const spin = useRef<Group>(null)
  const { geometry, material } = crownMesh()
  useFrame(({ clock, camera }, dt) => {
    const g = ref.current
    const a = anchor.current
    if (!g || !a) return
    easing.damp(g.scale, "x", show ? size : 0.0001, 0.25, dt)
    g.scale.y = g.scale.z = g.scale.x
    // the crown stands `reach` and half its own radius from the avatar's centre, along the table, the way the screen shows going up from it, and rises straight up the screen: centred above the avatar and upright at every seat, for any turn of the camera and of the plate
    a.getWorldPosition(CENTRE)
    screenUp(camera, CENTRE, reach + CROWN_SHAPE.radius * 0.5 * g.scale.x, AWAY, STANDS)
    AWAY.addScaledVector(STANDS, 0.05 + (show ? (0.5 + 0.5 * Math.sin(clock.elapsedTime * 2)) * 0.06 : 0))
    g.position.copy(a.worldToLocal(AWAY))
    g.quaternion.setFromUnitVectors(VERTICAL, STANDS).premultiply(a.getWorldQuaternion(TURN).invert())
    if (!marker) {
      spin.current?.rotateY(dt * SPIN)
      crownMesh().material.color.setScalar(1 + GLOW_BEAT * Math.pow(0.5 + 0.5 * Math.sin(clock.elapsedTime * 3.4), 6))
    }
    g.visible = g.scale.x > 0.02
  })
  return (
    <group ref={anchor} position={position} rotation-y={-yaw}>
      <group ref={ref} scale={0.0001} visible={false}>
        {marker ? (
          <MarkerSprite marker={marker} />
        ) : (
          <group ref={spin}>
            <mesh geometry={geometry} material={material} raycast={noRaycast} />
          </group>
        )}
      </group>
    </group>
  )
}

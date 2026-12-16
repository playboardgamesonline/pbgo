import { Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector2, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { cardGeometry } from "./geometry"
import { keepsPointer, restingPlace } from "./press"
import { CARD_STATE_SETTINGS, stateLook } from "./states"

/** A card of a board: Flip 7's at a table of three (1.2 by 1.88 units, at 0.853) */
const [WIDTH, HEIGHT] = [1.2 * 0.853, 1.88 * 0.853]

/** The camera of a board, looking down at the table from the viewer's side as the boards' cameras do (tilted 46°, 23 units away, a field of 34°) */
function boardCamera(): PerspectiveCamera {
  const camera = new PerspectiveCamera(34, 1440 / 900, 0.1, 200)
  const tilt = (46 * Math.PI) / 180
  camera.position.set(0, 23 * Math.sin(tilt), 23 * Math.cos(tilt))
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld(true)
  return camera
}

/**
 * A card lying face up in the middle of the table, built as a `Card` is: its group at its place, turned to lie flat, and in it what rises with its state (the face it is drawn with), raised by `lift` of its height, which is the world's up and the card's own
 * z when it lies face up. With `resting`, the place it lies at, which does not rise
 */
function lyingCard(lift: number, resting: boolean): Group {
  const card = new Group()
  card.position.set(0, 0.03, 0)
  card.rotation.x = -Math.PI / 2
  const rise = new Group()
  rise.position.set(0, 0, lift * HEIGHT)
  rise.add(new Mesh(cardGeometry(WIDTH, HEIGHT), new MeshBasicMaterial()))
  card.add(rise)
  if (resting) card.add(restingPlace(cardGeometry(WIDTH, HEIGHT)))
  card.updateMatrixWorld(true)
  return card
}

/** Whether a pointer over the point of the card that lies `from` of its length in from its nearer edge (the one toward the viewer), where the card lies, reaches the card */
function pressAt(card: Group, from: number): boolean {
  const camera = boardCamera()
  // the nearer edge of a card lying face up is its own -y: the card's top looks away from the viewer
  const point = new Vector3(0, -HEIGHT / 2 + from * HEIGHT, 0)
  // where it lies: the place of the card with no lift
  const lying = new Group()
  lying.position.copy(card.position)
  lying.rotation.copy(card.rotation)
  lying.updateMatrixWorld(true)
  const ndc = lying.localToWorld(point).project(camera)
  const raycaster = new Raycaster()
  raycaster.setFromCamera(new Vector2(ndc.x, ndc.y), camera)
  return raycaster.intersectObject(card, true).length > 0
}

describe("where a card takes the pointer", () => {
  const snappy = stateLook("hover", { ...CARD_STATE_SETTINGS, hoverLift: 0.2 }).lift
  const table = stateLook("hover").lift

  it("lost the press near the edge of a card that rose under the pointer: the card drawn has left a pointer that stayed still (GAM-80, the Steal of Flip 7: With a Vengeance)", () => {
    // the snappy look of a card game raises a card a fifth of its height; the table's own, a tenth
    expect(pressAt(lyingCard(snappy, false), 0.1)).toBe(false)
    expect(pressAt(lyingCard(table, false), 0.04)).toBe(false)
    // at rest the card is there
    expect(pressAt(lyingCard(0, false), 0.1)).toBe(true)
  })

  it("takes the press where the card lies, however far its state raises it", () => {
    for (const lift of [0, table, snappy, stateLook("selected").lift, 0.42]) {
      for (const from of [0.02, 0.1, 0.2, 0.5, 0.8, 0.98]) expect(pressAt(lyingCard(lift, true), from), `a card raised ${lift} of its height, at ${from} of its length`).toBe(true)
    }
  })

  it("is never drawn, and is a plane of the card's own shape that takes the pointer from either side, so that a card lying face down takes it too", () => {
    const place = restingPlace(cardGeometry(WIDTH, HEIGHT))
    expect(place.visible).toBe(false)
    const card = lyingCard(snappy, false)
    card.rotation.x = Math.PI / 2
    card.add(place)
    card.updateMatrixWorld(true)
    expect(pressAt(card, 0.1)).toBe(true)
  })
})

describe("which cards keep the pointer from what lies behind them", () => {
  it("lets it by for a card that is no control and asks nothing of it: the fan an opponent holds over the area that takes the press of its ends (Trio)", () => {
    expect(keepsPointer({ pressable: false, draggable: false, hears: false })).toBe(false)
  })
  it("keeps it for a card that can be pressed or dragged, and for one that asks to hear of the pointer (a hand that brings the card under it forward, a card with a hint)", () => {
    expect(keepsPointer({ pressable: true, draggable: false, hears: false })).toBe(true)
    expect(keepsPointer({ pressable: false, draggable: true, hears: false })).toBe(true)
    expect(keepsPointer({ pressable: false, draggable: false, hears: true })).toBe(true)
  })
})

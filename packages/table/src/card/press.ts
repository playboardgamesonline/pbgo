import { type BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial } from "three"

/** The material of the resting place of a card: never drawn, it only has to be there for the pointer to be tested against the plane, from either side (a card may lie face down) */
const UNSEEN = new MeshBasicMaterial({ visible: false, side: DoubleSide })

/**
 * Where a card in a state takes the pointer: where it lies as well as where it is drawn. A card that can be chosen rises under the pointer (its `hover` state: `hoverLift` of its height, a fifth in the snappy look of a card game) and a card pressed dips
 * back; the pointer is tested again only when it moves, so a card that rose from under a pointer that stays still is no longer under it when it is pressed, and the press is lost: seen from the camera of a table, the nearer fifth of a card that lies on it
 * took no press (GAM-80: a card taken with the Steal of Flip 7: With a Vengeance did nothing there). A plane of the card's own shape at its place, which neither rises nor grows with its state, lies under the card that rises: the card keeps the pointer as
 * it rises and dips, and a press where it lies counts. It is never drawn (`visible` false), and three.js tests the pointer against a mesh that is not drawn.
 */
export function restingPlace(geometry: BufferGeometry): Mesh {
  const mesh = new Mesh(geometry, UNSEEN)
  mesh.visible = false
  mesh.name = "resting place"
  return mesh
}

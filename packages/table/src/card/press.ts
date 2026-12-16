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

/**
 * Whether a card keeps the pointer from what lies behind it: a card that is a control (it can be pressed or dragged) or that asks to hear of the pointer (`onHover`: the hand that brings the card under the pointer forward). Any other card lets the pointer by, as it
 * lets a click by already: an area that takes the press behind a hand of cards (a `Hotspot` under the fan that an opponent holds, or round a player's cards) is pointed at through them, so that its light and its hand cursor show over the cards and not only
 * beside them (the Trio of 16 December 2026: the lowest and the highest card of an opponent's hand took the click and showed nothing under the pointer, which only lit beside the fan).
 */
export function keepsPointer({ pressable, draggable, hears }: { pressable: boolean; draggable: boolean; hears: boolean }): boolean {
  return pressable || draggable || hears
}

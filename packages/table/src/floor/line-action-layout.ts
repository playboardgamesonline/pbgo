import type { TableBox } from "../box"

/** How a button lies beside the cards of a player: its diameter and the gap before it, both a share of the height of a card as it lies on the table */
export const LINE_ACTION_SETTINGS = { size: 0.66, gap: 0.2 }

/** The room the button takes at the right of a line, from its last card: what a layout keeps free for it, `cardDepth` being the height of a card as it lies on the table */
export const lineActionRoom = (cardDepth: number): number => cardDepth * (LINE_ACTION_SETTINGS.gap + LINE_ACTION_SETTINGS.size)

/** Where the button lies, in the frame of the seat: at the right of the box of the cards as they lie, at the middle of their height */
export function lineActionPlace(box: TableBox): { x: number; z: number; size: number } {
  const depth = box.maxZ - box.minZ
  const size = depth * LINE_ACTION_SETTINGS.size
  return { x: box.maxX + depth * LINE_ACTION_SETTINGS.gap + size / 2, z: (box.minZ + box.maxZ) / 2, size }
}

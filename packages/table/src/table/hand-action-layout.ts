import type { CardSize } from "../card/geometry"
import { SCREEN_HAND_SETTINGS, type ScreenHandSettings, type ScreenView, screenHandFit, screenHandLayout } from "./screen-hand-layout"

/** How the buttons of the hand on the screen are laid out: their size and the gaps, as shares of the height a card of the hand is drawn at, so that they grow and shrink with the hand */
export const HAND_ACTION_SETTINGS = {
  /** The width and the depth of a button: a little wider than a card, hardly more than twice as wide as it is deep */
  width: 0.62,
  depth: 0.24,
  /** The height of its lettering */
  label: 0.1,
  /** The gap between the last card of the hand and the buttons, and between two buttons one above the other */
  gap: 0.08,
  /** The gap between two round buttons side by side, as a share of their size */
  apart: 0.12,
  /** How far above the bottom edge of the picture the lowest button lies at the least */
  margin: 0.1,
}
export type HandActionSettings = typeof HAND_ACTION_SETTINGS

/** Where a button of the hand lies, in the frame of the hand on the screen (`ScreenHand`): its middle, and its size, in the frame's units */
export type HandActionPlace = { x: number; y: number; z: number; width: number; depth: number; label: number }

/**
 * The place of the button `index` (0 the lowest) of a hand of `count` cards held on the screen: just right of the last card, the lowest level with the middle of the cards (but never under the bottom edge of the picture), the others above it. The hand of
 * no card has its buttons where its first card would be. Pure: the hand's own layout (`screenHandLayout`) says where its last card is.
 */
export function handActionPlace(
  index: number,
  count: number,
  view: ScreenView,
  card: CardSize,
  hand: ScreenHandSettings = SCREEN_HAND_SETTINGS,
  S: HandActionSettings = HAND_ACTION_SETTINGS,
): HandActionPlace {
  const { scale } = screenHandFit(Math.max(1, count), view, card, hand)
  const height = card.height * scale
  const width = S.width * height
  const depth = S.depth * height
  const gap = S.gap * height
  const last = screenHandLayout(Math.max(1, count), view, card, hand).at(-1)!.position
  const right = count > 0 ? last.x + (card.width * scale) / 2 : -view.halfWidth
  const lowest = Math.max(last.y, -view.halfHeight + S.margin * height + depth / 2)
  return { x: right + gap + width / 2, y: lowest + index * (depth + gap), z: last.z + 0.02, width, depth, label: S.label * height }
}

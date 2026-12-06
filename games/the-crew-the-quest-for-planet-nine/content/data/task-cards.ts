import type { SeedDoc } from "@pbgo/content-kit"
import { COLOR_KEYS, VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardValue, ColorKey } from "../../apps/studio/schemaTypes/constants.ts"

// A task card holds no text of its own: it is a small version of a color card (p. 8), named by its value and its color, and the playing card it asks for is read from them by the engine. One card of each value
// in each color and none for a rocket (p. 2), so no quantity.

/** The `_id` of a task card: `task-card-pink-1` … `task-card-yellow-9`. */
export const taskCardId = (color: ColorKey, value: CardValue) => `task-card-${color}-${value}`

/** A task card of the task deck: its color, its value and its `_id`. */
export type TaskCardRef = { color: ColorKey; value: CardValue; id: string }

/** The 36 task cards, color by color in the order of the rulebook (p. 3), 1 to 9 in each. */
export const TASK_CARD_LIST: TaskCardRef[] = COLOR_KEYS.flatMap((color) => VALUES.map((value) => ({ color, value, id: taskCardId(color, value) })))

/** The seed documents of the 36 task cards. */
export function buildTaskCards(): SeedDoc[] {
  return TASK_CARD_LIST.map(({ color, value, id }) => ({ _id: id, _type: "taskCard", value, color }))
}

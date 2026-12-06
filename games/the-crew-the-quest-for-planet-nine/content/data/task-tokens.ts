import type { SeedDoc } from "@pbgo/content-kit"
import { TASK_TOKEN_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { TaskTokenKey } from "../../apps/studio/schemaTypes/constants.ts"

// A task token holds no text of its own: it prints a figure, the Ω or chevrons (p. 14), and the order it puts on a task is the engine's. One token of each, so no quantity.

/** The `_id` of a task token: `task-token-number-1`, `task-token-omega`, `task-token-arrow-4`. */
export const taskTokenId = (key: TaskTokenKey) => `task-token-${key}`

/** The seed documents of the ten task tokens, in the order of the rulebook (p. 14): the numbers 1 to 5, the Ω, then the arrows of one to four chevrons. */
export function buildTaskTokens(): SeedDoc[] {
  return TASK_TOKEN_KEYS.map((key) => ({ _id: taskTokenId(key), _type: "taskToken", key }))
}

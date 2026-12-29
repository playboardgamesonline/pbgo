import type { SeedDoc } from "@pbgo/content-kit"
import { type SetKey, SETS } from "../../src/lib/sets.ts"

/** The `_id` of a set of discs: `set-rose` */
export const setId = (key: SetKey) => `set-${key}`

/** The seed documents of the six sets of the box: the game key only, the pictures coming with the art */
export const buildSets = (): SeedDoc[] => SETS.map(({ key }) => ({ _id: setId(key), _type: "discSet", key }))

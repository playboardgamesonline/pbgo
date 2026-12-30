import type { SeedDoc } from "@pbgo/content-kit"
import { LEVEL_VALUES } from "../../apps/studio/schemaTypes/constants.ts"

export const levelId = (value: number) => `level-${value}`

/** The 12 levels: a number each, and the picture that comes with the art */
export const buildLevels = (): SeedDoc[] => LEVEL_VALUES.map((value) => ({ _id: levelId(value), _type: "level", value }))

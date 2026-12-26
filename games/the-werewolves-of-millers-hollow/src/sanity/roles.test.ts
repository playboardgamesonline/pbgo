import { ROLE_KEYS } from "@the-werewolves-of-millers-hollow/engine"
import { describe, expect, it } from "vitest"
import { ROLES } from "../../apps/studio/schemaTypes/constants"

describe("the Studio's characters", () => {
  it("are every character the engine knows, in its order", () => {
    expect(ROLES.map((r) => r.value)).toEqual([...ROLE_KEYS])
  })
})

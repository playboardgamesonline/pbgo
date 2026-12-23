import { describe, expect, it } from "vitest"
import { gameCloth, plainCloth, TABLE_WEAVE } from "./surface"

describe("plainCloth", () => {
  const lattice = { kind: "lattice", line: "#345558" } as const

  it("keeps the fabric and leaves out what is printed on it", () => {
    expect(plainCloth(gameCloth("#24242a", lattice)).layers).toEqual([TABLE_WEAVE])
  })

  it("keeps the colour of a cloth whose only layers were prints, which a neutral matcap reads from the baked picture", () => {
    expect(plainCloth(gameCloth("#00282b", lattice, "velvet")).layers).toEqual([{ kind: "fill", color: "#00282b" }])
  })
})

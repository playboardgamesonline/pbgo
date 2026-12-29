import { expect, it } from "vitest"
import { SET_PICTURES } from "../lib/catalog"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

it("asks Sanity for every word of the board and every picture of a set", () => {
  const fields = (name: string) => (CATALOG_QUERY.match(new RegExp(`"${name}": [^{]*\\{([^}]*)\\}`))?.[1] ?? "").split(",").map((field) => field.trim())
  expect(fields("texts")).toEqual([...WORD_FIELDS])
  expect(fields("sets")).toEqual(["key", ...SET_PICTURES])
})

import { expect, it } from "vitest"
import { WORD_FIELDS } from "../../src/lib/words.ts"
import { texts } from "./schemaTypes/texts"

it("lists in the Board tab the words of the board, no more and no fewer, in order", () => {
  const fields = texts.fields as { name: string; group?: string }[]
  expect(fields.filter(({ group }) => group === "board").map(({ name }) => name)).toEqual([...WORD_FIELDS])
})

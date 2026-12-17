import { StackIcon } from "@sanity/icons/Stack"
import { defineField, defineType } from "sanity"
import { CARDS, titleOf } from "./constants"

// One document per card of the deck (p. 4): the 55 numbered cards and the Joker, each the only one of its kind, each with a face of its own. Drop the face on the "Visual" field, or let the seed place the art
// files (docs/content-pipeline.md). The form follows the rules every game's cards follow (the skill `game-sanity-create`): the English game key first (the engine's `n-17`, `joker`), the visual last, no Effect
// or Rule field, no description under a field. A numbered card is named by its number, so it has no name to translate; the Joker's name is the `joker` word of the board, in `texts`. What the Joker does is the
// engine's (its player gives it a value from 0 to 56).
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: StackIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: CARDS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(CARDS, key) ?? key, media }),
  },
})

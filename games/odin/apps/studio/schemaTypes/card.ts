import { StackIcon } from "@sanity/icons/Stack"
import { defineField, defineType } from "sanity"
import { COLORS, NUMBERS, titleOf } from "./constants"

// One document per card: the 54 cards of the deck, one of each number in each colour, each with a face of its own. Drop the face on the "Visual" field, or let the seed place the art files (docs/content-pipeline.md).
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the identity first and the visual last. A card is named by its number and its colour,
// so it has no name to translate, and no quantity: every card of the deck is the only one of its kind.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: StackIcon,
  fields: [
    defineField({ name: "number", title: "Number", type: "number", options: { list: NUMBERS.map((number) => ({ title: String(number), value: number })) }, validation: (r) => r.required() }),
    defineField({ name: "color", title: "Color", type: "string", options: { list: COLORS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [
    {
      name: "colorNumber",
      title: "Color, then number",
      by: [
        { field: "color", direction: "asc" },
        { field: "number", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { color: "color", number: "number", media: "image" },
    prepare: ({ color, number, media }) => ({ title: `${titleOf(COLORS, color) ?? "?"} ${number ?? "?"}`, media }),
  },
})

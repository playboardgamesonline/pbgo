import { StackIcon } from "@sanity/icons/Stack"
import { defineField, defineType } from "sanity"
import { COLORS, titleOf, VALUE_CHOICES } from "./constants"

// One document per color card, the large playing cards: the 36 cards valued 1 to 9 in the four colors (p. 2), each with a face of its own. Drop the face on the "Visual" field, or let the seed place the art files
// (docs/content-pipeline.md). The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the identity first and the visual last.
// A color card is named by its value and its color, so it has no name to translate, and no quantity: every card is the only one of its kind.
export const colorCard = defineType({
  name: "colorCard",
  title: "Color card",
  type: "document",
  icon: StackIcon,
  fields: [
    defineField({ name: "value", title: "Value", type: "number", options: { list: VALUE_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "color", title: "Color", type: "string", options: { list: COLORS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [
    {
      name: "colorValue",
      title: "Color, then value",
      by: [
        { field: "color", direction: "asc" },
        { field: "value", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { color: "color", value: "value", media: "image" },
    prepare: ({ color, value, media }) => ({ title: `${titleOf(COLORS, color) ?? "?"} ${value ?? "?"}`, media }),
  },
})

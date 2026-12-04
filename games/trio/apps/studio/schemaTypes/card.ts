import { NumberIcon } from "@sanity/icons/Number"
import { defineField, defineType } from "sanity"
import { NUMBER_CHOICES } from "./constants"

// One document per number: 12 cards for the 36 of the box, the three copies of a number sharing one face. Drop the face on the "Visual" field, or let the seed place the art files (docs/content-pipeline.md).
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the identity first, the quantity second to last and the visual last.
// A card is named by its number, so it has no name to translate and no key: the number is its identity. Its colour and the numbers it is connected to are printed on its face, and what they do is the engine's.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: NumberIcon,
  fields: [
    defineField({ name: "number", title: "Number", type: "number", options: { list: NUMBER_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "quantity", title: "Quantity", type: "number", validation: (r) => r.required().integer().min(1) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "number", title: "Number", by: [{ field: "number", direction: "asc" }] }],
  preview: {
    select: { number: "number", quantity: "quantity", media: "image" },
    prepare: ({ number, quantity, media }) => ({ title: String(number ?? "?"), subtitle: `× ${quantity ?? "?"}`, media }),
  },
})

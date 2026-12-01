import { NumberIcon } from "@sanity/icons/Number"
import { defineField, defineType } from "sanity"
import { CARD_CHOICES, titleOf } from "./constants"

// One document per different card (a 2/4, a 3/4 with its 4 dots, the 1/5 with the ★…): 36 cards for the 40 of the box. Every copy of a card shares its face, so a card holds one picture. Drop it on the "Visual" field, or let the seed place the art files
// (docs/content-pipeline.md). The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, an English game key, the quantity second to last and the visual last.
// A card is named by the two values printed on it, so it has no name to translate: the key is its values, with its setup symbol or its star.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: NumberIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: CARD_CHOICES, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "order", title: "Order", type: "number", readOnly: true, validation: (r) => r.required().integer().min(0) }),
    defineField({ name: "quantity", title: "Quantity", type: "number", validation: (r) => r.required().integer().min(1) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "sheetOrder", title: "Order of the card sheet", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { key: "key", quantity: "quantity", media: "image" },
    prepare: ({ key, quantity, media }) => ({
      title: titleOf(CARD_CHOICES, key) ?? key,
      subtitle: `× ${quantity ?? "?"}`,
      media,
    }),
  },
})

import { NumberIcon } from "@sanity/icons/Number"
import { defineField, defineType } from "sanity"

// One document per card, from 2 to 99. A card is its number: it has no name to translate.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: NumberIcon,
  fields: [
    defineField({ name: "value", title: "Value", type: "number", validation: (r) => r.required().integer().min(2).max(99) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "value", title: "Value", by: [{ field: "value", direction: "asc" }] }],
  preview: {
    select: { value: "value", media: "image" },
    prepare: ({ value, media }) => ({ title: String(value ?? "?"), media }),
  },
})

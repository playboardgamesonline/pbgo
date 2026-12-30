import { NumberIcon } from "@sanity/icons/Number"
import { defineField, defineType } from "sanity"

// One document per level, from 1 to 12, with the picture of its card.
export const level = defineType({
  name: "level",
  title: "Level",
  type: "document",
  icon: NumberIcon,
  fields: [
    defineField({ name: "value", title: "Value", type: "number", validation: (r) => r.required().integer().min(1).max(12) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "value", title: "Value", by: [{ field: "value", direction: "asc" }] }],
  preview: {
    select: { value: "value", media: "image" },
    prepare: ({ value, media }) => ({ title: String(value ?? "?"), media }),
  },
})

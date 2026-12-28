import { StackIcon } from "@sanity/icons/Stack"
import { defineField, defineType } from "sanity"
import { CATEGORIES, titleOf, VALUE_CHOICES } from "./constants"

// One document per card: the 48 cards of the four suits and the two Jesters, each the only one of its kind and named by what is printed on it, so no name to translate and no quantity.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: StackIcon,
  fields: [
    defineField({ name: "category", title: "Suit", type: "string", options: { list: CATEGORIES, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "value", title: "Value", type: "number", options: { list: VALUE_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [
    {
      name: "categoryValue",
      title: "Suit, then value",
      by: [
        { field: "category", direction: "asc" },
        { field: "value", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { category: "category", value: "value", media: "image" },
    prepare: ({ category, value, media }) => ({ title: `${titleOf(CATEGORIES, category) ?? "?"} ${value ?? "?"}`, media }),
  },
})

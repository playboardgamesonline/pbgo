import { ColorWheelIcon } from "@sanity/icons/ColorWheel"
import { defineField, defineType } from "sanity"
import { SUITS, titleOf } from "./constants"

// The four suits of the suited cards, listed once with their pictogram: a suited card picks its suit by key, from a dropdown (a reference to a document that only exists as a draft would not survive publishing).
// The form follows the rules of the Studio forms (the skill `game-sanity-create`): no description under a field, an English game key, the name translated (a suit is named by a word), the visual last.
// Which suit is trump is a rule of the engine, not a field.
export const suit = defineType({
  name: "suit",
  title: "Suit",
  type: "document",
  icon: ColorWheelIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: SUITS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "pictogram", title: "Pictogram", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", media: "pictogram" },
    prepare: ({ key, media }) => ({ title: titleOf(SUITS, key) ?? key, media }),
  },
})

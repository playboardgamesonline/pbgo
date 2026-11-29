import { ColorWheelIcon } from "@sanity/icons/ColorWheel"
import { defineField, defineType } from "sanity"
import { COLORS, titleOf } from "./constants"

// The six colours of the deck, listed once: a card picks its colour by key, from a dropdown (a reference to a document that only exists as a draft would not survive publishing).
// The form follows the rules of the Studio forms (the skill `game-sanity-create`): no description under a field, an English game key, and the name is translated: a colour is named by a word.
export const color = defineType({
  name: "color",
  title: "Color",
  type: "document",
  icon: ColorWheelIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: COLORS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key" },
    prepare: ({ key }) => ({ title: titleOf(COLORS, key) ?? key }),
  },
})

import { ColorWheelIcon } from "@sanity/icons/ColorWheel"
import { defineField, defineType } from "sanity"
import { COLORS, titleOf } from "./constants"

// The four colors of the color cards and the task cards, listed once with their colour and their pictogram, the symbol each color has on its cards (p. 3): a card picks its color by key, from a dropdown (a
// reference to a document that only exists as a draft would not survive publishing). The form follows the rules of the Studio forms (the skill `game-sanity-create`): no description under a field, an English game
// key, the name translated (a color is named by a word), the visual last. The colour is the one the board paints a card of the color with while its picture is missing, as Hanabi's suits have theirs. The rocket
// cards, the fifth suit, are a list of their own, and which suit is trump is a rule of the engine, not a field.
export const color = defineType({
  name: "color",
  title: "Color",
  type: "document",
  icon: ColorWheelIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: COLORS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "color", title: "Hex code", type: "string", validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/, { name: "hex" }).error("The colour of the color's cards, as #RRGGBB") }),
    defineField({ name: "pictogram", title: "Pictogram", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", color: "color", media: "pictogram" },
    prepare: ({ key, color, media }) => ({ title: titleOf(COLORS, key) ?? key, subtitle: color, media }),
  },
})

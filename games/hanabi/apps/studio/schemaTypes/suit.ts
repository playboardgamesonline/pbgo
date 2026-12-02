import { ColorWheelIcon } from "@sanity/icons/ColorWheel"
import { defineField, defineType } from "sanity"
import { EXTENSIONS, expansionNote, SUITS, titleOf } from "./constants"

// The colours of the cards, listed once with their pictures: a card picks its colour by key. The five of the base game, then the two of the card expansions, each marked with the box it comes from.
// Studio form rules (skill `game-sanity-create`): no `description`, no rule (the order a firework is built in is the engine's), an English game key, the visual is the last field
export const suit = defineType({
  name: "suit",
  title: "Color",
  type: "document",
  icon: ColorWheelIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: SUITS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "extension", title: "Expansion", type: "string", readOnly: true, options: { list: EXTENSIONS, layout: "radio" }, initialValue: "base", validation: (r) => r.required() }),
    defineField({
      name: "color",
      title: "Hex code",
      type: "string",
      validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/, { name: "hex" }).error("The colour of the numbers printed on the cards, as #RRGGBB (none for the multicolor cards, whose numbers are a gradient)"),
    }),
    defineField({ name: "firework", title: "Firework", type: "image" }),
    defineField({ name: "pictogram", title: "Pictogram", type: "image" }),
  ],
  preview: {
    select: { key: "key", color: "color", extension: "extension", media: "pictogram" },
    prepare: ({ key, color, extension, media }) => ({ title: titleOf(SUITS, key) ?? key, subtitle: [color, expansionNote(extension)].filter(Boolean).join(" · "), media }),
  },
})

import { HomeIcon } from "@sanity/icons/Home"
import { defineField, defineType } from "sanity"
import { BUILDINGS, titleOf } from "./constants"

// One document per building of The Village: its card on the table beside its occupant. Same order as a character: the game key, the name, the effect, the visual last.
export const building = defineType({
  name: "building",
  title: "Building",
  type: "document",
  icon: HomeIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: BUILDINGS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "effect", title: "Effect", type: "localeText" }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(BUILDINGS, key) ?? key, media }),
  },
})

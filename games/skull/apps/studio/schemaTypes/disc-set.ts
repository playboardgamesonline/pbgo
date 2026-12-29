import { CircleIcon } from "@sanity/icons/Circle"
import { defineField, defineType } from "sanity"
import { SETS } from "../../../src/lib/sets"

const picture = (name: string, title: string) => defineField({ name, title, type: "image" })

/** One document per player's set of the box: the back its four discs share, its flower, its skull and the two sides of its mat */
export const discSet = defineType({
  name: "discSet",
  title: "Set of discs",
  type: "document",
  icon: CircleIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: SETS.map(({ key, title }) => ({ title, value: key })), layout: "dropdown" }, validation: (r) => r.required() }),
    picture("back", "Back of the discs"),
    picture("flower", "Flower"),
    picture("skull", "Skull"),
    picture("mat", "Mat"),
    picture("matFlower", "Mat, flower side"),
  ],
  preview: {
    select: { key: "key", media: "flower" },
    prepare: ({ key, media }) => ({ title: SETS.find((set) => set.key === key)?.title ?? key, media }),
  },
})

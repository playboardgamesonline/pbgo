import { DocumentTextIcon } from "@sanity/icons/DocumentText"
import { defineField, defineType } from "sanity"
import { CARDS, titleOf } from "./constants"

// One document per card of the deck, each in one copy. The form follows the rules of every game's cards (the skill `game-sanity-create`): the English game key first, the name, the effect (shown by the board while the card is looked at, never read by a rule), the visual last.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: DocumentTextIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: CARDS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "effect", title: "Effect", type: "localeText" }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(key) ?? key, media }),
  },
})

import { DocumentTextIcon } from "@sanity/icons/DocumentText"
import { defineField, defineType } from "sanity"
import { CARDS, titleOf } from "./constants"

// One document per card of the deck, each in one copy. The form follows the rules of every game's cards (the skill `game-sanity-create`): the English game key first, the visual last. The names and the effects are still words of the code (`src/lib/words.ts`).
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: DocumentTextIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: CARDS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(key) ?? key, media }),
  },
})

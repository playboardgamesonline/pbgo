import { TargetIcon } from "@sanity/icons/Target"
import { defineField, defineType } from "sanity"
import { MISSIONS, titleOf } from "./constants"

// One document per Mission card (pp. 14–19): the 18 standard ones and the 18 Expert ones, each with a face of its own. The form follows the rules every game's cards follow (the skill `game-sanity-create`):
// the English game key first (the engine's `forehead-2`), the name translated, the effect (what the card does, in the booklet's words, which the board tells above the Mission card while it is looked at: the
// kit's card hint), the visual last. No quantity (every Mission card is the only one of its kind), no Rule field, no description under a field: what a Mission does is the engine's.
export const mission = defineType({
  name: "mission",
  title: "Mission card",
  type: "document",
  icon: TargetIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: [...MISSIONS], layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "effect", title: "Effect", type: "localeText" }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(MISSIONS, key) ?? key, media }),
  },
})

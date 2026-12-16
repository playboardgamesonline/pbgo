import { BoltIcon } from "@sanity/icons/Bolt"
import { defineField, defineType } from "sanity"
import { SPECIALS, titleOf } from "./constants"

// The card of each expansion of Odin (Thor's Hammer, the Grumpy Goat), one document each, apart from the 54 numbered cards: it has no number of 1 to 9 and no colour, but a name, which the board says when the card is played. What it does is the engine's,
// and the rules are the expansions' sheets. The form follows the rules every game's cards follow (the skill `game-sanity-create`): the identity first and the visual last, no description under a field.
export const specialCard = defineType({
  name: "specialCard",
  title: "Expansion card",
  type: "document",
  icon: BoltIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: SPECIALS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(SPECIALS, key) ?? key, media }),
  },
})

import { StarIcon } from "@sanity/icons/Star"
import { defineField, defineType } from "sanity"
import { SPECIAL_CARDS, titleOf } from "./constants"

// One document per face of the special cards (p. 3): the five Pirates, the Tigress, the Skull King, the two Mermaids and the Escape, whose five cards share one face.
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Rule field, no description under a field, the English game key first, the name translated, the effect (what the card
// does, in the booklet's words, which the board tells above the hand while the card is looked at: the kit's card hint), the quantity second to last and the visual last. What a card beats, the Tigress's choice and
// the bonus points are the engine's; the face prints the card's role and, for a character, its name.
export const specialCard = defineType({
  name: "specialCard",
  title: "Special card",
  type: "document",
  icon: StarIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: SPECIAL_CARDS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "effect", title: "Effect", type: "localeText" }),
    defineField({ name: "quantity", title: "Quantity", type: "number", validation: (r) => r.required().integer().min(1) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", quantity: "quantity", media: "image" },
    prepare: ({ key, quantity, media }) => ({ title: titleOf(SPECIAL_CARDS, key) ?? key, subtitle: `× ${quantity ?? "?"}`, media }),
  },
})

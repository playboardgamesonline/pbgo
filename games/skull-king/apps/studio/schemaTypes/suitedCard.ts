import { StackIcon } from "@sanity/icons/Stack"
import { defineField, defineType } from "sanity"
import { NUMBER_CHOICES, SUITS, titleOf } from "./constants"

// One document per suited card: the 56 cards numbered 1 to 14 in the four suits, each with a face of its own. Drop the face on the "Visual" field, or let the seed place the art files (docs/content-pipeline.md).
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the identity first and the visual last. A suited card is named by
// its number and its suit, so it has no name to translate, and no quantity: every card is the only one of its kind. The bonus of a 14 is printed on its face, and counted by the engine.
export const suitedCard = defineType({
  name: "suitedCard",
  title: "Suited card",
  type: "document",
  icon: StackIcon,
  fields: [
    defineField({ name: "number", title: "Number", type: "number", options: { list: NUMBER_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "suit", title: "Suit", type: "string", options: { list: SUITS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [
    {
      name: "suitNumber",
      title: "Suit, then number",
      by: [
        { field: "suit", direction: "asc" },
        { field: "number", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { suit: "suit", number: "number", media: "image" },
    prepare: ({ suit, number, media }) => ({ title: `${titleOf(SUITS, suit) ?? "?"} ${number ?? "?"}`, media }),
  },
})

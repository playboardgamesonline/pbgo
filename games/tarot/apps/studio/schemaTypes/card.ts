import { StackIcon } from "@sanity/icons/Stack"
import { defineField, defineType } from "sanity"
import { cardTitle, RANK_CHOICES, SUITS } from "./constants"

// One document per card of the 78-card deck, each with a face of its own. A card is named by its rank and its suit (a trump by its figure) (the board says them with the words of `texts`), so it has no name to translate and no quantity.
// The form follows the rules of the Studio forms (the skill `game-sanity-create`): no description under a field, the identity first and the visual last.
export const card = defineType({
  name: "card",
  title: "Card",
  type: "document",
  icon: StackIcon,
  fields: [
    defineField({ name: "suit", title: "Suit", type: "string", options: { list: SUITS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "rank", title: "Rank", type: "number", options: { list: RANK_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [
    {
      name: "suitRank",
      title: "Suit, then rank",
      by: [
        { field: "suit", direction: "asc" },
        { field: "rank", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { suit: "suit", rank: "rank", media: "image" },
    prepare: ({ suit, rank, media }) => ({ title: cardTitle(suit, rank), media }),
  },
})

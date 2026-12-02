import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"
import { expansionNote, RATINGS, ratingField } from "./constants"

const pointsOf = ({ from, to }: { from: number; to: number }) => (from === to ? `${from} points` : `${from} to ${to} points`)

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of Hanabi's score ratings, in a tab of their own: one field per rating, lowest first, each with the rating
 * and its sentence. The points in the title are the rulebooks' (2019 booklet, pp. 6–7; Grands Feux rulebook, p. 9): which rating a score gets is the engine's to compute.
 */
export const texts = createTexts(
  RATINGS.map((rating) =>
    defineField({
      name: ratingField(rating.value),
      title: [rating.title, pointsOf(rating), expansionNote(rating.extension)].filter(Boolean).join(" · "),
      type: "object",
      group: "ratings",
      options: { collapsible: false },
      fields: [
        defineField({ name: "label", title: "Rating", type: "localeString" }),
        defineField({ name: "line", title: "Sentence", type: "localeString" }),
      ],
    }),
  ),
  [{ name: "ratings", title: "Score ratings" }],
)

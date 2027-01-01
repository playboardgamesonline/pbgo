import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"
import { TEAM_CARDS } from "./constants"

// The pictures that are not a card, one tab per family: the back of the cards, the card of each team, its plain side and the one in its laurels, its symbol, which stands beside its score, and the motif of the table (a square of one colour that repeats with no seam).
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "backs", title: "Card backs", default: true },
    { name: "teams", title: "Teams" },
    { name: "table", title: "Table" },
  ],
  fields: [
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    ...TEAM_CARDS.flatMap(({ title, field, laurels, mark }) => [
      defineField({ name: field, title: `${title} · plain side`, type: "image", group: "teams" }),
      defineField({ name: laurels, title: `${title} · in its laurels`, type: "image", group: "teams" }),
      defineField({ name: mark, title: `${title} · symbol`, type: "image", group: "teams" }),
    ]),
    defineField({ name: "tableMotif", title: "Table motif", type: "image", group: "table" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

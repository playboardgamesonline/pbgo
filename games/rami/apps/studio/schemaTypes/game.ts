import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are on no card face of the two decks: the back the 108 cards share, the two jokers (black and red), and a mat, optional (the game is played on a bare table).
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "backs", title: "Back and jokers", default: true },
    { name: "board", title: "Board" },
  ],
  fields: [
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "jokerBlack", title: "Black joker", type: "image", group: "backs" }),
    defineField({ name: "jokerRed", title: "Red joker", type: "image", group: "backs" }),
    defineField({
      name: "tableMotif",
      title: "Table motif",
      description: "One transparent square that repeats with no seam (2048 px, one colour), composed only from the faces of the cards: laid over the table at a low opacity",
      type: "image",
      group: "board",
    }),
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

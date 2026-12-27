import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are on no card face: the back the 32 cards share, and a mat, optional (the game is played on a bare table).
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "backs", title: "Card backs", default: true },
    { name: "board", title: "Board" },
  ],
  fields: [
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({
      name: "tableMotif",
      title: "Table motif (2048 px seamless square, one colour, cut from the card faces)",
      type: "image",
      group: "board",
    }),
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

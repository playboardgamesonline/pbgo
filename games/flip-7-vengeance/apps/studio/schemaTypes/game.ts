import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures of the table that are on no card, Flip 7's own fields and tabs: the board draws the card back, the BUST! sticker over the line of
// a player who busts and the +15 badge by the line of a player who makes a Flip 7.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "board", title: "Board", default: true },
    { name: "backs", title: "Card backs" },
    { name: "box", title: "Box" },
  ],
  fields: [
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
    defineField({ name: "bust", title: "Bust sticker", type: "image", group: "board" }),
    defineField({ name: "bonus", title: "Flip 7 bonus badge (+15)", type: "image", group: "board" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "boxFront", title: "Box (front)", type: "image", group: "box" }),
    defineField({ name: "boxBack", title: "Box (back)", type: "image", group: "box" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

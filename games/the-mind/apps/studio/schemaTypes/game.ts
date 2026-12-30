import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a level card: the two pieces a number card is put together from, the lives, the stars and the back.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "numbers", title: "Number cards", default: true },
    { name: "tokens", title: "Lives and stars" },
    { name: "backs", title: "Card backs" },
  ],
  fields: [
    defineField({ name: "ground", title: "Ground of the numbers", type: "image", group: "numbers" }),
    defineField({ name: "digits", title: "Sheet of the digits", type: "image", group: "numbers" }),
    defineField({ name: "life", title: "Life card", type: "image", group: "tokens" }),
    defineField({ name: "star", title: "Star card", type: "image", group: "tokens" }),
    defineField({ name: "shuriken", title: "Star, cut out", type: "image", group: "tokens" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

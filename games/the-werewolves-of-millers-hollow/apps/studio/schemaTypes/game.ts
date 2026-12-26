import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not a character or a building, one tab per family: the back of the cards, and the tokens of the table (the Sheriff, the Raven's poster, the fire, the Vagabond's bindle).
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "backs", title: "Card backs", default: true },
    { name: "tokens", title: "Tokens" },
  ],
  fields: [
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "sheriff", title: "Sheriff", type: "image", group: "tokens" }),
    defineField({ name: "poster", title: "Raven's poster", type: "image", group: "tokens" }),
    defineField({ name: "fire", title: "Fire", type: "image", group: "tokens" }),
    defineField({ name: "bindle", title: "Vagabond's bindle", type: "image", group: "tokens" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

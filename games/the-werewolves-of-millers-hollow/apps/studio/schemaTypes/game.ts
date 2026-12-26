import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not a character or a building, one tab per family: the back of the cards, the tokens of the table (the Sheriff, the Raven's poster, the fire, the Vagabond's bindle) and the motif of the cloth (a square that repeats with no seam, composed of the official buildings of The Village and the Werewolf of the cards).
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "backs", title: "Card backs", default: true },
    { name: "tokens", title: "Tokens" },
    { name: "table", title: "Table" },
  ],
  fields: [
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "sheriff", title: "Sheriff", type: "image", group: "tokens" }),
    defineField({ name: "poster", title: "Raven's poster", type: "image", group: "tokens" }),
    defineField({ name: "fire", title: "Fire", type: "image", group: "tokens" }),
    defineField({ name: "bindle", title: "Vagabond's bindle", type: "image", group: "tokens" }),
    defineField({ name: "tableMotif", title: "Table motif", type: "image", group: "table" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

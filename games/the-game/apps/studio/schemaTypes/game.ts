import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a number card: the two cards a row starts from, the back every card shares, and the pattern of the cloth.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "starts", title: "Start cards", default: true },
    { name: "backs", title: "Card backs" },
    { name: "table", title: "Table" },
  ],
  fields: [
    defineField({ name: "startUp", title: "Going up · 1 to 99", type: "image", group: "starts" }),
    defineField({ name: "startDown", title: "Going down · 100 to 2", type: "image", group: "starts" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "motif", title: "Pattern of the cloth", type: "image", group: "table" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

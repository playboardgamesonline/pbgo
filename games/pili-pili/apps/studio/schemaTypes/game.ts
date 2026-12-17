import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a card of the deck, one tab per family, each one a file of the owner's material: the back the 56 cards share and the back of the Mission cards, then the Pili counter, the
// chili-pepper card of the penalties (p. 4). Pictures only: the rules are the engine's and the words are in `texts`.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "backs", title: "Card backs", default: true },
    { name: "pilis", title: "Pilis" },
  ],
  fields: [
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "missionBack", title: "Mission card back", type: "image", group: "backs" }),
    defineField({ name: "piliCounter", title: "Pili counter", type: "image", group: "pilis" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

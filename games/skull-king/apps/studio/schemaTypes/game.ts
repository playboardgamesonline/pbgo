import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a card of the deck, one tab per family, each one a file of the owner's material (`_ASSETS/catalog/games/skull-king/cards`): the mat the cards are laid on (optional: the box has
// none), the back the 70 cards of the deck share, and the bid reminder cards (pp. 5–6), whose faces print the bids 0 to 4 and 5 to 9 and whose back, the crowned skull on a compass, reads crosswise, as it is laid
// over a face to show a bid. The pictograms, the decorations and the backgrounds of the owner's folder wait for the board, which adds a field for a picture it draws.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "board", title: "Board", default: true },
    { name: "backs", title: "Card backs" },
    { name: "bids", title: "Bid cards" },
  ],
  fields: [
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "bidCardLow", title: "Bid card 0–4", type: "image", group: "bids" }),
    defineField({ name: "bidCardHigh", title: "Bid card 5–9", type: "image", group: "bids" }),
    defineField({ name: "bidCardBack", title: "Bid card back", type: "image", group: "bids" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

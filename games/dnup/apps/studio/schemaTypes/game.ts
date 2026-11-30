import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a card, one tab per family: the mat, the back every card shares, and the pictograms of the four actions of a turn, which the rulebook letters A to D (p. 1) and the owner's
// icons draw (`ICON_ACTION_A.svg` to `ICON_ACTION_D.svg`). Their names are words of the board, which come with the board, in `texts`.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "board", title: "Board", default: true },
    { name: "backs", title: "Card backs" },
    { name: "actions", title: "Actions" },
  ],
  fields: [
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "actionPlay", title: "Action A · play a set", type: "image", group: "actions" }),
    defineField({ name: "actionAdd", title: "Action B · add 1 card to a set", type: "image", group: "actions" }),
    defineField({ name: "actionTake", title: "Action C · take a set", type: "image", group: "actions" }),
    defineField({ name: "actionRotate", title: "Action D · rotate the hand", type: "image", group: "actions" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

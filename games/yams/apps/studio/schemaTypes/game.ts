import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The one picture of the game, optional: a mat under the sheet and the dice (the game is played on a bare table). The dice and the sheet are drawn by the table.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [{ name: "board", title: "Board", default: true }],
  fields: [defineField({ name: "mat", title: "Game mat", type: "image", group: "board" })],
  preview: { prepare: () => ({ title: "Game" }) },
})

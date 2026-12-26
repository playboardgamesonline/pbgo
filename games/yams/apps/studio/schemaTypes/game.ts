import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures of the table, optional: the motif laid over its cloth and a mat under the sheet and the dice. The dice and the sheet are drawn by the table.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [{ name: "board", title: "Board", default: true }],
  fields: [
    defineField({ name: "tableMotif", title: "Table motif (2048 px seamless square, one colour)", type: "image", group: "board" }),
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

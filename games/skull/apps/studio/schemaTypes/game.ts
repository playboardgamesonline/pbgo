import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

/** The pictures of the table that belong to no player's set */
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [{ name: "table", title: "Table", default: true }],
  fields: [defineField({ name: "motif", title: "Pattern of the cloth", type: "image", group: "table" }), defineField({ name: "disc", title: "Small disc of the round", type: "image", group: "table" })],
  preview: { prepare: () => ({ title: "Game" }) },
})

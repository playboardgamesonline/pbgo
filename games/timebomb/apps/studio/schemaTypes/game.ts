import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a piece, one tab per family: the optional mat, the two card backs (the 8 role cards share one, the 40 wire cards another: rulebook, p. 3) and the wire cutters token. The token is the one
// tool the table uses: the box's wire cutters card does the same work and is left out (rules spec, "The wire cutters, token or card"), and the round-counter tokens are an option the rules spec leaves out.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "board", title: "Board", default: true },
    { name: "backs", title: "Card backs" },
    { name: "tokens", title: "Tokens" },
  ],
  fields: [
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
    defineField({ name: "roleCardBack", title: "Role card back", type: "image", group: "backs" }),
    defineField({ name: "wireCardBack", title: "Wire card back", type: "image", group: "backs" }),
    defineField({ name: "wireCutters", title: "Wire cutters token", type: "image", group: "tokens" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

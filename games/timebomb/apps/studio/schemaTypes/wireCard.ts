import { PlugIcon } from "@sanity/icons/Plug"
import { defineField, defineType } from "sanity"
import { WIRES, titleOf } from "./constants"

// One document per kind of wire card: the safe wire, the defusing wire and the bomb, three faces for the 40 wire cards of the box. Every copy of a kind shares its picture, so a wire card holds one picture. Drop it on the
// "Visual" field, or let the seed place the art files (docs/content-pipeline.md).
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field (what a wire does when it is cut is the engine's, and the rules are the publisher's PDF), no description under a
// field, an English game key, a translated name since a wire card is named by words, the quantity second to last and the visual last.
export const wireCard = defineType({
  name: "wireCard",
  title: "Wire card",
  type: "document",
  icon: PlugIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: WIRES, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "quantity", title: "Quantity", type: "number", validation: (r) => r.required().integer().min(1) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  preview: {
    select: { key: "key", quantity: "quantity", media: "image" },
    prepare: ({ key, quantity, media }) => ({ title: titleOf(WIRES, key) ?? key, subtitle: `× ${quantity ?? "?"}`, media }),
  },
})

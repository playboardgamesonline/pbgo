import { SparklesIcon } from "@sanity/icons/Sparkles"
import { defineField, defineType } from "sanity"
import { ADVANCED_CARDS, titleOf } from "./constants"

// The advanced cards of the optional rules (pp. 16–17): the Loot, whose two cards share one face, the Kraken and the White Whale. They are taken out of the deck at setup (p. 5) and the rules spec leaves them
// out, so the engine does not read them for now: they are kept here, with the owner's art, for the day the advanced rules come.
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the English game key first, the name translated, the quantity
// second to last and the visual last.
export const advancedCard = defineType({
  name: "advancedCard",
  title: "Advanced card",
  type: "document",
  icon: SparklesIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: ADVANCED_CARDS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "quantity", title: "Quantity", type: "number", validation: (r) => r.required().integer().min(1) }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", quantity: "quantity", media: "image" },
    prepare: ({ key, quantity, media }) => ({ title: titleOf(ADVANCED_CARDS, key) ?? key, subtitle: `× ${quantity ?? "?"} · optional rules`, media }),
  },
})

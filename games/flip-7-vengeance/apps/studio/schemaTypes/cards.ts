import { BoltIcon } from "@sanity/icons/Bolt"
import { NumberIcon } from "@sanity/icons/Number"
import { RemoveIcon } from "@sanity/icons/Remove"
import { SparklesIcon } from "@sanity/icons/Sparkles"
import { defineField, defineType } from "sanity"
import { CATEGORIES, type CategoryKey, NAMED_CATEGORIES, titleOf } from "./constants"

const ICONS = { number: NumberIcon, special: SparklesIcon, action: BoltIcon, modifier: RemoveIcon }

// One document per card of a category (a 7, the Lucky 13, a Steal, a −4…): 27 cards for the 108 of the box. Every copy of a card shares its
// picture. The words printed on the cards are not the same in every edition, so a card holds two: "Visual" is the French one, "Visual (English)"
// the one shown in every other language. Drop them on the fields, or let the seed place the art files (docs/content-pipeline.md).
// Flip 7's form, card for card (the skill `game-sanity-create`): no Rule field, no description under a field, an English game key,
// the quantity second to last and the visuals last. A card named by its figure (a 7, a −4, the ÷2) has no name to translate: the figure is the
// key. The special number cards and the action cards, named by words, carry a name in the four languages and an effect: what the card does,
// told above the hand while the card is looked at (the kit's card hint).
const cardCategory = (category: CategoryKey) => {
  const { type, title, choices } = CATEGORIES[category]
  return defineType({
    name: type,
    title,
    type: "document",
    icon: ICONS[category],
    fields: [
      defineField({ name: "key", title: "Game key", type: "string", options: { list: choices, layout: "dropdown" }, validation: (r) => r.required() }),
      defineField({ name: "order", title: "Order", type: "number", readOnly: true, validation: (r) => r.required().integer().min(0) }),
      ...(NAMED_CATEGORIES.includes(category)
        ? [defineField({ name: "name", title: "Name", type: "localeString" }), defineField({ name: "effect", title: "Effect", type: "localeText" })]
        : []),
      defineField({ name: "quantity", title: "Quantity", type: "number", validation: (r) => r.required().integer().min(1) }),
      defineField({ name: "image", title: "Visual", type: "image" }),
      defineField({ name: "imageEn", title: "Visual (English)", type: "image" }),
    ],
    orderings: [{ name: "categoryOrder", title: "Order in the category", by: [{ field: "order", direction: "asc" }] }],
    preview: {
      select: { key: "key", quantity: "quantity", media: "image" },
      prepare: ({ key, quantity, media }) => ({
        title: titleOf(choices, key) ?? key,
        subtitle: `× ${quantity ?? "?"}`,
        media,
      }),
    },
  })
}

export const numberCard = cardCategory("number")
export const specialCard = cardCategory("special")
export const actionCard = cardCategory("action")
export const modifierCard = cardCategory("modifier")

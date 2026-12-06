import { TaskIcon } from "@sanity/icons/Task"
import { defineField, defineType } from "sanity"
import { COLORS, titleOf, VALUE_CHOICES } from "./constants"

// One document per task card, the small cards: a small version of a color card, valued 1 to 9 in the four colors, 36 cards, none of them a rocket (p. 2). A task card names the playing card its owner has to win:
// which card that is, is read from its value and its color, the engine's. The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field, no description under a
// field, the identity first and the visual last. A task card is named by its value and its color, so it has no name to translate, and no quantity: every card is the only one of its kind.
export const taskCard = defineType({
  name: "taskCard",
  title: "Task card",
  type: "document",
  icon: TaskIcon,
  fields: [
    defineField({ name: "value", title: "Value", type: "number", options: { list: VALUE_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "color", title: "Color", type: "string", options: { list: COLORS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [
    {
      name: "colorValue",
      title: "Color, then value",
      by: [
        { field: "color", direction: "asc" },
        { field: "value", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { color: "color", value: "value", media: "image" },
    prepare: ({ color, value, media }) => ({ title: `Task: ${titleOf(COLORS, color) ?? "?"} ${value ?? "?"}`, media }),
  },
})

import { RocketIcon } from "@sanity/icons/Rocket"
import { defineField, defineType } from "sanity"
import { ROCKET_VALUE_CHOICES } from "./constants"

// One document per rocket card: the four cards valued 1 to 4 (p. 2), the fifth suit, which the box names apart from the color cards and which has no color. The form follows the rules every game's cards follow
// (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the identity first and the visual last. A rocket card is named by its value, so it has no name to translate, and no
// quantity; its colour is the one the board paints it with while its picture is missing, as a color has its own. That the rockets are trumps and that the rocket 4 makes the commander are rules of the engine.
export const rocketCard = defineType({
  name: "rocketCard",
  title: "Rocket card",
  type: "document",
  icon: RocketIcon,
  fields: [
    defineField({ name: "value", title: "Value", type: "number", options: { list: ROCKET_VALUE_CHOICES }, validation: (r) => r.required() }),
    defineField({ name: "color", title: "Hex code", type: "string", validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/, { name: "hex" }).error("The colour of the rocket card, as #RRGGBB") }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "value", title: "Value", by: [{ field: "value", direction: "asc" }] }],
  preview: {
    select: { value: "value", color: "color", media: "image" },
    prepare: ({ value, color, media }) => ({ title: `Rocket ${value ?? "?"}`, subtitle: color, media }),
  },
})

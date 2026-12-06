import { TokenIcon } from "@sanity/icons/Token"
import { defineField, defineType } from "sanity"
import { TASK_TOKENS, titleOf } from "./constants"

// One document per task token (p. 2, p. 14): the five number tokens, the Ω token and the four arrow tokens. A token goes with a task card and puts an order on it: which order is a rule, the engine's. The form
// follows the rules of the Studio forms (the skill `game-sanity-create`): no Effect or Rule field, no description under a field, the English game key first and the visual last. A token is named by the figure or
// the sign it prints, so it has no name to translate, and no quantity: every token is the only one of its kind.
export const taskToken = defineType({
  name: "taskToken",
  title: "Task token",
  type: "document",
  icon: TokenIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: TASK_TOKENS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  orderings: [{ name: "key", title: "Game key", by: [{ field: "key", direction: "asc" }] }],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(TASK_TOKENS, key) ?? key, media }),
  },
})

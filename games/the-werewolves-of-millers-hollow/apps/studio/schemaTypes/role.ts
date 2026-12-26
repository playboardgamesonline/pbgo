import { UserIcon } from "@sanity/icons/User"
import { defineField, defineType } from "sanity"
import { ROLES, titleOf } from "./constants"

// One document per character: every copy of a character shares its picture. The form follows the rules of every game's cards (the skill `game-sanity-create`): the English game key first, the name, the effect (what the
// card does, in the rulebook's words, shown by the board's card hint and never read by a rule), the visual last. No quantity: the engine builds the deck from the number of players and the host's options.
export const role = defineType({
  name: "role",
  title: "Character",
  type: "document",
  icon: UserIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: ROLES, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
    defineField({ name: "effect", title: "Effect", type: "localeText" }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  preview: {
    select: { key: "key", media: "image" },
    prepare: ({ key, media }) => ({ title: titleOf(ROLES, key) ?? key, media }),
  },
})

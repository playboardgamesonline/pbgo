import { ControlsIcon } from "@sanity/icons/Controls"
import { defineField, defineType } from "sanity"
import { checkHelperKey } from "./rules"

/**
 * A mode of a game, an item of its `modes`: a rule a table is played with or without (Trio's Spicy mode), which the lobby offers as a small row with a switch under "Game modes". The key is the
 * game engine's option, so it does not change once the game reads it, and the name is what the lobby says.
 */
export const gameMode = defineType({
  name: "gameMode",
  title: "Mode",
  type: "object",
  icon: ControlsIcon,
  fields: [
    defineField({ name: "title", title: "Name, as the lobby says it (for instance: Spicy mode)", type: "string", validation: (rule) => rule.required().max(80) }),
    defineField({
      name: "key",
      title: "Key (the game engine's option: lowercase letters, digits and dashes; it does not change once the game reads it)",
      type: "string",
      validation: (rule) => rule.required().custom(checkHelperKey),
    }),
  ],
  preview: { select: { title: "title", subtitle: "key" } },
})

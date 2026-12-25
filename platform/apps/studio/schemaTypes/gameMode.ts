import { ControlsIcon } from "@sanity/icons/Controls"
import { defineField, defineType } from "sanity"
import { checkHelperKey } from "./rules"
import { translatedField } from "./translations"

/**
 * A mode of a game, an item of its `modes`: the modes of a game are one choice among them (Trio: Simple or Spicy), which the lobby offers under "Game modes" as cards with a radio, like the cards of the expansions. The first is the game as it
 * comes and is picked by default; its key is no option of the engine. The key of another is the game engine's option, so it does not change once the game reads it. The card says the name, in the language of the page (`names`, English being `title`), what the
 * mode changes, about the rules alone (`description`), its picture (the cards it is played with, from the rulebook) and a small mark after the name (`icon`, Trio's chilis), drawn white like the name from the shape of the picture.
 */
export const gameMode = defineType({
  name: "gameMode",
  title: "Mode",
  type: "object",
  icon: ControlsIcon,
  fields: [
    defineField({ name: "title", title: "Name, as the lobby says it in English (for instance: Spicy mode)", type: "string", validation: (rule) => rule.required().max(80) }),
    translatedField({ name: "names", title: "Name in other languages (English: the name above)", kind: "localizedName" }),
    defineField({
      name: "key",
      title: "Key (the game engine's option: lowercase letters, digits and dashes; it does not change once the game reads it; the first mode is the game as it comes)",
      type: "string",
      validation: (rule) => rule.required().custom(checkHelperKey),
    }),
    translatedField({ name: "description", title: "What it changes (the rules alone, a sentence or two)", kind: "description" }),
    defineField({ name: "picture", title: "Picture (the cards it is played with, from the rulebook)", type: "image" }),
    defineField({ name: "icon", title: "Mark after the name (a black shape on a transparent background, drawn white like the name)", type: "image" }),
  ],
  preview: { select: { title: "title", subtitle: "key", media: "picture" } },
})

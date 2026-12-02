import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

/** A 3D model is a glTF file, which the seed's art step does not place: it is dropped on its field in the Studio. */
const model = (name: string, title: string, group: string) => defineField({ name, title, type: "file", group, options: { accept: ".glb,model/gltf-binary" } })

// The pictures that are not on a piece, one tab per family, each one a file of the owner's material (`_ASSETS/catalog/games/hanabi`). No value glyph and no rating badge: the material has none,
// the values are printed on the faces and the words of the ratings are in `texts`. The mistakes are the three Error tiles in their four states (0 to 3 mistakes), in place of the red tokens of the 2019 booklet.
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
    defineField({ name: "matFireworks", title: "Game mat with fireworks", type: "image", group: "board" }),
    defineField({ name: "torii", title: "Torii", type: "image", group: "board" }),
    model("cardHolderModel", "Card holder 3D model", "board"),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "clueToken", title: "Clue token", type: "image", group: "tokens" }),
    model("clueTokenModel", "Clue token 3D model", "tokens"),
    defineField({ name: "mistakes", title: "Mistakes", type: "image", group: "tokens" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

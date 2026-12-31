import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"
import { aidField, MARKER_KEYS, markerField } from "./constants"

// The pictures that are not on a card. The spaces of the score track (`track-spaces.ts`) and the outlines of the markers (`markers.json`) are measured on the pictures: another picture of them is measured again.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "board", title: "Board", default: true },
    { name: "backs", title: "Card backs" },
    { name: "markers", title: "Score markers" },
    { name: "aids", title: "Reference cards" },
  ],
  fields: [
    defineField({ name: "scoreTrack", title: "Score track", type: "image", group: "board" }),
    defineField({ name: "motif", title: "Table motif", type: "image", group: "board" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    ...MARKER_KEYS.map((key) => defineField({ name: markerField(key), title: `${key.charAt(0).toUpperCase()}${key.slice(1)}`, type: "image", group: "markers" })),
    ...MARKER_KEYS.map((key) => defineField({ name: aidField(key), title: `${key.charAt(0).toUpperCase()}${key.slice(1)}, 4 and 5 players`, type: "image", group: "aids" })),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})

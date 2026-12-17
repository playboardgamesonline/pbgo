import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Odin",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "xkfqz8gl",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "color", title: "Colors" },
    { type: "card", title: "Cards" },
    { type: "specialCard", title: "Expansion cards" },
  ],
})

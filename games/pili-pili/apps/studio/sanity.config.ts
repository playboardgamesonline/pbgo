import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Pili Pili",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "psdhn66g",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "card", title: "Cards" },
    { type: "mission", title: "Mission cards" },
  ],
})

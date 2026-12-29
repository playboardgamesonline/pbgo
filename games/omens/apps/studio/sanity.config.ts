import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Présages",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "093zdodk",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [{ type: "card", title: "Cards" }],
})

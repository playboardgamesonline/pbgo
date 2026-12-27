import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Rami",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "eym06cb6",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [{ type: "card", title: "Cards" }],
})

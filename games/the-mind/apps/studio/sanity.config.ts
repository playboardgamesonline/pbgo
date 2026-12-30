import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "The Mind",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "042cie4c",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [{ type: "level", title: "Levels" }],
})

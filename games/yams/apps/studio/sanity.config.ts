import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Yam's",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "g3sxfvvg",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
})

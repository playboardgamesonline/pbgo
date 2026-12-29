import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Skull",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "ducsuh8t",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [{ type: "discSet", title: "Sets of discs" }],
})

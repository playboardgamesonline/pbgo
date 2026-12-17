import { createStudioConfig } from "@pbgo/studio-kit"
import { game } from "./schemaTypes/game"

export default createStudioConfig({
  title: "Pili Pili",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "psdhn66g",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes: [game],
})

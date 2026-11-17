import { createStudioConfig } from "@pbgo/studio-kit"
import { game } from "./schemaTypes/game"

export default createStudioConfig({
  title: "The Crew: The Quest for Planet Nine",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "x7wvowjt",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes: [game],
})

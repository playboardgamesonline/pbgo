import { createStudioConfig } from "@pbgo/studio-kit"
import { game } from "./schemaTypes/game"

export default createStudioConfig({
  title: "Flip 7: With a Vengeance",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "ztuwgkfd",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes: [game],
})

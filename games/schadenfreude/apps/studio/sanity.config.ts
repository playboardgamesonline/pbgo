import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Schadenfreude",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "__SANITY_PROJECT_ID__",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [{ type: "card", title: "Cards" }],
})

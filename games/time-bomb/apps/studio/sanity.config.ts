import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "TimeBomb",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "4rks8k3m",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "team", title: "Teams" },
    { type: "roleCard", title: "Role cards" },
    { type: "wireCard", title: "Wire cards" },
  ],
})

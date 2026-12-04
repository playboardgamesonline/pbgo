import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Skull King",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "k6kmi323",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "suit", title: "Suits" },
    { type: "suitedCard", title: "Suited cards" },
    { type: "specialCard", title: "Special cards" },
    { type: "advancedCard", title: "Advanced cards (optional rules)" },
  ],
})

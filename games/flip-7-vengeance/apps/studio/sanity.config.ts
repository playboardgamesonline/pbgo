import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "Flip 7: With a Vengeance",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "ztuwgkfd",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "numberCard", title: "Number cards" },
    { type: "specialCard", title: "Special number cards" },
    { type: "actionCard", title: "Action cards" },
    { type: "modifierCard", title: "Modifier cards" },
  ],
})

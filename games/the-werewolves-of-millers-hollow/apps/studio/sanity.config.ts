import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "The Werewolves of Miller's Hollow",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "zy93gjen",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "role", title: "Characters" },
    { type: "building", title: "Buildings" },
  ],
})

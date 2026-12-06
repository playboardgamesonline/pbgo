import { createStudioConfig } from "@pbgo/studio-kit"
import { gameTypes } from "./schemaTypes"

export default createStudioConfig({
  title: "The Crew: The Quest for Planet Nine",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "x7wvowjt",
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  gameTypes,
  collections: [
    { type: "color", title: "Colors" },
    { type: "colorCard", title: "Color cards" },
    { type: "rocketCard", title: "Rocket cards" },
    { type: "taskCard", title: "Task cards" },
    { type: "taskToken", title: "Task tokens" },
  ],
})

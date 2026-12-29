import { defineCliConfig } from "sanity/cli"

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "093zdodk",
    dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  },
  studioHost: "omens",
  deployment: {
    appId: "hwfrqtq81ft2zekld8fx1jkf",
    autoUpdates: true,
  },
  typegen: {
    enabled: true,
    path: "../../src/**/*.{ts,tsx}",
    schema: "schema.json",
    generates: "../../src/sanity/types.ts",
    overloadClientMethods: true,
  },
})

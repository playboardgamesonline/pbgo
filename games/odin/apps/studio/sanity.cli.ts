import { defineCliConfig } from "sanity/cli"

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "xkfqz8gl",
    dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  },
  studioHost: "odin-online",
  deployment: {
    appId: "opsha00bo8m9o4uugtu0plpg",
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

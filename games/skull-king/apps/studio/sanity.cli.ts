import { defineCliConfig } from "sanity/cli"

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "k6kmi323",
    dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  },
  studioHost: "skull-king",
  deployment: {
    appId: "npwfxtedf1ou1n5i4p4csbp3",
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

import { defineCliConfig } from "sanity/cli"

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "pwo03jld",
    dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  },
  studioHost: "trio-online",
  deployment: {
    appId: "hllk1up77x95hc7aaaudx93o",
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

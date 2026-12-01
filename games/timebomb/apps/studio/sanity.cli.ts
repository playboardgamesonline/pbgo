import { defineCliConfig } from "sanity/cli"

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "4rks8k3m",
    dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
  },
  studioHost: "time-bomb",
  deployment: {
    appId: "zlhoks7ylw06r02b7v66n7r5",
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

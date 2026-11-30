import { defineConfig } from "vitest/config"

// The binding's own tests (`src`) and the content's (`content`: the seed). The engine, in packages/engine, has its own `test` script. The tests of the board's layout look at every table of two to six players
// in four window shapes, and the seed's tests load the Studio's configuration and normalise images: a few seconds on a busy machine, more than the default five on a shared CI runner that runs every package at once
export default defineConfig({ test: { include: ["src/**/*.test.ts", "content/**/*.test.ts"], environment: "node", testTimeout: 60_000 } })

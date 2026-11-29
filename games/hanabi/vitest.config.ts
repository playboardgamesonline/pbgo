import { defineConfig } from "vitest/config"

// The binding's own tests (`src`: the contract suite, the takeover of absent players, the error codes, the board's layout) and the content's (`content`: the seed). The engine, in packages/engine, has its own `test` script.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "content/**/*.test.ts"],
    environment: "node",
    // The contract suite plays whole games and the seed's tests load the Studio's configuration: a few seconds on a laptop, more than the default five on a shared CI runner that runs every package at once
    testTimeout: 60_000,
  },
})

import { defineConfig } from "vitest/config"

// The binding's own tests (`src`) and the content's (`content`: the seed, against the Studio's schemas). The engine, in packages/engine, has its own `test` script. The tests of the board's layout look at every table of two to six players in four window shapes, which takes a few seconds on a busy machine: a long timeout
export default defineConfig({ test: { include: ["src/**/*.test.ts", "content/**/*.test.ts"], environment: "node", testTimeout: 30_000 } })

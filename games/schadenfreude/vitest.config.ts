import { defineConfig } from "vitest/config"

// The binding's own tests (`src`) and the seed's (`content`): the engine, in packages/engine, has its own `test` script. The tests of the board's layout look at every table of two to six players in four window shapes, which takes a few seconds on a busy machine: a long timeout
export default defineConfig({ test: { include: ["src/**/*.test.ts", "content/**/*.test.ts"], testTimeout: 60_000 } })

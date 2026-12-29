import { defineConfig } from "vitest/config"

// The binding's own tests and the content's (the seed, its documents against the Studio, its parity with the engine): the engine, in packages/engine, has its own `test` script. The tests of the board's layout
// look at every table of three to six players in four window shapes, which takes a few seconds on a busy machine: a long timeout
export default defineConfig({ test: { include: ["src/**/*.test.ts", "content/**/*.test.ts"], testTimeout: 30_000 } })

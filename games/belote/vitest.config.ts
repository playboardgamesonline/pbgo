import { defineConfig } from "vitest/config"

// The binding's own tests (`src`) and the content's (`content`: the seed). The engine, in packages/engine, has its own `test` script. The tests of the board's layout look at every table of three to six players,
// and the seed's tests load the Studio's configuration: a long timeout
export default defineConfig({ test: { include: ["src/**/*.test.ts", "content/**/*.test.ts"], environment: "node", testTimeout: 60_000 } })

import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

// The app has few pure modules worth a unit test; the playground's model (`_specimens/scene/play/`: scenes, undo, shortcuts, the address) is one. `@/` is the app's `src/`, as in `tsconfig.json`, for the tests that render a page's view.
export default defineConfig({
  resolve: { alias: { "@/": fileURLToPath(new URL("./src/", import.meta.url)) } },
  test: { include: ["src/**/*.test.{ts,tsx}"], environment: "node" },
})

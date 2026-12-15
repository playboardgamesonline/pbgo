import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

/**
 * The consent banner floats over everything and moves nothing (the owner's rule, said on 2026-12-05 and again on 2026-12-15): no page,
 * window, game screen or HUD is shortened, padded or lifted for it. So its height (`--consent-h`) has one reader, the toaster, so that a
 * toast is not hidden under the card, and `reserveSpace` has one caller, the banner itself. This scans the code of the whole repo and
 * fails on any other.
 */

const REPO = fileURLToPath(new URL("../../../", import.meta.url))
const ROOTS = ["apps/web/src", "packages", "games", "template", "platform"]
const SKIP = new Set(["node_modules", ".next", "dist", ".turbo", "assets", ".sanity"])
const CODE = /\.(tsx?|mts|cts|jsx?|mjs|css)$/

/** Where a use is allowed, and why. */
const ALLOWED: Record<string, string> = {
  "packages/analytics/src/reserve.ts": "publishes the height",
  "packages/analytics/src/reserve.test.ts": "its test",
  "packages/analytics/src/banner.tsx": "the banner publishes its own height",
  "packages/analytics/src/index.ts": "the export",
  "packages/analytics/src/consent-room.test.ts": "this test",
  "packages/ui/src/platform/sonner.tsx": "the toaster, the one reader",
  "apps/web/src/app/(hub)/docs/_specimens/overlays.tsx": "the code sample of the banner's doc page",
}

/** A read of the height, or a call that publishes it. */
const USE = /var\(\s*--consent-h|RESERVED_HEIGHT_VAR|reserveSpace\s*\(/

function files(dir: string): string[] {
  let names: string[]
  try {
    names = readdirSync(dir)
  } catch {
    return []
  }
  return names.flatMap((name) => {
    if (SKIP.has(name)) return []
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return CODE.test(name) ? [path] : []
  })
}

describe("the room of the consent banner", () => {
  it("is read by the toaster alone: nothing else moves or shrinks for the banner", () => {
    const offenders = ROOTS.flatMap((root) => files(join(REPO, root)))
      .map((path) => relative(REPO, path))
      .filter((path) => !(path in ALLOWED))
      .flatMap((path) =>
        readFileSync(join(REPO, path), "utf8")
          .split("\n")
          .flatMap((line, index) => (USE.test(line) ? [`${path}:${index + 1}: ${line.trim()}`] : [])),
      )
    expect(offenders, "The consent banner floats over the page and takes no room: see docs/design/03-components/03-overlays/06-cookie-banner.md").toEqual([])
  })
})

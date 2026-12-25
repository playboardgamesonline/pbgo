import { readdirSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

/**
 * Guard of the design system: the platform components (`platform/*.tsx`) read tokens and never name a colour, a weight,
 * a shadow or a duration of their own. A hard-coded value here would reach the hub, the admin and every account page,
 * and would not follow the next change of `styles/platform.css`. Add the token first, then use it.
 */

const DIRECTORY = new URL("./platform/", import.meta.url)
const FILES = readdirSync(DIRECTORY).filter((file) => file.endsWith(".tsx"))

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"

const FORBIDDEN: ReadonlyArray<{ rule: string; pattern: RegExp }> = [
  { rule: "dark only: no `dark:` or `not-dark:` variant", pattern: /\bdark:/ },
  {
    rule: "one weight, set on `.platform`: no `font-<weight>` class",
    pattern: /\bfont-(?:thin|extralight|light|normal|medium|bold|extrabold|black)\b/,
  },
  { rule: "the `admin` and `admin-portal` classes are gone: use `platform`", pattern: /\badmin\b/ },
  { rule: "shadows are `shadow-surface`, `shadow-float` and `shadow-overlay`", pattern: /\bshadow-(?:xs|sm|md|lg|xl|2xl)\b/ },
  { rule: "durations are `duration-fast`, `duration-base` and `duration-slow`", pattern: /\bduration-\d+\b/ },
  { rule: "radii come from `--radius` (`rounded-md`, `rounded-4xl`…), or `rounded-[inherit]`", pattern: /rounded-\[(?!inherit\])/ },
  { rule: "no arbitrary ring, text size, tracking or leading", pattern: /\b(?:ring|text|tracking|leading)-\[/ },
  { rule: "no colour literal: use a token (`bg-card`, `text-muted-foreground`…)", pattern: /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/ },
  { rule: "no pure black or white: use `background` / `foreground`", pattern: /\b(?:bg|text|border|ring|fill|stroke)-(?:black|white)\b/ },
  {
    rule: "scrollbars are the platform's, set once on `.platform`: no `scrollbar-color` and no `::-webkit-scrollbar-*` part of a component's own",
    pattern: /scrollbar-(?:color|track|thumb|button|corner)\b/,
  },
  {
    rule: "no Tailwind palette colour: use a token",
    pattern: new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide|outline|decoration|accent|caret)-(?:${PALETTE})-\\d{2,3}\\b`),
  },
  { rule: "a platform component does not know about games", pattern: /from\s+["'](?:\.\.\/game\/|@pbgo\/ui\/game\/)/ },
]

describe("platform components", () => {
  it("are found", () => {
    expect(FILES.length).toBeGreaterThan(20)
  })

  for (const { rule, pattern } of FORBIDDEN) {
    it(rule, () => {
      const hits = FILES.flatMap((file) =>
        readFileSync(new URL(file, DIRECTORY), "utf8")
          .split("\n")
          .flatMap((line, index) => (pattern.test(line) ? [`${file}:${index + 1}  ${line.trim()}`] : [])),
      )
      expect(hits, hits.join("\n")).toEqual([])
    })
  }
})

/**
 * A modal overlay (a menu, a select, a dialog, a sheet) locks the scroll of the page, and `react-remove-scroll` hides the scrollbar and adds a margin of its
 * width to the body, so whatever is fixed (the navbar) jumped by that width. The page keeps the place of its scrollbar instead (an empty, inactive track while
 * the lock is on, as on ui.shadcn.com) and the lock's margin is taken off: two rules of `platform.css`.
 */
/**
 * Rounded, never round: the largest step is the surfaces' (`rounded-4xl`) and nothing is a capsule but the navbar (`navbar.tsx`: its islands, their tabs and buttons and the fill of the current tab, the owner's call of 2026-12-19, with the closed social dock, which
 * takes the arc of its `rounded-4xl` with a round corner shape). `rounded-full` stays where a shape is a circle by nature, the picture of a
 * person with its dot, the place of a seat nobody has taken (a circle like the picture it waits for, which its focus ring follows), the track and thumb of a switch, a slider and a progress bar, the mark of a radio (a choice among a few is drawn as a circle everywhere, and a square would read as a checkbox), the round background that comes
 * under the pointer behind the "+5" of the achievements, the cross that takes a game out of a search, a black circle at the corner of its picture, and the dot that says its settings are not the usual ones (`picked-game.tsx`): the places where a circle is asked for that is no picture. The place of a
 * person in the play zone's row of players is a button round a picture (`player-slots.tsx`), a circle for its focus ring to follow, as a free seat's is, the discs of the dot of presence that stands on a picture (`friends-panel.tsx`: the dot, and the hole of the away ring), and the dot of a page of a pager and the button round it (`pager.tsx`). The cross of a phone's sheet and the grip over it are round as the buttons of a phone's bar are (`bottom-sheet.tsx`, the owner's call of 2026-12-22), as is the cross of a window (`dialog.tsx`, 2026-12-25), the small button at the corner of a round picture that draws another one (`avatar-shuffle.tsx`), and so is the button that goes back from a phone's view (`side-view.tsx`). The field of the search is a capsule as the islands of the bar are, and so are the round button of its filters and its count (`search-field.tsx`, `filters.tsx`). The friends of a game's screen are a button of the closed dock, which the owner asked to be a pill (2026-12-24), so their fill is a capsule in it, with the round green dot before their number (`friends-bar.tsx`).
 */
describe("radius", () => {
  const CIRCLES = new Set(["achievements-card.tsx", "avatar-shuffle.tsx", "avatar.tsx", "bottom-sheet.tsx", "dialog.tsx", "favorite-mark.tsx", "filters.tsx", "friends-bar.tsx", "friends-panel.tsx", "navbar.tsx", "open-seat.tsx", "pager.tsx", "picked-game.tsx", "player-slots.tsx", "progress.tsx", "radio-group.tsx", "search-field.tsx", "side-view.tsx", "slider.tsx", "switch.tsx"])
  const hitsOf = (files: readonly string[], pattern: RegExp) =>
    files.flatMap((file) =>
      readFileSync(new URL(file, DIRECTORY), "utf8")
        .split("\n")
        .flatMap((line, index) => (pattern.test(line) ? [`${file}:${index + 1}  ${line.trim()}`] : [])),
    )

  it("nothing is a capsule but what is a circle by nature", () => {
    const hits = hitsOf(FILES.filter((file) => !CIRCLES.has(file)), /\brounded-full\b/)
    expect(hits, hits.join("\n")).toEqual([])
  })

  it("a box in a padded container has its corner computed from the container's: a pair that the container says, and the corner it gives", () => {
    const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")
    expect(css).toMatch(/@utility nest-\* \{[^}]*--nest-radius:[^}]*--nest-padding:[^}]*border-radius:[^}]*padding:/)
    expect(css).toMatch(/@utility rounded-nested \{[^}]*max\(calc\(var\(--nest-radius\) - var\(--nest-padding\)\), 0px\)/)
  })

  it("a tile is one shape at any size, and a `CoverTile` never has a step of the scale by hand", () => {
    const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")
    expect(css).toMatch(/@utility rounded-tile \{[^}]*border-radius:\s*[\d.]+%/)
    const hits = hitsOf(FILES, /<CoverTile\b[^>]*\brounded-/)
    expect(hits, hits.join("\n")).toEqual([])
  })

  it("every corner is smoothed a little, and a circle keeps its arc", () => {
    const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")
    expect(css).toMatch(/--corner-smoothing:\s*[\d.]+/)
    expect(css).toMatch(/\.platform \*\s*\{[^}]*corner-shape:\s*superellipse\(var\(--corner-smoothing\)\)/)
    expect(css).toMatch(/\[class~="rounded-full"\][^{]*\{[^}]*corner-shape:\s*round/)
  })
})

/** The presence of a friend is the one thing the platform paints in a hue besides the signal colours (`destructive`, `success`): four tokens, each with its utilities. */
describe("presence colours", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  for (const name of ["online", "playing", "inactive", "dnd"]) {
    it(`presence-${name} is a token with its utilities`, () => {
      expect(css).toMatch(new RegExp(`--presence-${name}:\\s*oklch\\(`))
      expect(css).toContain(`--color-presence-${name}: var(--presence-${name})`)
    })
  }
})

/** `destructive` and `success` are the two signal colours, a loss or an error and a win: a token and its utilities each (`bg-success/20 text-success` is a win, `bg-destructive/20 text-destructive` a loss). */
describe("signal colours", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  for (const name of ["destructive", "success"]) {
    it(`${name} is a token with its utilities`, () => {
      expect(css).toMatch(new RegExp(`--${name}:\\s*oklch\\(`))
      expect(css).toContain(`--color-${name}: var(--${name})`)
    })
  }
})

/** The colours of what is played with (`--piece-*`), each with its utility, so that a piece is drawn from a token and a platform component never names one. */
describe("piece colours", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  for (const name of ["red", "gold", "navy", "ivory", "ink"]) {
    it(`piece-${name} is a token with its utility`, () => {
      expect(css).toMatch(new RegExp(`--piece-${name}:\\s*oklch\\(`))
      expect(css).toContain(`--color-piece-${name}: var(--piece-${name})`)
    })
  }

  it("the pieces of the title are utilities of the stylesheet", () => {
    for (const utility of ["title-piece", "title-cards"]) expect(css).toContain(`@utility ${utility} {`)
  })
})

/**
 * A sign-in provider's button is its brand's colour where the brand has one to give: two tokens with their utilities, in the brand's own hex. The marks are in
 * `brands.tsx`, the one file with colour literals; Google's tile is `foreground`.
 */
describe("brand colours", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  for (const name of ["twitch", "discord", "steam"]) {
    it(`brand-${name} is a token with its utilities`, () => {
      expect(css).toMatch(new RegExp(`--brand-${name}:\\s*#[0-9a-f]{6};`, "i"))
      expect(css).toContain(`--color-brand-${name}: var(--brand-${name})`)
    })
  }

  it("every brand has a mark and a tile", () => {
    const marks = readFileSync(new URL("./brands.tsx", import.meta.url), "utf8")
    const button = readFileSync(new URL("./platform/provider-button.tsx", import.meta.url), "utf8")
    for (const name of ["google", "twitch", "discord", "steam"]) {
      expect(marks, `the mark of ${name}`).toMatch(new RegExp(`\\b${name}\\b`))
      expect(button, `the tile of ${name}`).toMatch(new RegExp(`^  ${name}:`, "m"))
    }
  })
})

describe("text selection", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  it("the texts of the platform cannot be selected", () => {
    expect(css).toMatch(/\.platform\s*\{[^}]*user-select:\s*none/)
  })

  it("a field, a code sample and whatever asks for it can", () => {
    expect(css).toMatch(/\.platform :is\(input, textarea.*data-selectable\]\)\s*\{[^}]*user-select:\s*text/)
  })
})

describe("modal overlays", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  it("the page keeps the place of its scrollbar", () => {
    expect(css).toMatch(/html\.platform\s*\{[^}]*scrollbar-gutter:\s*stable/)
  })

  it("the margin of the scroll lock is taken off the body", () => {
    expect(css).toMatch(/html\.platform body\[data-scroll-locked\]\s*\{[^}]*margin-right:\s*0\s*!important/)
  })
})

/**
 * A scrollbar draws its thumb alone: its track has no fill and no hairline, so what is behind it (a page, a card, a window, a menu) shows through. One declaration does it, `scrollbar-color` on `.platform`, which is the page's <html> and the root of every
 * portal; the property is inherited, so no scroll area carries a class for it (and `FORBIDDEN` above keeps a component from painting a scrollbar of its own). The thumb is a token, the text colour at an opacity.
 */
describe("scrollbars", () => {
  const css = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")

  it("the thumb is a token: the text colour at an opacity", () => {
    expect(css).toMatch(/--scrollbar-thumb:\s*color-mix\(in oklab, var\(--foreground\) \d+%, transparent\);/)
  })

  it("the thumb is drawn over a track that has no colour, on `.platform` itself (not `html.platform` alone), so the page and every portal get it", () => {
    expect(css).toMatch(/(?<![\w-])\.platform\s*\{[^}]*scrollbar-color:\s*var\(--scrollbar-thumb\)\s+transparent;/)
  })

  // Chromium draws a scrollbar along the straight edge of the element that scrolls and does not follow that element's rounded corners, so the end of a thumb stands out of a box that is rounded and scrolls itself. The box clips (`overflow-hidden`)
  // and an element inside it scrolls, which is what the menus, the popovers, the windows and the cookie banner do. A scroller that draws no scrollbar is no problem, and the select is the one other: its viewport is the scroller and hides its bar.
  it("a rounded box clips and an element inside it scrolls: no platform component is rounded and scrolls on the same line", () => {
    const hits = FILES.filter((file) => file !== "select.tsx").flatMap((file) =>
      readFileSync(new URL(file, DIRECTORY), "utf8")
        .split("\n")
        .flatMap((line, index) =>
          /\boverflow-(?:x-|y-)?(?:auto|scroll)\b/.test(line) && /\brounded-/.test(line) && !line.includes("[scrollbar-width:none]") ? [`${file}:${index + 1}  ${line.trim().slice(0, 140)}`] : [],
        ),
    )
    expect(hits, hits.join("\n")).toEqual([])
  })
})

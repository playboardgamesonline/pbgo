import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { CRESTS } from "./platform/rank-crests"
import { RankBadge } from "./platform/rank-badge"
import { RankEmblem } from "./platform/rank-emblem"
import { TIERS, type Rank } from "./ranks"

const rankOf = (tier: (typeof TIERS)[number]): Rank => (tier === "Legend" ? { tier } : { tier, division: 1 })
const html = (element: React.ReactElement) => renderToStaticMarkup(element)

describe("RankEmblem", () => {
  it.each(TIERS)("draws the crest of %s, hidden from a screen reader", (tier) => {
    const out = html(React.createElement(RankEmblem, { rank: rankOf(tier) }))
    expect(out).toContain(`data-tier="${tier}"`)
    expect(out).toContain('aria-hidden="true"')
    expect(out).toContain("<svg")
    expect(out).toContain(`var(--crest-${tier.toLowerCase()}-`)
  })

  it("draws the same crest for every division of a tier", () => {
    const strip = (s: string) => s.replace(/rank-crest-[A-Za-z0-9_-]+?-(\d+)/g, "id-$1")
    const one = strip(html(React.createElement(RankEmblem, { rank: { tier: "Gold", division: 1 } })))
    const three = strip(html(React.createElement(RankEmblem, { rank: { tier: "Gold", division: 3 } })))
    expect(one).toBe(three)
  })

  it("draws a dashed frame with a question mark, and no crest, for a player with no rank", () => {
    const out = html(React.createElement(RankEmblem, { rank: null }))
    expect(out).toContain("border-dashed")
    expect(out).toContain(">?</span>")
    expect(out).not.toContain("<svg")
  })

  it("gives every crest drawn on a page ids of its own, and points only to its own", () => {
    const out = html(React.createElement("div", null, React.createElement(RankEmblem, { rank: rankOf("Diamond") }), React.createElement(RankEmblem, { rank: rankOf("Diamond") })))
    const ids = [...out.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    const pointed = [...out.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].map(([, a, b]) => a ?? b)
    for (const id of pointed) expect(ids).toContain(id)
  })

  it("has a crest for each of the nine tiers", () => {
    expect(Object.keys(CRESTS)).toEqual([...TIERS])
  })
})

describe("RankBadge", () => {
  it("has the crest of the tier at the left of its name", () => {
    const out = html(React.createElement(RankBadge, { rank: { tier: "Diamond", division: 2 } }))
    expect(out.indexOf('data-slot="rank-emblem"')).toBeLessThan(out.indexOf("Diamond II"))
    expect(out).toContain('data-tier="Diamond"')
  })

  it("leaves the crest out where the emblem is drawn beside it already", () => {
    expect(html(React.createElement(RankBadge, { rank: { tier: "Diamond", division: 2 }, crest: false }))).not.toContain("rank-emblem")
  })
})

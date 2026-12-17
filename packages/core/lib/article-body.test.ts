import { describe, expect, it } from "vitest"
import { markdownToBlocks } from "./article-body"

describe("markdownToBlocks", () => {
  it("keeps web, site and e-mail links, and drops the others", () => {
    const [block] = markdownToBlocks(
      "[a](https://example.com) [b](/game/skyjo) [c](mailto:hey@playboardgamesonline.app) [d](javascript:alert(1))",
    )
    expect(block.markDefs.map((d) => d.href)).toEqual(["https://example.com", "/game/skyjo", "mailto:hey@playboardgamesonline.app"])
  })

  it("goes on with a heading on the line right under it", () => {
    const blocks = markdownToBlocks("## Nine games\nout of the box\n\nText")
    expect(blocks.map((b) => [b.style, b.children.map((c) => c.text).join("")])).toEqual([["h2", "Nine games\nout of the box"], ["normal", "Text"]])
  })
})

import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { wrapLooseText } from "./loose-text"
import { Button as GameButton } from "./game/button"
import { Button } from "./platform/button"

const html = (node: React.ReactNode) => renderToStaticMarkup(React.createElement(React.Fragment, null, node))
const icon = React.createElement("svg", { "data-icon": "inline-start" })

describe("wrapLooseText", () => {
  it("puts a loose text in a span, so that a page translator rewrites the span's inside and React keeps the span", () => {
    expect(html(wrapLooseText("I'm here"))).toBe("<span>I&#x27;m here</span>")
  })

  it("makes one span of a run of strings and numbers, with its spaces", () => {
    expect(html(wrapLooseText([3, " of ", 5, " ready"]))).toBe("<span>3 of 5 ready</span>")
  })

  it("leaves elements as they are and wraps the text around them", () => {
    expect(html(wrapLooseText([icon, "Waiting", false, null]))).toBe('<svg data-icon="inline-start"></svg><span>Waiting</span>')
  })

  it("keeps the same key for a text whether an element comes before it or not, so that React moves no node", () => {
    const keyOfText = (node: React.ReactNode) => (node as React.ReactElement[]).find((child) => child.type === "span")?.key
    expect(keyOfText(wrapLooseText([false, "Ready"]))).toBe(keyOfText(wrapLooseText([icon, "Ready"])))
  })

  it("returns children with no loose text untouched", () => {
    expect(wrapLooseText(icon)).toBe(icon)
    expect(wrapLooseText(null)).toBe(null)
  })
})

describe("Button", () => {
  it("wraps its loose text, the platform's and a game's", () => {
    for (const Comp of [Button, GameButton]) {
      const out = renderToStaticMarkup(React.createElement(Comp, null, icon, "I'm here"))
      expect(out).toMatch(/<svg data-icon="inline-start"><\/svg><span>I&#x27;m here<\/span><\/button>$/)
    }
  })

  it("leaves a slotted child as the caller wrote it", () => {
    const out = renderToStaticMarkup(React.createElement(Button, { asChild: true }, React.createElement("a", { href: "/games" }, "Games")))
    expect(out).toMatch(/^<a [^>]*href="\/games"[^>]*>Games<\/a>$/)
  })
})

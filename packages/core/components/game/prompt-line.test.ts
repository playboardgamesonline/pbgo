import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { hasPrompt, PromptLine } from "./prompt-line"

const render = (prompt?: React.ReactNode) => renderToStaticMarkup(createElement(PromptLine, { prompt }))

/** What the polite live region holds: it is there whether or not there is a sentence, so that a sentence that comes is announced */
const announced = (html: string) => html.match(/<div role="status" aria-live="polite" class="ph-mask sr-only">(.*?)<\/div>/)?.[1]

describe("the prompt line", () => {
  it("reads a sentence out for those who do not see the screen, and draws nothing: the table lights up what can be played", () => {
    const html = render("Choose a card to play")
    expect(announced(html)).toBe("Choose a card to play")
    expect(html).not.toContain("<p")
  })

  it.each([undefined, null, false, ""])("says nothing for %j and keeps its live region", (prompt) => {
    const html = render(prompt)
    expect(announced(html)).toBe("")
    expect(hasPrompt(prompt)).toBe(false)
  })

  it("takes a node, for a sentence that names a player", () => {
    const html = render(createElement("span", null, "Give it to ", createElement("b", null, "Ann")))
    expect(announced(html)).toBe("<span>Give it to <b>Ann</b></span>")
  })
})

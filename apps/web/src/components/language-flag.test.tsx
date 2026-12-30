import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { LanguageFlag } from "./language-flag"

const pictures = (html: string) => html.match(/<svg/g)?.length

describe("LanguageFlag", () => {
  it("draws the two countries of English where it is named once", () => {
    expect(pictures(renderToStaticMarkup(<LanguageFlag language="en" allForms />))).toBe(2)
  })
  it("draws one country for English (US), English (UK) and every other language", () => {
    expect(pictures(renderToStaticMarkup(<LanguageFlag language="en" />))).toBe(1)
    expect(pictures(renderToStaticMarkup(<LanguageFlag language="en-GB" />))).toBe(1)
    expect(pictures(renderToStaticMarkup(<LanguageFlag language="fr" allForms />))).toBe(1)
  })
})

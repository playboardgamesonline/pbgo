import { describe, expect, it } from "vitest"
import { MAIL_COLORS, blockHtml, blockLmx, mailRule, greeting, mailButton, mailLayout, mailLogo, mailParagraph } from "./mail-layout"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "x", origin: "https://playboardgamesonline.app/" }
const page = mailLayout(site, { subject: "Subject", preheader: "Seen in the list", title: "A title", body: [mailParagraph("Body")] })

describe("the frame of the e-mails", () => {
  it("is a whole page on the platform's black, with the logo served by the site as a PNG and the foot with the contact address", () => {
    expect(page.startsWith("<!doctype html>")).toBe(true)
    expect(page).toContain(`background:${MAIL_COLORS.page}`)
    expect(page).toContain('src="https://playboardgamesonline.app/api/hub/mail-logo"')
    expect(page).toContain("mailto:hey@playboardgamesonline.app")
    expect(page).toContain("Play Board Games Online · playboardgamesonline.app")
    expect(mailLogo("https://a.test//")).toBe("https://a.test/api/hub/mail-logo")
  })

  it("holds the preheader hidden, the title and the body", () => {
    expect(page).toContain(">Seen in the list</div>")
    expect(page).toContain(">A title</h1>")
    expect(page).toContain(">Body</p>")
  })

  it("draws no shadow", () => {
    expect(page).not.toContain("shadow")
    expect(blockHtml(mailButton("Go", "https://a.test"))).not.toContain("shadow")
  })

  it("escapes the text and the address of a button, and keeps a template's placeholders as they are", () => {
    expect(blockHtml(mailParagraph("<b>"))).toContain("&lt;b&gt;")
    expect(blockHtml(mailButton("Go", "{{ .SiteURL }}/x?a=1&b=2"))).toContain('href="{{ .SiteURL }}/x?a=1&amp;b=2"')
  })

  it("greets by the username, with an @, 20 characters at most", () => {
    expect(greeting("  ")).toBe("Hi,")
    expect(greeting("A very long nickname indeed")).toBe("Hi @A very long nickname,")
    expect(greeting("@Alex")).toBe("Hi @Alex,")
  })

  it("writes the same blocks as LMX for Loops, escaped, with no tracked link", () => {
    expect(blockLmx(mailParagraph("a < b & c"))).toContain("a &lt; b &amp; c")
    expect(blockLmx(mailButton("Play {data.game}", "{data.link}"))).toBe('<Button href="{data.link}" notrack="true" bgColor="#fafafa" textColor="#060606" borderRadius="12" innerXPadding="22" innerYPadding="13" fontSize="15" align="left">Play {data.game}</Button>')
    expect(blockLmx(mailRule())).toMatch(/^<Divider /)
  })
})

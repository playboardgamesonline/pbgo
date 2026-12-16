import { describe, expect, it } from "vitest"
import { composeFeedbackFixedMail, feedbackExcerpt } from "./feedback-fixed-mail"
import { escapeHtml } from "./mail-layout"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
const URL_OF_GAME = "https://playboardgamesonline.app/game/skyjo"
const mail = (name = "Marly", message = "The deck froze after the last round", language: string | null = null) =>
  composeFeedbackFixedMail(site, { to: "marly@example.com", name, language, message, game: { name: "Skyjo", url: URL_OF_GAME } })

describe("the e-mail of a fixed bug", () => {
  it("goes to the player as the template of Loops for a fixed bug, with the greeting, the game, the report and the game's page", () => {
    expect(mail()).toMatchObject({ to: "marly@example.com", template: "feedback-fixed", subject: "The bug you reported in Skyjo is fixed" })
    expect(mail().variables).toMatchObject({ greeting: "Hi @Marly,", quote: "You wrote: “The deck froze after the last round”", button: "Play Skyjo", link: URL_OF_GAME })
  })

  it("quotes the report, leads to the game with one button and says why the player gets it, once", () => {
    const { text, html } = mail()
    for (const body of [text, html]) {
      expect(body).toContain("The deck froze after the last round")
      expect(body).toContain("asked to be told when it was fixed")
      expect(body).toContain("write to you about it again")
    }
    expect(text).toContain(URL_OF_GAME)
    expect(html).toContain(`<a href="${escapeHtml(URL_OF_GAME)}"`)
  })

  it("escapes the report in the HTML and strips markup from the variable Loops receives", () => {
    const m = mail("", "<b>broken</b> & stuck")
    expect(m.html).not.toContain("<b>broken</b>")
    expect(m.variables.quote).toBe("You wrote: “bbroken/b  stuck”")
    expect(m.text.startsWith("Hi,")).toBe(true)
  })
})

describe("the e-mail of a fixed bug in another language", () => {
  it("is written in the language of the device the report came from", () => {
    const de = mail("Marly", "Das Deck hängt", "de")
    expect(de.subject).toBe("Der Fehler, den du in Skyjo gemeldet hast, ist behoben")
    expect(de.variables.quote).toBe("Du hattest geschrieben: „Das Deck hängt“")
  })
})

describe("feedbackExcerpt", () => {
  it("keeps a short report on one line", () => {
    expect(feedbackExcerpt("  It\n froze  ")).toBe("It froze")
  })

  it("cuts a long one on a word, with an ellipsis", () => {
    const out = feedbackExcerpt("word ".repeat(100), 50)
    expect(out.length).toBeLessThanOrEqual(51)
    expect(out.endsWith("word…")).toBe(true)
  })
})

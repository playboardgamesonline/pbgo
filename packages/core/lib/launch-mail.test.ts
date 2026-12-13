import { describe, expect, it } from "vitest"
import { escapeHtml } from "./mail-layout"
import { composeLaunchMail } from "./launch-mail"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
const URL_OF_GAME = "https://playboardgamesonline.app/game/root"
const SETTINGS = "https://playboardgamesonline.app/me/settings/notifications"
const mail = (name = "Marly") => composeLaunchMail(site, { to: "marly@example.com", name, game: { name: "Root", url: URL_OF_GAME }, settingsUrl: SETTINGS })

describe("the e-mail of a launch", () => {
  it("goes from the sender of the site to the member, and replies reach the contact address", () => {
    expect(mail()).toMatchObject({ from: site.from, to: "marly@example.com", replyTo: site.contact, subject: "Root is live on Play Board Games Online" })
  })

  it("leads to the game's page with one button, and writes the address out in the text", () => {
    const { text, html } = mail()
    expect(text).toContain(URL_OF_GAME)
    expect(html).toContain(`<a href="${escapeHtml(URL_OF_GAME)}"`)
    expect(html).toContain("Play Root")
  })

  it("says why the member gets it, that it is the only one, and where the other requests are", () => {
    for (const body of [mail().text, mail().html]) {
      expect(body).toContain("Notify me when it")
      expect(body).toContain("write to you about it again")
      expect(body).toContain("notification settings")
    }
    expect(mail().text).toContain(SETTINGS)
  })

  it("greets the member by their username, and plainly when there is none", () => {
    expect(mail().text.startsWith("Hi @Marly,")).toBe(true)
    expect(mail("").text.startsWith("Hi,")).toBe(true)
  })
})

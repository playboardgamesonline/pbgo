import { describe, expect, it } from "vitest"
import { escapeHtml } from "./mail-layout"
import { composeLaunchMail } from "./launch-mail"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
const URL_OF_GAME = "https://playboardgamesonline.app/game/root"
const SETTINGS = "https://playboardgamesonline.app/me/settings/notifications"
const mail = (name = "Marly", language: string | null = null) => composeLaunchMail(site, { to: "marly@example.com", name, language, game: { name: "Root", url: URL_OF_GAME }, settingsUrl: SETTINGS })

describe("the e-mail of a launch", () => {
  it("goes to the member as the template of Loops for a launch, with the greeting, the game and its page", () => {
    expect(mail()).toMatchObject({ to: "marly@example.com", template: "game-launch", subject: "Root is live on Play Board Games Online" })
    expect(mail().variables).toMatchObject({ greeting: "Hi @Marly,", title: "Root is live", button: "Play Root", link: URL_OF_GAME })
  })

  it("leads to the game's page with one button, and writes the address out in the text", () => {
    const { text, html } = mail()
    expect(text).toContain(URL_OF_GAME)
    expect(html).toContain(`<a href="${escapeHtml(URL_OF_GAME)}"`)
    expect(html).toContain("Play Root")
  })

  it("says why the member gets it, that it is the only one, and where the other requests are", () => {
    for (const body of [mail().text, mail().html]) {
      expect(body).toContain("to be told when it went live")
      expect(body).toContain("write to you about it again")
      expect(body).toContain("notification settings")
    }
    expect(mail().text).toContain(SETTINGS)
  })

  it("is written in the member's language", () => {
    const fr = mail("Marly", "fr")
    expect(fr.subject).toBe("Root est dispo sur Play Board Games Online")
    expect(fr.variables.button).toBe("Jouer à Root")
    expect(fr.text.startsWith("Salut @Marly,")).toBe(true)
  })

  it("greets the member by their username, and plainly when there is none", () => {
    expect(mail().text.startsWith("Hi @Marly,")).toBe(true)
    expect(mail("").text.startsWith("Hi,")).toBe(true)
  })
})

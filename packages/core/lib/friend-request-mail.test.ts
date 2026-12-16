import { describe, expect, it } from "vitest"
import { composeFriendRequestMail } from "./friend-request-mail"
import { escapeHtml } from "./mail-layout"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
const LINK = "https://playboardgamesonline.app/home"
const SETTINGS = "https://playboardgamesonline.app/me/settings/notifications"
const mail = (name = "Marly", friend = "Alex#0042") => composeFriendRequestMail(site, { to: "marly@example.com", name, friend, link: LINK, settingsUrl: SETTINGS })

describe("the e-mail of a friend request", () => {
  it("goes to the member as the template of Loops for a friend request, with the greeting, who asked, the site and the settings", () => {
    expect(mail()).toMatchObject({ to: "marly@example.com", template: "friend-request", subject: "Alex#0042 sent you a friend request" })
    expect(mail().variables).toEqual({ greeting: "Hi @Marly,", friend: "Alex#0042", link: LINK })
  })

  it("leads to the site with one button and says why the member gets it and where to stop it", () => {
    const { text, html } = mail()
    for (const body of [text, html]) {
      expect(body).toContain("Alex#0042 wants to be your friend")
      expect(body).toContain("turn these e-mails off")
    }
    expect(text).toContain(LINK)
    expect(text).toContain(SETTINGS)
    expect(html).toContain(`<a href="${escapeHtml(LINK)}"`)
  })

  it("strips markup from the handle Loops receives and greets with a plain Hi when there is no name", () => {
    const m = mail("", "<b>Al</b>#0001")
    expect(m.html).not.toContain("<b>Al</b>")
    expect(m.variables.friend).toBe("bAl/b#0001")
    expect(m.text.startsWith("Hi,")).toBe(true)
  })
})

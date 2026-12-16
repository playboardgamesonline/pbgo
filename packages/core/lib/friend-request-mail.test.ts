import { PLATFORM_LANGUAGES } from "@pbgo/accounts"
import { describe, expect, it } from "vitest"
import { composeFriendRequestMail, FRIEND_REQUEST_WORDS, friendRequestWords } from "./friend-request-mail"
import { escapeHtml } from "./mail-layout"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
const LINK = "https://playboardgamesonline.app/home"
const SETTINGS = "https://playboardgamesonline.app/me/settings/notifications"
type Language = (typeof PLATFORM_LANGUAGES)[number]["id"]
const mail = (name = "Marly", friend = "Alex#0042", language: Language = "en") => composeFriendRequestMail(site, { to: "marly@example.com", name, friend, language, link: LINK, settingsUrl: SETTINGS })

describe("the e-mail of a friend request", () => {
  it("goes to the member as the template of Loops for a friend request, every line a variable", () => {
    expect(mail()).toMatchObject({ to: "marly@example.com", template: "friend-request", subject: "Alex#0042 sent you a friend request" })
    expect(mail().variables).toMatchObject({ greeting: "Hi @Marly,", title: "New friend request", button: "See the request", questions: "Questions? Write to", link: LINK })
    expect(mail().variables.news).toContain("Alex#0042 wants to be your friend on Play Board Games Online")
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

  it("strips markup from the handle and the name and greets plainly when there is no name", () => {
    const m = mail("", "<b>Al</b>#0001")
    expect(m.html).not.toContain("<b>Al</b>")
    expect(m.variables.news).toContain("bAl/b#0001")
    expect(m.text.startsWith("Hi,")).toBe(true)
  })

  it("is written in the recipient's language, the French with tu, the Arabic right to left", () => {
    const fr = mail("Marly", "Alex#0042", "fr")
    expect(fr.subject).toBe("Alex#0042 t'a envoyé une demande d'ami")
    expect(fr.variables.greeting).toBe("Salut @Marly,")
    expect(fr.html).toContain('<html lang="fr">')
    expect(fr.html).toContain("Une question ? Écris à")
    expect(mail("Marly", "Alex#0042", "ar").html).toContain('<html lang="ar" dir="rtl">')
    expect(mail("Marly", "Alex#0042", "en-GB").subject).toBe(mail().subject)
  })

  it("has every line in every language of the platform, with who asked in the subject and the news", () => {
    for (const { id } of PLATFORM_LANGUAGES) {
      const words = friendRequestWords(id)
      for (const line of Object.values(words)) expect(line.trim().length, `${id}`).toBeGreaterThan(0)
      expect(words.subject, id).toContain("{friend}")
      expect(words.news, id).toContain("{friend}")
      expect(words.news, id).toContain("{site}")
      expect(words.hi, id).toContain("{name}")
    }
    expect(Object.keys(FRIEND_REQUEST_WORDS)).toHaveLength(PLATFORM_LANGUAGES.length - 1)
  })
})

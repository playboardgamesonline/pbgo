import { describe, expect, it } from "vitest"
import { composeDeletionMail, escapeHtml } from "./deletion-mail"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
const LINK = "https://playboardgamesonline.app/auth/reopen-account?u=3f2b8c1e-5a47-4d0e-9b6a-1c2d3e4f5a6b&t=" + "A".repeat(43)
const UNTIL = "2026-11-16T09:30:00Z"
const mail = (name = "Marly", language: string | null = null) => composeDeletionMail(site, { to: "marly@example.com", name, language, link: LINK, until: UNTIL })

describe("the e-mail that a member gets when they delete their account", () => {
  it("goes to the address of the account, as the template of Loops for a closed account, every line a variable", () => {
    expect(mail()).toMatchObject({ to: "marly@example.com", template: "account-closed", subject: "Your Play Board Games Online account is closed" })
    expect(mail().variables).toMatchObject({ greeting: "Hi @Marly,", link: LINK, title: "Your account is closed", button: "Reopen my account", questions: "Questions? Write to" })
    expect(mail().variables.chance).toContain("until 16 November 2026")
  })

  it("gives Loops a name with no markup in it, whether or not Loops escapes it", () => {
    expect(mail(`<img src=x>"&`).variables.greeting).toBe("Hi @img src=x,")
  })

  it("holds the link written out in the words, and once in the page, as its one button", () => {
    const { text, html } = mail()
    expect(text).toContain(LINK)
    expect(html.split(escapeHtml(LINK))).toHaveLength(2)
    expect(html).toContain(`<a href="${escapeHtml(LINK)}"`)
    expect(html).toContain("Reopen my account")
  })

  it("says the account is closed, the 7 days and the day the link works until, what is deleted for good after that, and what stays", () => {
    for (const body of [mail().text, mail().html]) {
      expect(body).toContain("It is closed and you are signed out everywhere")
      expect(body).toContain("You have 7 days to reopen it")
      expect(body).toContain("until 16 November 2026")
      expect(body).toContain("your profile, your totals and your ranks are deleted for good")
      expect(body).toContain("without your name or your picture")
    }
  })

  it("tells a member who did not delete their account to take it back, and says nothing of a subscription", () => {
    for (const body of [mail().text, mail().html]) {
      expect(body).toContain("Not you? Reopen your account, then change your password.")
      expect(body.toLowerCase()).not.toContain("subscription")
      expect(body.toLowerCase()).not.toContain("automated")
    }
  })

  it("greets the member by their username with an @, cut at 20 characters, and plainly when there is none", () => {
    expect(mail("Marly").text.startsWith("Hi @Marly,")).toBe(true)
    expect(mail("  ").text.startsWith("Hi,")).toBe(true)
    expect(mail("A very long nickname indeed, it goes on").text.startsWith("Hi @A very long nickname,")).toBe(true)
  })

  it("writes a name as text and never as markup: it comes from a provider or from the member", () => {
    const html = mail(`<img src=x>"&`).html
    expect(html).not.toContain("<img src=x")
    expect(html).toContain("Hi @img src=x,")
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;")
  })

  it("does not trust the link, the day or the contact address either: they are escaped", () => {
    const odd = composeDeletionMail({ ...site, contact: 'a"b@example.com' }, { to: "marly@example.com", name: "Marly", language: null, link: 'https://playboardgamesonline.app/x?a=1&b="2"', until: UNTIL })
    expect(odd.html).toContain('href="https://playboardgamesonline.app/x?a=1&amp;b=&quot;2&quot;"')
    expect(odd.html).toContain('href="mailto:a&quot;b@example.com"')
  })

  it("is written in the member's language, the day too", () => {
    const fr = mail("Marly", "fr")
    expect(fr.subject).toBe("Ton compte Play Board Games Online est fermé")
    expect(fr.variables.greeting).toBe("Salut @Marly,")
    expect(fr.text).toContain("jusqu'au 16 novembre 2026")
    expect(fr.html).toContain('<html lang="fr">')
    expect(mail("Marly", "de").variables.chance).toContain("16. November 2026")
    expect(mail("Marly", "xx").subject).toBe(mail().subject)
  })

  it("is a whole page with a text alternative, in English", () => {
    const { html, text } = mail()
    expect(html.startsWith("<!doctype html>")).toBe(true)
    expect(html).toContain('<html lang="en">')
    expect(text.length).toBeGreaterThan(200)
  })
})

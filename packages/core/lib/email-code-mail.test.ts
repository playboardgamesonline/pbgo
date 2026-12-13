import { describe, expect, it } from "vitest"
import { composeEmailCodeMail } from "./email-code-mail"

const site = { siteName: "Play Board Games Online", contact: "hello@example.test", from: "PBGO <no-reply@mail.example.test>", origin: "https://example.test" }

describe("the e-mail of the code that adds an address", () => {
  it("holds the code in its subject and its body, for the new address", () => {
    const mail = composeEmailCodeMail(site, { to: "ore@example.com", name: "Oré", code: "012345" })
    expect(mail).toMatchObject({ to: "ore@example.com", template: "email-code", variables: { greeting: "Hi @Oré,", code: "012345" }, subject: "012345 is your Play Board Games Online code" })
    expect(mail.text).toContain("Hi @Oré,")
    expect(mail.text).toContain("\n012345\n")
    expect(mail.text).toContain("10 minutes")
    expect(mail.html).toContain(">012345<")
  })

  it("escapes the name in the HTML", () => {
    expect(composeEmailCodeMail(site, { to: "a@example.com", name: "<b>x</b>", code: "000000" }).html).toContain("Hi @&lt;b&gt;x&lt;/b&gt;,")
  })
})

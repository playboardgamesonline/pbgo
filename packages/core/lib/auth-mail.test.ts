import { describe, expect, it } from "vitest"
import { composeAuthMails, emailChangeLink, linkOrigin, signupLink, type AuthHookPayload } from "./auth-mail-templates"
import { loopsTemplates } from "./mail-templates"

const SITE = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", origin: "https://playboardgamesonline.app", from: "PBGO <no-reply@mail.playboardgamesonline.app>", supabaseUrl: "https://ref.supabase.co" }
const variablesOf = (name: string) => [...loopsTemplates(SITE).find((t) => t.name === name)!.variables].sort()

const payload = (action: string, extra: Partial<AuthHookPayload["email_data"]> = {}, user: Partial<AuthHookPayload["user"]> = {}): AuthHookPayload => ({
  user: { email: "alex+1@example.com", user_metadata: { pbgo_locale: "fr" }, ...user },
  email_data: { token: "123456", token_hash: "hash", redirect_to: "https://playboardgamesonline.app/game/skyjo?x=1&y=2", email_action_type: action, site_url: "https://ref.supabase.co/auth/v1", ...extra },
})

describe("the e-mails of Supabase Auth's hook", () => {
  it("send the sign-up's code and its link in the account's language, with the variables of the template", () => {
    const [mail, ...rest] = composeAuthMails(SITE, payload("signup"))
    expect(rest).toEqual([])
    expect(mail!.to).toBe("alex+1@example.com")
    expect(mail!.template).toBe("confirm-signup")
    expect(Object.keys(mail!.variables).sort()).toEqual(variablesOf("confirm-signup"))
    expect(mail!.variables.subject).toBe("123456 est ton code Play Board Games Online")
    expect(mail!.variables.code).toBe("123456")
    expect(mail!.variables.link).toBe("https://playboardgamesonline.app/auth/confirm?token_hash=hash&type=email&next=https%3A%2F%2Fplayboardgamesonline.app%2Fgame%2Fskyjo%3Fx%3D1%26y%3D2")
    expect(mail!.html).toContain('lang="fr"')
    expect(mail!.text).toContain("123456")
  })

  it("send a magic link to an address not confirmed yet as the same e-mail, and read English without a language", () => {
    const [mail] = composeAuthMails(SITE, payload("magiclink", {}, { user_metadata: null }))
    expect(mail!.template).toBe("confirm-signup")
    expect(mail!.variables.title).toBe("Confirm your e-mail address")
    expect(composeAuthMails(SITE, payload("signup", {}, { user_metadata: { pbgo_locale: 42 } }))[0]!.variables.title).toBe("Confirm your e-mail address")
  })

  it("send a member the code that signs them in, in its own words and the same template", () => {
    const [mail] = composeAuthMails(SITE, payload("magiclink", {}, { email_confirmed_at: "2026-12-01T10:00:00Z" }))
    expect(mail!.template).toBe("confirm-signup")
    expect(Object.keys(mail!.variables).sort()).toEqual(variablesOf("confirm-signup"))
    expect(mail!.variables.title).toBe("Ton code de connexion")
    expect(mail!.variables.subject).toBe("123456 est ton code Play Board Games Online")
  })

  it("send the change of address to both addresses with secure change on, the current one with token_hash_new", () => {
    const mails = composeAuthMails(SITE, payload("email_change", { token_hash: "for-new", token_hash_new: "for-current" }, { new_email: "new@example.com" }))
    expect(mails.map((m) => m.to)).toEqual(["alex+1@example.com", "new@example.com"])
    expect(mails[0]!.variables.link).toBe(emailChangeLink(SITE.supabaseUrl, "for-current", "https://playboardgamesonline.app/game/skyjo?x=1&y=2"))
    expect(mails[1]!.variables.link).toContain("token=for-new&type=email_change")
    for (const mail of mails) expect(Object.keys(mail.variables).sort()).toEqual(variablesOf("change-email"))
    expect(mails[0]!.variables.lead).toContain("new@example.com")
  })

  it("send the change of address to the new address alone without secure change", () => {
    const mails = composeAuthMails(SITE, payload("email_change", { token_hash: "h" }, { new_email: "new@example.com" }))
    expect(mails.map((m) => m.to)).toEqual(["new@example.com"])
  })

  it("send nothing for a kind the site does not use, or without an address", () => {
    expect(composeAuthMails(SITE, payload("recovery"))).toEqual([])
    expect(composeAuthMails(SITE, payload("signup", {}, { email: null }))).toEqual([])
  })

  it("write the links without a double slash and without a next when there is none", () => {
    expect(signupLink("https://x.app/", "h", undefined)).toBe("https://x.app/auth/confirm?token_hash=h&type=email")
    expect(emailChangeLink("https://ref.supabase.co/", "h", "")).toBe("https://ref.supabase.co/auth/v1/verify?token=h&type=email_change")
  })

  it("lead the sign-up's link to the site the visitor came from, never to Supabase's Auth server", () => {
    const [preview] = composeAuthMails(SITE, payload("signup", { redirect_to: "http://localhost:3100/" }))
    expect(preview!.variables.link).toBe("http://localhost:3100/auth/confirm?token_hash=hash&type=email&next=http%3A%2F%2Flocalhost%3A3100%2F")
    const [none] = composeAuthMails(SITE, payload("signup", { redirect_to: undefined }))
    expect(none!.variables.link).toBe("https://playboardgamesonline.app/auth/confirm?token_hash=hash&type=email")
    expect(linkOrigin("javascript:alert(1)", "https://x.app")).toBe("https://x.app")
    expect(linkOrigin("not a url", "https://x.app")).toBe("https://x.app")
  })
})

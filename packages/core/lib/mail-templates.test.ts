import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { composeDeletionMail } from "./deletion-mail"
import { composeEmailCodeMail } from "./email-code-mail"
import { composeFeedbackFixedMail } from "./feedback-fixed-mail"
import { composeFriendRequestMail } from "./friend-request-mail"
import { composeLaunchMail } from "./launch-mail"
import { MAIL_LANGUAGES } from "./mail-language"
import { LOOPS_ASSETS } from "./mail-layout"
import { MAIL_TEMPLATE_IDS, loopsTemplates, loopsTemplatesJson, mailTemplatesReadme, supabasePayloads } from "./mail-templates"

const SITE = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", origin: "https://playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>" }
const folder = fileURLToPath(new URL("../../../emails/", import.meta.url))
const templates = loopsTemplates(SITE)

/** Every file of `emails/` and what it holds. */
const files: Record<string, string> = {
  "README.md": mailTemplatesReadme(SITE),
  "loops/templates.json": loopsTemplatesJson(SITE),
  ...Object.fromEntries(templates.map((t) => [`loops/${t.name}.lmx`, t.lmx])),
  ...Object.fromEntries(supabasePayloads(SITE).map((p) => [`supabase/${p.file}`, p.body])),
}

if (process.env.UPDATE_MAIL_TEMPLATES === "1")
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(folder + file), { recursive: true })
    writeFileSync(folder + file, content)
  }

describe("the templates of the e-mails, as Loops and Supabase hold them", () => {
  it("are the files kept in emails/ (UPDATE_MAIL_TEMPLATES=1 writes them again)", () => {
    for (const [file, content] of Object.entries(files)) expect(readFileSync(folder + file, "utf8"), file).toBe(content)
  })

  it("name one template for each e-mail and hold Loops' placeholder of every variable", () => {
    expect(templates.map((t) => t.name).sort()).toEqual(Object.keys(MAIL_TEMPLATE_IDS).sort())
    for (const t of templates) for (const v of t.variables) expect(t.lmx + t.subject + t.previewText, `${t.name}: ${v}`).toContain(`{data.${v}}`)
    // The templates hold no words: each line is a variable, filled in the recipient's language
    for (const t of templates) expect(t.subject, t.name).toBe("{data.subject}")
  })

  it("send our own e-mails with the variables their template has, no more, no less", () => {
    const language = "fr"
    const closed = composeDeletionMail(SITE, { to: "a@example.com", name: "A", language, link: "https://x.test", until: "2026-05-01T00:00:00Z" })
    const code = composeEmailCodeMail(SITE, { to: "a@example.com", name: "A", language, code: "123456" })
    const launch = composeLaunchMail(SITE, { to: "a@example.com", name: "A", language, game: { name: "Root", url: "https://x.test/game/root" }, settingsUrl: "https://x.test/me/settings/notifications" })
    const fixed = composeFeedbackFixedMail(SITE, { to: "a@example.com", name: "A", language, message: "Cards vanish", game: { name: "Root", url: "https://x.test/game/root" } })
    const friend = composeFriendRequestMail(SITE, { to: "a@example.com", name: "A", friend: "Alex#0042", language, link: "https://x.test/home", settingsUrl: "https://x.test/me/settings/notifications" })
    for (const mail of [closed, code, launch, fixed, friend]) expect(Object.keys(mail.variables).sort()).toEqual([...templates.find((t) => t.name === mail.template)!.variables].sort())
  })

  it("give Supabase, once per language, the code and the link of the sign-up with the token hash, never its own confirmation URL, and the same for Magic Link", () => {
    const payloads = supabasePayloads(SITE)
    const signup = payloads.find((p) => p.file === "confirm-signup.tmpl")!.body
    expect(payloads.find((p) => p.file === "magic-link.tmpl")!.body).toBe(signup)
    // One JSON per language, each one whole
    const jsons = signup.split(/\{\{[^}]*\}\}\n/).map((part) => part.trim()).filter((part) => part.startsWith("{\n"))
    expect(jsons).toHaveLength(MAIL_LANGUAGES.length)
    for (const text of jsons) {
      const json = JSON.parse(text)
      expect(json.email).toBe("{{ .Email }}")
      expect(json.dataVariables.code).toBe("{{ .Token }}")
      expect(json.dataVariables.link).toBe("{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}")
      expect(Object.keys(json.dataVariables).sort()).toEqual([...templates.find((t) => t.name === "confirm-signup")!.variables].sort())
    }
    expect(signup).toContain("{{ with .Data }}{{ with index . `pbgo_locale` }}")
    expect(signup).toContain("{{ if eq (print $lang) `fr` }}")
    expect(signup).toContain("{{ else }}\n")
    expect(signup).toContain("Confirme ton adresse e-mail")
    const change = payloads.find((p) => p.file === "change-email.tmpl")!.body
    expect(change).toContain('"link": "{{ .ConfirmationURL }}"')
    expect(change).toContain("{{ .NewEmail }}")
  })

  it("are LMX with the platform's look, and send the sender Loops expects", () => {
    for (const t of templates) {
      expect(t.lmx.startsWith("<Style ")).toBe(true)
      expect(t.lmx).toContain(`<Image src="${LOOPS_ASSETS.logo || "https://playboardgamesonline.app/api/hub/mail-logo"}"`)
      expect(t.lmx).not.toMatch(/DATA_VARIABLE|<mj-|<p[ >]|<div|shadow/)
      expect(t.lmx).not.toMatch(/\{(?!data\.)[a-z]/i)
    }
    const json = JSON.parse(loopsTemplatesJson(SITE))
    expect(json[0]).toMatchObject({ fromName: "Play Board Games Online", fromEmail: "no-reply", replyToEmail: "hey@playboardgamesonline.app", lmx: "account-closed.lmx" })
  })
})

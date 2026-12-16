import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { composeDeletionMail } from "./deletion-mail"
import { composeEmailCodeMail } from "./email-code-mail"
import { composeLaunchMail } from "./launch-mail"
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
  ...Object.fromEntries(supabasePayloads().map((p) => [`supabase/${p.file}`, p.json])),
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
    expect(templates.find((t) => t.name === "email-code")!.subject).toBe("{data.code} is your Play Board Games Online code")
  })

  it("send our own e-mails with the variables their template has, no more, no less", () => {
    const closed = composeDeletionMail(SITE, { to: "a@example.com", name: "A", link: "https://x.test", until: "1 May" })
    const code = composeEmailCodeMail(SITE, { to: "a@example.com", name: "A", code: "123456" })
    const launch = composeLaunchMail(SITE, { to: "a@example.com", name: "A", game: { name: "Root", url: "https://x.test/game/root" }, settingsUrl: "https://x.test/me/settings/notifications" })
    for (const mail of [closed, code, launch]) expect(Object.keys(mail.variables).sort()).toEqual([...templates.find((t) => t.name === mail.template)!.variables].sort())
  })

  it("give Supabase the code and the link of the sign-up with the token hash, never its own confirmation URL, and the same for Magic Link", () => {
    const signup = JSON.parse(supabasePayloads().find((p) => p.file === "confirm-signup.json")!.json)
    expect(signup.email).toBe("{{ .Email }}")
    expect(signup.dataVariables).toEqual({ code: "{{ .Token }}", link: "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}" })
    expect(JSON.parse(supabasePayloads().find((p) => p.file === "magic-link.json")!.json).dataVariables).toEqual(signup.dataVariables)
    expect(Object.keys(signup.dataVariables).sort()).toEqual(["code", "link"])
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

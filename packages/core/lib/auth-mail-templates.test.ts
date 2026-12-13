import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { authMailTemplates, authTemplateSubjects } from "./auth-mail-templates"

const SITE = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", origin: "https://playboardgamesonline.app" }
const templates = authMailTemplates(SITE)
const folder = fileURLToPath(new URL("../../../supabase/templates/", import.meta.url))

describe("the templates of the e-mails that Supabase Auth writes", () => {
  it("are the files kept in supabase/templates/, which the owner pastes into each project (write them again from `authMailTemplates` when it changes)", () => {
    for (const template of templates) expect(readFileSync(folder + template.file, "utf8")).toBe(template.html)
    expect(readFileSync(folder + "subjects.md", "utf8")).toBe(authTemplateSubjects(templates))
  })

  it("give the code and the link of the sign-up with the token hash, never Supabase's own confirmation URL", () => {
    const signup = templates.find((template) => template.file === "confirm-signup.html")!
    expect(signup.html).toContain(">{{ .Token }}</div>")
    expect(signup.html).toContain('href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email&amp;next={{ .RedirectTo }}"')
    expect(signup.html).not.toContain("ConfirmationURL")
  })
})


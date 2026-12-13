import { SUPABASE_CHANGE_EMAIL, SUPABASE_CONFIRM_SIGNUP, changeEmailParts, confirmSignupParts } from "./auth-mail-templates"
import { deletionMailParts } from "./deletion-mail"
import { emailCodeMailParts } from "./email-code-mail"
import { launchMailParts } from "./launch-mail"
import { mailMjml, type MailFrame, type MailSite, type MailTemplateName } from "./mail-layout"

// Every e-mail of the site is sent by Loops (docs/accounts.md, "The e-mails"), from a template that Loops holds: a transactional e-mail made in its dashboard, whose content is the MJML that this module writes from the very words of the e-mail
// (`emails/loops/<name>/index.mjml`, uploaded as a ZIP in its editor, "Code"), with Loops' placeholders (`{DATA_VARIABLE:code}`) where the values go. Our code sends the id of a template and the values (`server/mail.ts`); Supabase Auth
// sends them through Loops' SMTP, in the JSON that each of its templates holds (`emails/supabase/`). `mail-templates.test.ts` checks that the files of `emails/` are what this module writes (`UPDATE_MAIL_TEMPLATES=1` writes them again).

/**
 * The id of each template in Loops (its page, "API": `transactionalId`), one team for production and the previews. Empty until the template is made and published there: an e-mail whose template has no id is not sent (`server/mail.ts`:
 * printed on a development server, unavailable on a deployment).
 */
export const MAIL_TEMPLATE_IDS: Record<MailTemplateName, string> = {
  "account-closed": "",
  "email-code": "",
  "game-launch": "",
  "confirm-signup": "",
  "change-email": "",
}

/** Loops' placeholder of a variable of a transactional template. */
export const loopsVariable = (name: string) => `{DATA_VARIABLE:${name}}`

const placeholders = <K extends string>(names: readonly K[]) => Object.fromEntries(names.map((name) => [name, loopsVariable(name)])) as Record<K, string>

export type LoopsTemplate = {
  name: MailTemplateName
  /** Its name in the dashboard of Loops. */
  title: string
  /** Who sends it: our code, or Supabase Auth through the SMTP. */
  sentBy: "site" | "supabase"
  /** The subject, for the template's own field in Loops, with its placeholders. */
  subject: string
  variables: readonly string[]
  mjml: string
}

type TemplateSite = Pick<MailSite, "siteName" | "contact" | "origin">

const template = (name: MailTemplateName, title: string, sentBy: LoopsTemplate["sentBy"], site: TemplateSite, variables: readonly string[], parts: (vars: Record<string, string>) => MailFrame): LoopsTemplate => {
  const frame = parts(placeholders(variables))
  return { name, title, sentBy, subject: frame.subject, variables, mjml: mailMjml(site, frame) }
}

/** The templates, as Loops holds them. */
export const loopsTemplates = (site: TemplateSite): LoopsTemplate[] => [
  template("account-closed", "Account closed", "site", site, ["greeting", "link", "until"], (vars) => deletionMailParts(site, vars as never)),
  template("email-code", "Code to add an address", "site", site, ["greeting", "code"], (vars) => emailCodeMailParts(site, vars as never)),
  template("game-launch", "Game is live", "site", site, ["greeting", "game", "link"], (vars) => launchMailParts(site, vars as never)),
  template("confirm-signup", "Confirm signup", "supabase", site, ["code", "link"], (vars) => confirmSignupParts(site, vars as never)),
  template("change-email", "Change email address", "supabase", site, ["email", "newEmail", "link"], (vars) => changeEmailParts(site, vars as never)),
]

export type SupabasePayload = { file: string; supabaseTemplate: string; json: string }

const payload = (file: string, supabaseTemplate: string, name: MailTemplateName, dataVariables: Record<string, string>): SupabasePayload => ({
  file,
  supabaseTemplate,
  json: JSON.stringify({ transactionalId: MAIL_TEMPLATE_IDS[name] || `<id of the "${name}" template in Loops>`, email: "{{ .Email }}", dataVariables }, null, 2) + "\n",
})

/**
 * The body of each template of Supabase Auth: the JSON that Loops' SMTP reads. Loops asks for Magic Link too, which Supabase sends to an address that is not confirmed yet in place of Confirm signup: it is the same e-mail, the same template.
 * The subject that Supabase holds is not used (Loops' template has its own).
 */
export const supabasePayloads = (): SupabasePayload[] => [
  payload("confirm-signup.json", "Confirm signup", "confirm-signup", { ...SUPABASE_CONFIRM_SIGNUP }),
  payload("magic-link.json", "Magic Link", "confirm-signup", { ...SUPABASE_CONFIRM_SIGNUP }),
  payload("change-email.json", "Change Email Address", "change-email", { ...SUPABASE_CHANGE_EMAIL }),
]

/** `emails/README.md`: what to make in Loops and what to paste in Supabase. */
export function mailTemplatesReadme(site: TemplateSite & Pick<MailSite, "from">): string {
  const rows = loopsTemplates(site).map(
    (t) => `| \`${t.name}\` | ${t.title} | ${t.sentBy === "site" ? "our code" : "Supabase Auth"} | \`${t.subject}\` | ${t.variables.map((v) => `\`${v}\``).join(", ")} | ${MAIL_TEMPLATE_IDS[t.name] ? `\`${MAIL_TEMPLATE_IDS[t.name]}\`` : "not made yet"} |`,
  )
  return [
    "# The e-mails of the site",
    "",
    "Written by `packages/core/lib/mail-templates.ts` (`UPDATE_MAIL_TEMPLATES=1 pnpm --filter @pbgo/core test mail-templates` writes them again): never edit them by hand. Every e-mail is sent by Loops. docs/accounts.md, \"The e-mails\".",
    "",
    "## The templates in Loops (`loops/`)",
    "",
    `One transactional e-mail per row, in Loops (Transactional › New): its content is \`loops/<name>/index.mjml\` uploaded as a ZIP in the editor (\"Code\"), its subject the one below, its sender \`${site.from}\`, its reply-to \`${site.contact}\`, every variable required. Once published, its id goes into \`MAIL_TEMPLATE_IDS\`.`,
    "",
    "| Name | In Loops | Sent by | Subject | Variables | Id |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## The templates of Supabase Auth (`supabase/`)",
    "",
    "In each Supabase project (`pbgo-preview`, then production): Authentication › Emails › SMTP Settings on Loops (host `smtp.loops.so`, port 587, user `loops`, password a key of Loops), then each file below pasted as the body of its template. Its subject is not used.",
    "",
    ...supabasePayloads().map((p) => `- ${p.supabaseTemplate}: \`supabase/${p.file}\``),
    "",
  ].join("\n")
}

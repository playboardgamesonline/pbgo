import { CHANGE_EMAIL_VARIABLES, CONFIRM_SIGNUP_VARIABLES, changeEmailParts, confirmSignupParts } from "./auth-mail-templates"
import { DELETION_VARIABLES, deletionMailParts } from "./deletion-mail"
import { EMAIL_CODE_VARIABLES, emailCodeMailParts } from "./email-code-mail"
import { FEEDBACK_FIXED_VARIABLES, feedbackFixedMailParts } from "./feedback-fixed-mail"
import { FRIEND_REQUEST_VARIABLES, friendRequestMailParts } from "./friend-request-mail"
import { LAUNCH_VARIABLES, launchMailParts } from "./launch-mail"
import { mailLmx, type MailFrame, type MailSite, type MailTemplateName } from "./mail-layout"
import { TERMS_UPDATE_VARIABLES, termsUpdateMailParts } from "./terms-update-mail"
import ids from "./mail-template-ids.json"

// Every e-mail of the site is sent by Loops (docs/accounts.md, "The e-mails"), from a template that Loops holds: a transactional e-mail whose body is the LMX that this module writes from the very words of the e-mail (`emails/loops/<name>.lmx`),
// with Loops' variables (`{data.code}`) where the values go. `pnpm mail:push` (`scripts/loops-templates.mjs`) makes or updates each template in Loops through its API, publishes it and writes its id in `mail-template-ids.json`. Our code
// sends the id of a template and the values (`server/mail.ts`); the e-mails of Supabase Auth go the same way, through its Send Email hook (`/api/hub/auth-mail`). `mail-templates.test.ts` checks that the files of `emails/`
// are what this module writes (`UPDATE_MAIL_TEMPLATES=1` writes them again).

/**
 * The id of each template in Loops (`transactionalId`), one team for production and the previews, written by `pnpm mail:push`. An e-mail whose template has no id is not sent (`server/mail.ts`: printed on a development server, unavailable on
 * a deployment).
 */
export const MAIL_TEMPLATE_IDS: Record<MailTemplateName, string> = ids

/** Loops' placeholder of a variable of a transactional template. */
export const loopsVariable = (name: string) => `{data.${name}}`

const placeholders = <K extends string>(names: readonly K[]) => Object.fromEntries(names.map((name) => [name, loopsVariable(name)])) as Record<K, string>

export type LoopsTemplate = {
  name: MailTemplateName
  /** Its name in the dashboard of Loops. */
  title: string
  /** Who sends it: our code, or Supabase Auth through the SMTP. */
  sentBy: "site" | "supabase"
  /** The subject and the preview text, fields of the template in Loops, with its variables. */
  subject: string
  previewText: string
  variables: readonly string[]
  /** The body, in LMX. */
  lmx: string
}

type TemplateSite = Pick<MailSite, "siteName" | "contact" | "origin">

const template = (name: MailTemplateName, title: string, sentBy: LoopsTemplate["sentBy"], site: TemplateSite, variables: readonly string[], parts: (vars: Record<string, string>) => MailFrame): LoopsTemplate => {
  const frame = parts(placeholders(variables))
  return { name, title, sentBy, subject: frame.subject, previewText: frame.preheader, variables, lmx: mailLmx(site, frame) }
}

/** The templates, as Loops holds them. */
export const loopsTemplates = (site: TemplateSite): LoopsTemplate[] => [
  template("account-closed", "Account closed", "site", site, DELETION_VARIABLES, (vars) => deletionMailParts(site, vars as never)),
  template("email-code", "Code to add an address", "site", site, EMAIL_CODE_VARIABLES, (vars) => emailCodeMailParts(site, vars as never)),
  template("game-launch", "Game is live", "site", site, LAUNCH_VARIABLES, (vars) => launchMailParts(site, vars as never)),
  template("feedback-fixed", "Reported bug fixed", "site", site, FEEDBACK_FIXED_VARIABLES, (vars) => feedbackFixedMailParts(site, vars as never)),
  template("friend-request", "Friend request", "site", site, FRIEND_REQUEST_VARIABLES, (vars) => friendRequestMailParts(site, vars as never)),
  template("terms-update", "New terms", "site", site, TERMS_UPDATE_VARIABLES, (vars) => termsUpdateMailParts(site, vars as never)),
  template("confirm-signup", "Confirm signup", "supabase", site, CONFIRM_SIGNUP_VARIABLES, (vars) => confirmSignupParts(site, vars as never)),
  template("change-email", "Change email address", "supabase", site, CHANGE_EMAIL_VARIABLES, (vars) => changeEmailParts(site, vars as never)),
]

/** `emails/loops/templates.json`: what `pnpm mail:push` sends to Loops for each template. */
export const loopsTemplatesJson = (site: TemplateSite & Pick<MailSite, "from">): string => {
  const sender = /^(.*?)\s*<([^@>]+)@([^>]+)>$/.exec(site.from)
  const fromName = sender?.[1] ?? site.siteName
  const fromEmail = sender?.[2] ?? "no-reply"
  return (
    JSON.stringify(
      loopsTemplates(site).map((t) => ({ name: t.name, title: t.title, subject: t.subject, previewText: t.previewText, fromName, fromEmail, replyToEmail: site.contact, variables: t.variables, lmx: `${t.name}.lmx` })),
      null,
      2,
    ) + "\n"
  )
}

/** `emails/README.md`: what lives in Loops. */
export function mailTemplatesReadme(site: TemplateSite & Pick<MailSite, "from">): string {
  const rows = loopsTemplates(site).map(
    (t) => `| \`${t.name}\` | ${t.title} | ${t.sentBy === "site" ? "our code" : "Supabase Auth"} | \`${t.subject}\` | ${t.variables.map((v) => `\`${v}\``).join(", ")} | ${MAIL_TEMPLATE_IDS[t.name] ? `\`${MAIL_TEMPLATE_IDS[t.name]}\`` : "not pushed yet"} |`,
  )
  return [
    "# The e-mails of the site",
    "",
    "Written by `packages/core/lib/mail-templates.ts` (`UPDATE_MAIL_TEMPLATES=1 pnpm --filter @pbgo/core test mail-templates` writes them again): never edit them by hand. Every e-mail is sent by Loops. docs/accounts.md, \"The e-mails\".",
    "",
    "## The templates in Loops (`loops/`)",
    "",
    `One transactional e-mail per row, its body \`loops/<name>.lmx\`, its sender \`${site.from}\`, its reply-to \`${site.contact}\`. \`pnpm mail:push\` (needs \`LOOPS_API_KEY\`) makes each one in Loops or updates it, publishes it and writes its id in \`packages/core/lib/mail-template-ids.json\`; run it again after any change of the words of an e-mail, then commit the ids and \`emails/\`.`,
    "",
    "| Name | In Loops | Sent by | Subject | Variables | Id |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## The e-mails of Supabase Auth",
    "",
    "Confirm signup (and Magic Link) and Change email address are not Supabase's templates: each Supabase project calls the site's Send Email hook (Authentication › Hooks, `https://<site>/api/hub/auth-mail`, its secret `SUPABASE_AUTH_HOOK_SECRET`), which sends `confirm-signup` and `change-email` above in the member's language.",
    "",
  ].join("\n")
}

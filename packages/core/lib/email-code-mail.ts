import { EMAIL_CODE_TTL_SECONDS } from "@pbgo/accounts"
import { greeting, mailCode, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail that holds the code a member types to add this address to their account (docs/accounts.md, "Adding an address"). Pure, so that the words are tested; the site's name, contact address and origin come from the app
// (`apps/web/src/lib/email-code-mail.ts`), the frame from `mail-layout.ts`, and `server/mail.ts` sends it through Loops, whose template is written from the same words (`mail-templates.ts`).

/** Who it goes to, how they are greeted, and the six digits. */
export type EmailCodeMailInput = { to: string; name: string; code: string }

/** The variables of the template in Loops. */
export type EmailCodeMailVariables = { greeting: string; code: string }

export function emailCodeMailParts(site: Pick<MailSite, "siteName" | "contact" | "origin">, vars: EmailCodeMailVariables): MailFrame & { text: string } {
  const minutes = Math.round(EMAIL_CODE_TTL_SECONDS / 60)
  const lead = `Type this code in your ${site.siteName} settings to add this address and your password to your account. It works for ${minutes} minutes.`
  const notYou = "Did not ask for it? Ignore this e-mail: nothing changes without the code."
  return {
    subject: `${vars.code} is your ${site.siteName} code`,
    preheader: `It works for ${minutes} minutes.`,
    title: "Your code",
    body: [mailParagraph(vars.greeting), mailParagraph(lead), mailCode(vars.code), mailRule(), mailParagraph(notYou, { small: true, last: true })].join("\n                "),
    text: [vars.greeting, "", lead, "", vars.code, "", notYou, "", `Questions? Write to ${site.contact}.`].join("\n"),
  }
}

export function composeEmailCodeMail(site: MailSite, input: EmailCodeMailInput): MailMessage {
  const variables: EmailCodeMailVariables = { greeting: greeting(input.name), code: input.code }
  const parts = emailCodeMailParts(site, variables)
  return { to: input.to, template: "email-code", variables: { ...variables, greeting: plainVariable(variables.greeting) }, subject: parts.subject, text: parts.text, html: mailLayout(site, parts) }
}

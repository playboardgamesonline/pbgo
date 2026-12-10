import { EMAIL_CODE_TTL_SECONDS } from "@pbgo/accounts"
import { greeting, mailCode, mailLayout, mailParagraph, mailRule, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail that holds the code a member types to add this address to their account (docs/accounts.md, "Adding an address"). Pure, so that the words are tested; the site's name, contact address, sender and origin come from the app
// (`apps/web/src/lib/email-code-mail.ts`), the frame from `mail-layout.ts`, and `server/mail.ts` sends it.

/** Who it goes to, how they are greeted, and the six digits. */
export type EmailCodeMailInput = { to: string; name: string; code: string }

export function composeEmailCodeMail(site: MailSite, input: EmailCodeMailInput): MailMessage {
  const hello = greeting(input.name)
  const minutes = Math.round(EMAIL_CODE_TTL_SECONDS / 60)
  const subject = `${input.code} is your ${site.siteName} code`
  const lead = `Type this code in your ${site.siteName} settings to add this address and your password to your account. It works for ${minutes} minutes.`
  const notYou = "Did not ask for it? Ignore this e-mail: nothing changes without the code."
  const text = [hello, "", lead, "", input.code, "", notYou, "", `Questions? Write to ${site.contact}.`].join("\n")
  const html = mailLayout(site, {
    subject,
    preheader: `It works for ${minutes} minutes.`,
    title: "Your code",
    body: [mailParagraph(hello), mailParagraph(lead), mailCode(input.code), mailRule(), mailParagraph(notYou, { small: true, last: true })].join("\n                "),
  })
  return { from: site.from, to: input.to, subject, text, html, replyTo: site.contact }
}

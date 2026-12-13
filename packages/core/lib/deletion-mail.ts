import { greeting, mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"
import { ACCOUNT_DELETION_GRACE_DAYS } from "./retention"

// The e-mail that a member gets when they delete their account (PLT-36): it says the account is closed, gives the button that reopens it with the day it stops working, what is deleted for good after that and what stays, and what to do if it was
// not them. Pure, so that the words are tested; the site's own name, contact address and origin come from the app (`apps/web/src/lib/deletion-mail.ts`), the frame from `mail-layout.ts`, and `server/mail.ts` sends it through Loops, whose
// template is written from the same words (`deletionMailParts` with the template's variables: `mail-templates.ts`).

export { escapeHtml, type MailMessage } from "./mail-layout"

/** What the e-mail says of the site that sends it (`MailSite`). */
export type DeletionMailSite = MailSite

/** Who it goes to, how they are greeted, the link, whose token only this e-mail holds (`reopenLink` of `@pbgo/accounts`), and the day it works until, as the page says it (`deletionDate`: `16 November 2026`). */
export type DeletionMailInput = { to: string; name: string; link: string; until: string }

/** The variables of the template in Loops: the greeting, the link and the day. */
export type DeletionMailVariables = { greeting: string; link: string; until: string }

const days = (count: number) => `${count} day${count === 1 ? "" : "s"}`

/**
 * The e-mail of the link: short, one button. The plain-text part holds the link written out, for a client that shows no HTML; the page has the button alone, since a long address in the body is what a reader skips (and the button is a
 * plain link, which every client follows).
 */
export function deletionMailParts(site: Pick<MailSite, "siteName" | "contact" | "origin">, vars: DeletionMailVariables): MailFrame & { text: string } {
  const grace = days(ACCOUNT_DELETION_GRACE_DAYS)
  const subject = `Your ${site.siteName} account is closed`
  const closed = `You deleted your ${site.siteName} account. It is closed and you are signed out everywhere.`
  const chance = `Changed your mind? You have ${grace} to reopen it: the button works until ${vars.until}.`
  const after = "After that, your profile, your totals and your ranks are deleted for good. The games you played stay, without your name or your picture."
  const notYou = "Not you? Reopen your account, then change your password."

  const text = [vars.greeting, "", closed, "", `You have ${grace} to reopen it. This link works until ${vars.until}:`, "", vars.link, "", after, "", notYou, "", `Questions? Write to ${site.contact}.`].join("\n")
  const frame = {
    subject,
    preheader: `You have ${grace} to reopen it, until ${vars.until}.`,
    title: "Your account is closed",
    body: [mailParagraph(vars.greeting), mailParagraph(closed), mailParagraph(chance), mailButton("Reopen my account", vars.link), mailRule(), mailParagraph(after, { small: true }), mailParagraph(notYou, { small: true, last: true })].join("\n                "),
  }
  return { ...frame, text }
}

export function composeDeletionMail(site: DeletionMailSite, input: DeletionMailInput): MailMessage {
  const variables: DeletionMailVariables = { greeting: greeting(input.name), link: input.link, until: input.until }
  const parts = deletionMailParts(site, variables)
  return { to: input.to, template: "account-closed", variables: { ...variables, greeting: plainVariable(variables.greeting) }, subject: parts.subject, text: parts.text, html: mailLayout(site, parts) }
}

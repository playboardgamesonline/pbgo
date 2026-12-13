import { composeEmailCodeMail, type EmailCodeMailInput } from "@pbgo/core/lib/email-code-mail"
import { CONTACT, MAIL_FROM, SITE_NAME, SITE_URL } from "@/site"

/** The e-mail with the code that adds an address to an account that has none (Steam): the words are core's (`composeEmailCodeMail`, tested), the name, the contact address and the sender and the origin (where the logo is served from) are the site's. */
export const emailCodeMail = (input: EmailCodeMailInput) => composeEmailCodeMail({ siteName: SITE_NAME, contact: CONTACT, from: MAIL_FROM, origin: SITE_URL }, input)

import { composeDeletionMail, type DeletionMailInput } from "@pbgo/core/lib/deletion-mail"
import { CONTACT, MAIL_FROM, SITE_NAME, SITE_URL } from "@/site"

/** The e-mail that a member gets when they delete their account (PLT-36): the words are core's (`composeDeletionMail`, tested), the name, the contact address and the sender and the origin (where the logo is served from) are the site's. */
export const deletionMail = (input: DeletionMailInput) => composeDeletionMail({ siteName: SITE_NAME, contact: CONTACT, from: MAIL_FROM, origin: SITE_URL }, input)

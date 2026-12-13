import { mailButton, mailCode, mailParagraph, mailRule, type MailFrame, type MailSite } from "./mail-layout"

// The e-mails that Supabase Auth asks for (Authentication › Emails of each project), in the frame of the site's own e-mails (`mail-layout.ts`). Supabase sends them through the SMTP of Loops, which reads in the body of each of Supabase's
// templates a small JSON (`emails/supabase/`): the template of Loops to send and the values of its variables, Supabase's own placeholders (`{{ .Token }}`…), which Supabase fills first. The page itself is the template of Loops
// (`emails/loops/`), written from these words by `mail-templates.ts`: docs/accounts.md, "The e-mails".

/** The site, as the templates name it: the production origin, since a template is the same for every deployment. */
export type AuthTemplateSite = Pick<MailSite, "siteName" | "contact" | "origin">

/** Confirm signup: the six digits that the sign-up page asks for, and a link that carries the token hash to `/auth/confirm` (never `{{ .ConfirmationURL }}`, docs/accounts.md, "Setting it up", 6). */
export type ConfirmSignupVariables = { code: string; link: string }

export const confirmSignupParts = (site: AuthTemplateSite, vars: ConfirmSignupVariables): MailFrame => ({
  subject: `${vars.code} is your ${site.siteName} code`,
  preheader: "Type it on the page you signed up on.",
  title: "Confirm your e-mail address",
  body: [
    mailParagraph(`Type this code on the page you signed up on to finish creating your ${site.siteName} account.`),
    mailCode(vars.code),
    mailParagraph("Or confirm with a click:", { after: true }),
    mailButton("Confirm my address", vars.link),
    mailRule(),
    mailParagraph("Did not create an account? Ignore this e-mail: nothing happens without the code.", { small: true, last: true }),
  ].join("\n                "),
})

/** Change email address: the link that confirms the new address, through Supabase's own verify and `/auth/callback` (docs/accounts.md, "Settings"). */
export type ChangeEmailVariables = { email: string; newEmail: string; link: string }

export const changeEmailParts = (site: AuthTemplateSite, vars: ChangeEmailVariables): MailFrame => ({
  subject: `Confirm your new ${site.siteName} address`,
  preheader: "One click and your account uses it.",
  title: "Confirm your new address",
  body: [
    mailParagraph(`You asked to change the e-mail address of your account from ${vars.email} to ${vars.newEmail}. Confirm it here, in the browser you asked from.`),
    mailButton("Confirm my new address", vars.link),
    mailRule(),
    mailParagraph("Not you? Ignore this e-mail and change your password: the address stays as it is.", { small: true, last: true }),
  ].join("\n                "),
})

/** What Supabase gives each variable: its own placeholders. The sign-up's link carries the token hash to the site's `/auth/confirm`. */
export const SUPABASE_CONFIRM_SIGNUP: ConfirmSignupVariables = {
  code: "{{ .Token }}",
  link: "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}",
}
export const SUPABASE_CHANGE_EMAIL: ChangeEmailVariables = { email: "{{ .Email }}", newEmail: "{{ .NewEmail }}", link: "{{ .ConfirmationURL }}" }

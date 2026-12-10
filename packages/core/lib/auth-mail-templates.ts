import { mailButton, mailCode, mailLayout, mailParagraph, mailRule, type MailSite } from "./mail-layout"

// The templates of the e-mails that Supabase Auth writes itself (Authentication › Emails › Templates of each project), in the frame of the site's own e-mails (`mail-layout.ts`). They hold Supabase's placeholders (`{{ .Token }}`…), which
// Supabase fills when it sends one. Their HTML is kept in `supabase/templates/` (a test checks that the files are what this module writes), and the owner pastes each file and its subject into the dashboard: docs/accounts.md, "The e-mails".

/** The site, as the templates name it: the production origin, since a template is the same for every deployment that the project serves. */
export type AuthTemplateSite = Pick<MailSite, "siteName" | "contact" | "origin">

export type AuthTemplate = { file: string; name: string; subject: string; html: string }

/** Confirm signup: the six digits that the sign-up page asks for, and a link that carries the token hash to `/auth/confirm` (never `{{ .ConfirmationURL }}`, docs/accounts.md, "Setting it up", 6). */
const confirmSignup = (site: AuthTemplateSite): AuthTemplate => {
  const subject = `{{ .Token }} is your ${site.siteName} code`
  return {
    file: "confirm-signup.html",
    name: "Confirm signup",
    subject,
    html: mailLayout(
      { ...site, from: "" },
      {
        subject,
        preheader: "Type it on the page you signed up on.",
        title: "Confirm your e-mail address",
        body: [
          mailParagraph(`Type this code on the page you signed up on to finish creating your ${site.siteName} account.`),
          mailCode("{{ .Token }}"),
          mailParagraph("Or confirm with a click:", { after: true }),
          mailButton("Confirm my address", "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}"),
          mailRule(),
          mailParagraph("Did not create an account? Ignore this e-mail: nothing happens without the code.", { small: true, last: true }),
        ].join("\n                "),
      },
    ),
  }
}

/** Change email address: the link that confirms the new address, through Supabase's own verify and `/auth/callback` (docs/accounts.md, "Settings"). */
const changeEmail = (site: AuthTemplateSite): AuthTemplate => {
  const subject = `Confirm your new ${site.siteName} address`
  return {
    file: "change-email.html",
    name: "Change email address",
    subject,
    html: mailLayout(
      { ...site, from: "" },
      {
        subject,
        preheader: "One click and your account uses it.",
        title: "Confirm your new address",
        body: [
          mailParagraph("You asked to change the e-mail address of your account from {{ .Email }} to {{ .NewEmail }}. Confirm it here, in the browser you asked from."),
          mailButton("Confirm my new address", "{{ .ConfirmationURL }}"),
          mailRule(),
          mailParagraph("Not you? Ignore this e-mail and change your password: the address stays as it is.", { small: true, last: true }),
        ].join("\n                "),
      },
    ),
  }
}

/** Every template of Supabase Auth that the site writes. */
export const authMailTemplates = (site: AuthTemplateSite): AuthTemplate[] => [confirmSignup(site), changeEmail(site)]

/** The subjects, one line per template, for the dashboard's Subject field (`supabase/templates/subjects.md`). */
export const authTemplateSubjects = (templates: AuthTemplate[]) =>
  ["# Subjects of the Supabase Auth templates", "", ...templates.map((template) => `- ${template.name} (\`${template.file}\`): \`${template.subject}\``), ""].join("\n")

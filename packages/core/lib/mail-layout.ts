// The one frame of every e-mail the site sends (the ones our code asks for, `deletion-mail.ts` and `email-code-mail.ts`, and the ones Supabase Auth asks for, `auth-mail-templates.ts`), all sent by Loops from templates that this code writes
// (`mail-templates.ts`, `emails/`): the platform's look written out for a mail client,
// which knows none of the site's tokens. The page's black, the logo, one card of the platform's grey with a hairline, the title in Geist (or the reader's system face: a mail client loads no font, and we ask no third party for one), the
// text in the secondary grey, a white button with black letters (the platform's primary), and a quiet foot. No shadow, no picture but the logo, tables for the clients that read no CSS layout.

/** The templates of the site's e-mails, as Loops holds them (`mail-templates.ts`). */
export type MailTemplateName = "account-closed" | "email-code" | "game-launch" | "confirm-signup" | "change-email"

/**
 * An e-mail, ready to be sent: the template Loops sends and the values of its variables (`variables`), and the same e-mail written out here (`subject`, `text`, `html`), which the tests read and a development server with no key prints. Loops
 * sends its own copy of the template, which `emails/loops/` holds: the words are written once, here.
 */
export type MailMessage = { to: string; template: MailTemplateName; variables: Record<string, string>; subject: string; text: string; html: string }

/** What an e-mail says of the site that sends it. `from` is the sender, `Name <address>`, on the domain Loops verified (set on each template in Loops); `origin` is the site's public address, where the logo is served from and where the foot leads. */
export type MailSite = { siteName: string; contact: string; from: string; origin: string }

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }

/** Text for the inside of an HTML element or of a quoted attribute. */
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (character) => entities[character]!)

/** The platform's colours, as a mail client needs them: the hex of the tokens of `platform.css` (neutral ramp, oklch, worked out once). */
export const MAIL_COLORS = {
  page: "#060606", // --background (neutral-950)
  card: "#0c0c0c", // --card
  raised: "#171717", // --card-bar
  line: "#242424", // --border (white 10%) over the card
  text: "#fafafa", // --foreground
  muted: "#a1a1a1", // --muted-foreground
  faint: "#737373", // neutral-500, the fine print
} as const

const FONT = "Geist,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

/** The address of the logo, a PNG (a mail client shows no SVG): `/api/hub/mail-logo` of the site. */
export const mailLogo = (origin: string) => `${origin.replace(/\/+$/, "")}/api/hub/mail-logo`

/** How the member is greeted: their username with an @, as the others read it (`Hi @Alex,`; 20 characters at most, a leading @ not doubled), else nothing. */
export const greeting = (username: string) => {
  const trimmed = Array.from(username.trim().replace(/^@+/, "")).slice(0, 20).join("")
  return trimmed ? `Hi @${trimmed},` : "Hi,"
}

/**
 * A value as a variable of a template of Loops, which may or may not escape it in the page: a name (which comes from a provider or from the member) loses the characters that are markup, so that it reads the same either way and can never be
 * markup. Codes, links and days are ours and go as they are.
 */
export const plainVariable = (text: string) => text.replace(/[<>&"']/g, "")

/** A paragraph of the body, from text (escaped here). `small` is the fine print under a line, `after` a line that follows a block (a code) and leads to the button under it. */
export const mailParagraph = (text: string, { small = false, last = false, after = false } = {}) =>
  `<p style="margin:${after ? 24 : 0}px 0 ${last ? 0 : small ? 12 : after ? 4 : 16}px;font-size:${small ? 13 : 15}px;line-height:${small ? 20 : 24}px;color:${small ? MAIL_COLORS.faint : MAIL_COLORS.muted}">${escapeHtml(text)}</p>`

/** The one action of an e-mail: the platform's primary button, white with black letters. `href` is escaped here; it may be a template's placeholder. */
export const mailButton = (label: string, href: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0"><tr><td style="border-radius:12px;background:${MAIL_COLORS.text}"><a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 22px;border-radius:12px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${MAIL_COLORS.page};text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`

/** A code to type: large, spaced, on the raised grey. */
export const mailCode = (code: string) =>
  `<div style="margin:8px 0 0;padding:18px 0;border-radius:12px;background:${MAIL_COLORS.raised};text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:32px;line-height:36px;font-weight:600;letter-spacing:10px;color:${MAIL_COLORS.text}">${escapeHtml(code)}</div>`

/** The hairline between the main part of the card and its fine print. */
export const mailRule = () => `<div style="height:1px;margin:32px 0 24px;background:${MAIL_COLORS.line};line-height:1px;font-size:1px">&nbsp;</div>`

export type MailFrame = {
  /** The subject, the title of the page. */
  subject: string
  /** The line a mailbox shows after the subject, in the list: never seen in the e-mail itself. */
  preheader: string
  /** The heading of the card. */
  title: string
  /** The inside of the card under the title, already HTML (made with the helpers above). */
  body: string
}

/** The page of an e-mail under its head: the logo, the card with its title and body, and the foot (the contact address and the site). */
function mailPage(site: Pick<MailSite, "siteName" | "contact" | "origin">, frame: Omit<MailFrame, "subject" | "preheader">): string {
  const { page, card, line, text, faint } = MAIL_COLORS
  const home = site.origin.replace(/\/+$/, "")
  const host = home.replace(/^https?:\/\//, "")
  const contact = escapeHtml(site.contact)
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${page}">
      <tr>
        <td align="center" style="padding:40px 16px 48px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;font-family:${FONT}">
            <tr>
              <td style="padding:0 0 24px"><a href="${escapeHtml(home)}"><img src="${escapeHtml(mailLogo(home))}" width="40" height="40" alt="${escapeHtml(site.siteName)}" style="display:block;border:0;border-radius:10px"></a></td>
            </tr>
            <tr>
              <td style="padding:40px 32px;background:${card};border:1px solid ${line};border-radius:20px">
                <h1 style="margin:0 0 16px;font-family:${FONT};font-size:24px;line-height:30px;font-weight:600;letter-spacing:-0.4px;color:${text}">${escapeHtml(frame.title)}</h1>
                ${frame.body}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 4px 0;font-size:12px;line-height:18px;color:${faint}">
                Questions? Write to <a href="mailto:${contact}" style="color:${faint};text-decoration:underline">${contact}</a>.<br>
                <a href="${escapeHtml(home)}" style="color:${faint};text-decoration:none">${escapeHtml(site.siteName)} · ${escapeHtml(host)}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`
}

/** The whole page of an e-mail, as a mail client reads it. */
export function mailLayout(site: Pick<MailSite, "siteName" | "contact" | "origin">, frame: MailFrame): string {
  const { page } = MAIL_COLORS
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${escapeHtml(frame.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:${page};-webkit-text-size-adjust:100%">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${page}">${escapeHtml(frame.preheader)}</div>
    ${mailPage(site, frame)}
  </body>
</html>`
}

/**
 * The same page as a template of Loops, which takes MJML (the `index.mjml` of a ZIP uploaded in its editor, "Code"): the page itself in one `mj-raw`, so that it is the very HTML of `mailLayout`, and the preheader as MJML's `mj-preview`. The
 * subject is not in it: Loops takes it in the template's own field (`emails/README.md`).
 */
export function mailMjml(site: Pick<MailSite, "siteName" | "contact" | "origin">, frame: MailFrame): string {
  return `<mjml lang="en">
  <mj-head>
    <mj-title>${escapeHtml(frame.subject)}</mj-title>
    <mj-preview>${escapeHtml(frame.preheader)}</mj-preview>
    <mj-raw><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></mj-raw>
  </mj-head>
  <mj-body background-color="${MAIL_COLORS.page}">
    <mj-raw>
    ${mailPage(site, frame)}
    </mj-raw>
  </mj-body>
</mjml>
`
}

import loopsAssets from "./loops-assets.json"
// The one frame of every e-mail the site sends (the ones our code asks for, `deletion-mail.ts` and `email-code-mail.ts`, and the ones Supabase Auth asks for, `auth-mail-templates.ts`), all sent by Loops from templates that this code writes
// (`mail-templates.ts`, `emails/`): the platform's look written out for a mail client,
// which knows none of the site's tokens. The page's black, the logo, one card of the platform's grey with a hairline, the title in Geist (or the reader's system face: a mail client loads no font, and we ask no third party for one), the
// text in the secondary grey, a white button with black letters (the platform's primary), and a quiet foot. No shadow, no picture but the logo, tables for the clients that read no CSS layout.

/** The templates of the site's e-mails, as Loops holds them (`mail-templates.ts`). */
export type MailTemplateName = "account-closed" | "email-code" | "game-launch" | "feedback-fixed" | "friend-request" | "terms-update" | "confirm-signup" | "change-email"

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

/**
 * One block of the body of an e-mail, written once and drawn twice: as the HTML of our frame (`mailLayout`, what the tests read and a development server prints) and as LMX, the markup that Loops' templates are written in (`mailLmx`).
 * A text, a link or a code may be a variable of the template (`{data.code}`).
 */
export type MailBlock =
  | { kind: "paragraph"; text: string; small?: boolean; last?: boolean; after?: boolean }
  | { kind: "button"; label: string; href: string }
  | { kind: "code"; code: string }
  | { kind: "rule" }

/** A paragraph of the body. `small` is the fine print under a line, `after` a line that follows a block (a code) and leads to the button under it. */
export const mailParagraph = (text: string, options: { small?: boolean; last?: boolean; after?: boolean } = {}): MailBlock => ({ kind: "paragraph", text, ...options })

/** The one action of an e-mail: the platform's primary button, white with black letters. */
export const mailButton = (label: string, href: string): MailBlock => ({ kind: "button", label, href })

/** A code to type: large, spaced, on the raised grey. */
export const mailCode = (code: string): MailBlock => ({ kind: "code", code })

/** The hairline between the main part of the card and its fine print. */
export const mailRule = (): MailBlock => ({ kind: "rule" })

/** A block as the HTML of the frame (the text, the link and the code escaped here). */
export function blockHtml(block: MailBlock): string {
  switch (block.kind) {
    case "paragraph": {
      const { small = false, last = false, after = false } = block
      return `<p style="margin:${after ? 24 : 0}px 0 ${last ? 0 : small ? 12 : after ? 4 : 16}px;font-size:${small ? 13 : 15}px;line-height:${small ? 20 : 24}px;color:${small ? MAIL_COLORS.faint : MAIL_COLORS.muted}">${escapeHtml(block.text)}</p>`
    }
    case "button":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0"><tr><td style="border-radius:12px;background:${MAIL_COLORS.text}"><a href="${escapeHtml(block.href)}" style="display:inline-block;padding:13px 22px;border-radius:12px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${MAIL_COLORS.page};text-decoration:none">${escapeHtml(block.label)}</a></td></tr></table>`
    case "code":
      return `<div style="margin:8px 0 0;padding:18px 0;border-radius:12px;background:${MAIL_COLORS.raised};text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:32px;line-height:36px;font-weight:600;letter-spacing:10px;color:${MAIL_COLORS.text}">${escapeHtml(block.code)}</div>`
    case "rule":
      return `<div style="height:1px;margin:32px 0 24px;background:${MAIL_COLORS.line};line-height:1px;font-size:1px">&nbsp;</div>`
  }
}

export type MailFrame = {
  /** The subject, the title of the page. */
  subject: string
  /** The line a mailbox shows after the subject, in the list: never seen in the e-mail itself. */
  preheader: string
  /** The heading of the card. */
  title: string
  /** The inside of the card under the title (made with the helpers above). */
  body: MailBlock[]
  /** The words of the foot before the contact address, for an e-mail in another language than English ("Questions? Write to"). */
  questions?: string
}

const QUESTIONS = "Questions? Write to"

/** The page of an e-mail under its head: the logo, the card with its title and body, and the foot (the contact address and the site). */
function mailPage(site: Pick<MailSite, "siteName" | "contact" | "origin">, frame: Omit<MailFrame, "subject" | "preheader">): string {
  const { page, card, line, text, faint } = MAIL_COLORS
  const questions = escapeHtml(frame.questions ?? QUESTIONS)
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
                ${frame.body.map(blockHtml).join("\n                ")}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 4px 0;font-size:12px;line-height:18px;color:${faint}">
                ${questions} <a href="mailto:${contact}" style="color:${faint};text-decoration:underline">${contact}</a>.<br>
                <a href="${escapeHtml(home)}" style="color:${faint};text-decoration:none">${escapeHtml(site.siteName)} · ${escapeHtml(host)}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`
}

/** The whole page of an e-mail, as a mail client reads it, in its language (written right to left in Arabic). */
export function mailLayout(site: Pick<MailSite, "siteName" | "contact" | "origin">, frame: MailFrame, language = "en"): string {
  const { page } = MAIL_COLORS
  return `<!doctype html>
<html lang="${escapeHtml(language)}"${language === "ar" ? ' dir="rtl"' : ""}>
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

/** Text for the inside of an LMX block (`&` and `<`), and for a quoted attribute (`&` and `"`). */
export const escapeLmx = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const lmxAttribute = (text: string): string => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;")

/** A block as LMX, the markup of Loops' templates (`.claude/skills/loops-lmx`): the same words, the platform's colours on Loops' own blocks. */
export function blockLmx(block: MailBlock): string {
  const { muted, faint, raised, text, page } = MAIL_COLORS
  switch (block.kind) {
    case "paragraph": {
      const { small = false, after = false } = block
      return `<Paragraph fontSize="${small ? 13 : 15}" lineHeight="${small ? 155 : 160}"${after ? ' paddingTop="16"' : ""}><Text textColor="${small ? faint : muted}">${escapeLmx(block.text)}</Text></Paragraph>`
    }
    case "button":
      return `<Button href="${lmxAttribute(block.href)}" notrack="true" bgColor="${text}" textColor="${page}" borderRadius="12" innerXPadding="22" innerYPadding="13" fontSize="15" align="left">${escapeLmx(block.label)}</Button>`
    case "code":
      return `<Paragraph fontSize="32" lineHeight="120" align="center" blockColor="${raised}" blockBorderRadius="12" paddingTop="18" paddingBottom="18"><Strong textColor="${text}">${escapeLmx(block.code)}</Strong></Paragraph>`
    case "rule":
      return `<Divider color="${MAIL_COLORS.line}" paddingTop="16" paddingBottom="8" />`
  }
}

/** The logo as Loops holds it: its images must be on its own CDN, so `pnpm mail:push` uploads `/api/hub/mail-logo` once and writes its address in `loops-assets.json`. */
export const LOOPS_ASSETS: { logo: string } = loopsAssets

/**
 * The same e-mail as the body of a template of Loops, in LMX (sent with `scripts/loops-templates.mjs`): the page's black around one card of the platform's grey with its hairline (Loops' body), the logo at the top of the card, the title, the
 * blocks and the foot. The subject and the preheader are fields of the template, not of the body (`mail-templates.ts`).
 */
export function mailLmx(site: Pick<MailSite, "siteName" | "contact" | "origin">, frame: Pick<MailFrame, "title" | "body" | "questions">, logo = LOOPS_ASSETS.logo || mailLogo(site.origin)): string {
  const { page, card, line, text, muted, faint } = MAIL_COLORS
  const home = site.origin.replace(/\/+$/, "")
  const host = home.replace(/^https?:\/\//, "")
  return [
    `<Style backgroundColor="${page}" bodyColor="${card}" borderColor="${line}" borderWidth="1" borderRadius="20" bodyXPadding="32" bodyYPadding="40" textBaseColor="${muted}" textBaseFontSize="15" textLinkColor="${faint}" heading1Color="${text}" heading1FontSize="24" dividerColor="${line}" buttonBodyColor="${text}" buttonTextColor="${page}" buttonBorderRadius="12" />`,
    `<Image src="${lmxAttribute(logo)}" href="${lmxAttribute(home)}" alt="${lmxAttribute(site.siteName)}" notrack="true" width="40" borderRadius="10" align="left" paddingBottom="16" />`,
    `<H1 fontSize="24" lineHeight="125"><Text textColor="${text}">${escapeLmx(frame.title)}</Text></H1>`,
    ...frame.body.map(blockLmx),
    `<Paragraph fontSize="12" lineHeight="150" paddingTop="24"><Text textColor="${faint}">${escapeLmx(frame.questions ?? QUESTIONS)} </Text><Link notrack="true" href="mailto:${lmxAttribute(site.contact)}">${escapeLmx(site.contact)}</Link><Text textColor="${faint}">.</Text><Br /><Link notrack="true" href="${lmxAttribute(home)}">${escapeLmx(`${site.siteName} · ${host}`)}</Link></Paragraph>`,
  ].join("\n") + "\n"
}

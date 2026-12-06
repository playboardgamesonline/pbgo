import { EMAIL_CODE_TTL_SECONDS } from "@pbgo/accounts"
import { escapeHtml, type DeletionMailSite, type MailMessage } from "./deletion-mail"

// The e-mail that holds the code a member types to add this address to their account (docs/accounts.md, "Adding an address"). Pure, so that the words are tested; the site's name, contact address and sender come from the app
// (`apps/web/src/lib/email-code-mail.ts`), and `server/mail.ts` sends it.

/** Who it goes to, how they are greeted, and the six digits. */
export type EmailCodeMailInput = { to: string; name: string; code: string }

export function composeEmailCodeMail(site: DeletionMailSite, input: EmailCodeMailInput): MailMessage {
  const trimmed = Array.from(input.name.trim()).slice(0, 20).join("")
  const hello = trimmed ? `Hi ${trimmed},` : "Hi,"
  const minutes = Math.round(EMAIL_CODE_TTL_SECONDS / 60)
  const subject = `${input.code} is your ${site.siteName} code`
  const lead = `Type this code in your ${site.siteName} settings to add this address and your password to your account. It works for ${minutes} minutes.`
  const notYou = "If you did not ask for it, you can ignore this e-mail: nothing changes without the code."
  const text = [hello, "", lead, "", input.code, "", notYou, "", `Questions? Write to ${site.contact}.`].join("\n")
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;line-height:1.5">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
      <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3">Your code</h1>
      <p style="margin:0 0 16px">${escapeHtml(hello)}</p>
      <p style="margin:0 0 24px">${escapeHtml(lead)}</p>
      <p style="margin:0 0 24px;font-size:32px;font-weight:700;letter-spacing:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">${escapeHtml(input.code)}</p>
      <p style="margin:0 0 16px;font-size:14px">${escapeHtml(notYou)}</p>
      <p style="margin:0;font-size:14px;color:#52525b">Questions? Write to <a href="mailto:${escapeHtml(site.contact)}" style="color:#52525b">${escapeHtml(site.contact)}</a>.</p>
    </div>
  </body>
</html>`
  return { from: site.from, to: input.to, subject, text, html, replyTo: site.contact }
}

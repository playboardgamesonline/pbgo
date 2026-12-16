import "server-only"
import type { MailMessage } from "../lib/mail-layout"
import { MAIL_TEMPLATE_IDS } from "../lib/mail-templates"

// Sending an e-mail from our own servers, through Loops' transactional API (PLT-36: the link that reopens an account its member deleted; the code that adds an address). Loops is also the SMTP of Supabase Auth, for the e-mails it asks for
// itself (the sign-up code, the change of address); this is the other way in, for ours. Loops holds the template (`lib/mail-templates.ts`, `emails/`): we send its id and the values of its variables. The key is `LOOPS_API_KEY` (made in
// Loops' dashboard, Settings › API; `pnpm setup-env` pushes it). docs/accounts.md, "The e-mails", and docs/legal.md, "Recipients".

const ENDPOINT = "https://app.loops.so/api/v1/transactional"
const TIMEOUT_MS = 10_000

/** What came of it: `sent` (Loops took it), `logged` (no key, or no template id, on a development server: the e-mail is printed in the terminal instead, link included), `unavailable` (the same on a deployment) or `failed` (Loops refused it, or did not answer). */
export type MailResult = "sent" | "logged" | "unavailable" | "failed"

type MailEnv = { LOOPS_API_KEY?: string; NODE_ENV?: string }

type TemplateIds = Record<MailMessage["template"], string>

/**
 * Whether an e-mail can leave, or be printed: a key and the id of each template asked for (every template by default), or a development server. A production build without them sends nothing, and the pages that need an e-mail say so. A route
 * names the templates it sends, so that a template that is new and not pushed to Loops yet (`pnpm mail:push`) stops nothing else.
 */
export function mailAvailable(env: MailEnv = process.env, ids: TemplateIds = MAIL_TEMPLATE_IDS, templates: readonly MailMessage["template"][] = Object.keys(ids) as MailMessage["template"][]): boolean {
  return (Boolean(env.LOOPS_API_KEY?.trim()) && templates.every((name) => (ids[name] ?? "").trim() !== "")) || env.NODE_ENV !== "production"
}

export type MailDeps = { fetcher?: typeof fetch; env?: MailEnv; log?: Pick<Console, "info" | "error">; ids?: TemplateIds }

/**
 * Sends the e-mail. It never says why it failed beyond the status Loops answered or the kind of error, and never logs an address or a word of the message in production: the only place a message is printed is a development server with no
 * key, which prints it so that the flow can be tried without sending anything.
 */
export async function sendMail(mail: MailMessage, { fetcher = fetch, env = process.env, log = console, ids = MAIL_TEMPLATE_IDS }: MailDeps = {}): Promise<MailResult> {
  const key = env.LOOPS_API_KEY?.trim()
  const id = ids[mail.template]?.trim()
  if (!key || !id) {
    if (env.NODE_ENV === "production") return "unavailable"
    const missing = !key ? "LOOPS_API_KEY is not set" : `the "${mail.template}" template has no id in Loops yet (MAIL_TEMPLATE_IDS)`
    log.info(`[mail] ${missing}: this e-mail is printed here instead of sent.\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`)
    return "logged"
  }
  try {
    const response = await fetcher(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "pbgo-web" },
      // Never `addToAudience`: an e-mail of the account makes nobody a contact of the newsletter
      body: JSON.stringify({ transactionalId: id, email: mail.to, dataVariables: mail.variables }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.ok) return "sent"
    log.error(`Mail refused: Loops answered ${response.status}`)
    return "failed"
  } catch (error) {
    log.error(`Mail not sent: ${error instanceof Error ? error.name : "unknown error"}`)
    return "failed"
  }
}

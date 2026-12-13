import "server-only"

// The contacts of Loops, the audience its campaigns go to (the newsletter): only a member who agreed to it is one (`server/newsletter.ts`), and a contact goes when its member takes it back for good, or deletes their account. Never an
// address of somebody who did not ask. The key is `LOOPS_API_KEY`, the one of `server/mail.ts`. docs/accounts.md, "The newsletter", and docs/legal.md, "Recipients".

const API = "https://app.loops.so/api/v1"
const TIMEOUT_MS = 10_000

export type LoopsEnv = { LOOPS_API_KEY?: string; NODE_ENV?: string }

export type LoopsDeps = { fetcher?: typeof fetch; env?: LoopsEnv; log?: Pick<Console, "info" | "error"> }

/** What came of a call: done, skipped (no key: a development server, or a deployment that has none yet, which the consent in our own table does not wait for) or failed (Loops refused it, or did not answer). */
export type LoopsResult = "done" | "skipped" | "failed"

async function call(path: string, method: "POST" | "PUT", body: unknown, { fetcher = fetch, env = process.env, log = console }: LoopsDeps): Promise<LoopsResult> {
  const key = env.LOOPS_API_KEY?.trim()
  if (!key) return "skipped"
  try {
    const response = await fetcher(API + path, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "pbgo-web" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    // A contact that is not there is no failure for a deletion: there is nothing left to delete
    if (response.ok || (path === "/contacts/delete" && response.status === 404)) return "done"
    log.error(`Loops refused ${path}: ${response.status}`)
    return "failed"
  } catch (error) {
    log.error(`Loops not reached (${path}): ${error instanceof Error ? error.name : "unknown error"}`)
    return "failed"
  }
}

/**
 * Puts a member on a mailing list of Loops, or takes them off it, making the contact if there is none (`PUT /v1/contacts/update`, an upsert). The contact is the member's id and address: no name, no other field. A list with no id yet
 * (`LOOPS_LISTS`) is skipped.
 */
export function setListMembership(contact: { userId: string; email: string }, listId: string, on: boolean, deps: LoopsDeps = {}): Promise<LoopsResult> {
  if (!listId) return Promise.resolve("skipped")
  return call("/contacts/update", "PUT", { userId: contact.userId, email: contact.email, ...(on ? { subscribed: true } : {}), mailingLists: { [listId]: on } }, deps)
}

/** Deletes the contact of a member from Loops, whatever lists it is on: when they delete their account, nothing of it stays there. */
export function deleteContact(userId: string, deps: LoopsDeps = {}): Promise<LoopsResult> {
  return call("/contacts/delete", "POST", { userId }, deps)
}

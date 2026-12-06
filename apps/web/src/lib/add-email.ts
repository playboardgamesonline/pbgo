import { addEmailMessage } from "@pbgo/accounts"

/** One step of adding an address to an account that has none (`POST /api/hub/account/email`): the fields, and the code for the second step. */
export type AddEmailRequest = { intent: "send" | "verify"; email: string; password: string; confirm: string; code?: string }

export type AddEmailResult = { ok: true } | { ok: false; code: string; message: string }

/** Sends one step and answers what came of it in the words a member reads (`ADD_EMAIL_MESSAGES`); nothing throws. */
export async function postAddEmail(body: AddEmailRequest): Promise<AddEmailResult> {
  try {
    const response = await fetch("/api/hub/account/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string }
    if (response.ok && data.ok) return { ok: true }
    const code = data.error ?? "SERVER_ERROR"
    return { ok: false, code, message: addEmailMessage(code) }
  } catch {
    return { ok: false, code: "NETWORK", message: "We could not reach the site. Check your connection and try again." }
  }
}

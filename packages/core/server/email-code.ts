import "server-only"
import { createHmac, randomInt, timingSafeEqual } from "node:crypto"
import { EMAIL_CODE_TTL_SECONDS } from "@pbgo/accounts"

// The code that proves a member reads the address they add to their account (`POST /api/hub/account/email`, docs/accounts.md, "Adding an address"). Nothing is written to the database before the code is right: what waits is a cookie of
// the browser that asked, `httpOnly`, that names the account, the address and the moment it stops working, signed with a key of the server over those and the code. The code itself is in the e-mail only: the cookie holds a signature, which
// says nothing of the code without the key. A new code replaces the cookie, so only the last code works. The tries are limited by the route's rate limit.

/** The cookie of the code that waits, sent back to the route alone. */
export const EMAIL_CODE_COOKIE = "pbgo_email_code"
export const EMAIL_CODE_COOKIE_PATH = "/api/hub/account/email"

/** Six random digits, the first one a zero as often as any other. */
export const newEmailCode = (): string => String(randomInt(0, 1_000_000)).padStart(6, "0")

/** The key that signs the cookie: one of its own, made from the server's secret key of Supabase, which no browser ever holds. Null when the server has none (then nothing can be added). */
function keyOf(env: Record<string, string | undefined>): Buffer | null {
  const secret = (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim()
  return secret ? createHmac("sha256", secret).update("pbgo:email-code:v1").digest() : null
}

const sign = (key: Buffer, user: string, email: string, expires: number, code: string) => createHmac("sha256", key).update(`${user}\0${email}\0${expires}\0${code}`).digest("base64url")

/** The value of the cookie for this code: the address in lower case, the second it stops working, and the signature. Null when the server has no key. */
export function pendingCode(user: string, email: string, code: string, { now = Date.now(), env = process.env }: { now?: number; env?: Record<string, string | undefined> } = {}): string | null {
  const key = keyOf(env)
  if (!key) return null
  const address = email.trim().toLowerCase()
  const expires = Math.floor(now / 1000) + EMAIL_CODE_TTL_SECONDS
  return `${Buffer.from(address).toString("base64url")}.${expires}.${sign(key, user, address, expires, code)}`
}

/** What a code typed against the cookie is worth: `ok` with the address it proves, `expired` (the right cookie, its time passed), or `wrong` (no cookie, another account's, another address, or another code). */
export type CodeCheck = { status: "ok"; email: string } | { status: "expired" } | { status: "wrong" }

export function checkPendingCode(cookie: string | undefined, user: string, code: string, { now = Date.now(), env = process.env }: { now?: number; env?: Record<string, string | undefined> } = {}): CodeCheck {
  const key = keyOf(env)
  const parts = cookie?.split(".")
  if (!key || parts?.length !== 3) return { status: "wrong" }
  const [encoded, seconds, signature] = parts as [string, string, string]
  const expires = Number(seconds)
  if (!/^[0-9]+$/.test(seconds) || !Number.isSafeInteger(expires)) return { status: "wrong" }
  const email = Buffer.from(encoded, "base64url").toString()
  const expected = Buffer.from(sign(key, user, email, expires, code))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { status: "wrong" }
  return expires * 1000 <= now ? { status: "expired" } : { status: "ok", email }
}

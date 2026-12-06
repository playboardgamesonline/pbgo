import { emailOf } from "./account"
import { checkPasswordChange, type PasswordProblems } from "./settings"
import { CODE_LENGTH } from "./signup"

// A member who came in with an external provider that gives no e-mail address (Steam) adds an address and a password to their account, so that they can sign in with them and delete their account themselves (PLT-36 needs an address
// to send the link that reopens it). The address is proven by a code sent there, and only then written on the account, confirmed, with the password, in one step (`POST /api/hub/account/email`, docs/accounts.md, "Adding an address").
// This is the pure part, which the window and the route both read.

/** How long the code sent to the new address works, in seconds: the time to open a mailbox and copy six digits. */
export const EMAIL_CODE_TTL_SECONDS = 10 * 60

/** The fields of the first step, judged: an address, a password with the sign-up's rules and the same password again. */
export type AddEmailProblems = PasswordProblems & { email?: string }

/** The first step of the window judged: the address and the password kept, or what is wrong with each field. */
export function checkAddEmail(fields: { email: string; password: string; confirm: string }): { ok: true; email: string } | { ok: false; problems: AddEmailProblems } {
  const problems: AddEmailProblems = {}
  if (fields.email.trim() === "") problems.email = "Enter your e-mail address."
  const email = emailOf(fields.email)
  if (!problems.email && email === null) problems.email = "That does not look like an e-mail address."
  const password = checkPasswordChange(fields.password, fields.confirm)
  if (!password.ok) Object.assign(problems, password.problems)
  if (email === null || Object.keys(problems).length > 0) return { ok: false, problems }
  return { ok: true, email }
}

/** A code as the member typed it: the six digits kept, spaces and dashes dropped, or null when it is not six digits. */
export function cleanEmailCode(text: unknown): string | null {
  if (typeof text !== "string") return null
  const digits = text.replace(/[\s-]/g, "")
  return new RegExp(`^[0-9]{${CODE_LENGTH}}$`).test(digits) ? digits : null
}

/** The sentence a member is told for each code the route refuses with: never the server's own words. */
export const ADD_EMAIL_MESSAGES: Record<string, string> = {
  NOT_SIGNED_IN: "You are signed out. Sign in again to add an e-mail address.",
  HAS_EMAIL: "Your account already has an e-mail address.",
  INVALID_EMAIL: "That does not look like an e-mail address.",
  INVALID_PASSWORD: "Choose a password of at least 8 characters.",
  MAIL_UNAVAILABLE: "Adding an e-mail address is not available right now. Try again later.",
  MAIL_FAILED: "We could not send the code. Check the address and try again in a few minutes.",
  CODE_WRONG: "That code is not the right one. Check the e-mail and try again.",
  CODE_EXPIRED: "This code has expired. Ask for a new one.",
  EMAIL_UNAVAILABLE: "We could not add this address. It may already belong to another account.",
  RATE_LIMITED: "Too many attempts. Wait a few minutes and try again.",
}

/** The sentence for a code, or a plain one for a code nobody planned. */
export function addEmailMessage(code: string | undefined): string {
  return (code && ADD_EMAIL_MESSAGES[code]) || "Something went wrong. Try again."
}

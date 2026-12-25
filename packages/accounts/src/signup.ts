// What the ways into an account share: the rules of a password and of a name, the code of an e-mail, and what each answer of Supabase Auth is told to a visitor in plain words. Pure, so that the forms, the calls to Supabase in
// `./client` and the tests all read it the same way (docs/accounts.md).

import { LANGUAGE_KEY, type PlatformLanguage } from "./language"

/** The shortest password. The project's own setting (Authentication › Providers › Email) is the owner's: the forms ask the same, so that the server has little to refuse that they let through. */
export const PASSWORD_MIN = 8

/** The longest password, in bytes: Supabase Auth hashes it with bcrypt, which reads 72 of them and no more. */
export const PASSWORD_MAX_BYTES = 72

/** The longest display name, in characters as a person counts them (an emoji is one): what a table copies of an account is 20 at most (`NICKNAME_MAX` of core), and it is what the others see. */
export const DISPLAY_NAME_MAX = 20

/** The digits of the code in the confirmation e-mail (`{{ .Token }}`: Supabase Auth's e-mail codes are six digits). */
export const CODE_LENGTH = 6

/** How long a visitor waits before asking for another code: Supabase Auth sends one confirmation e-mail a minute to an address. */
export const RESEND_SECONDS = 60

/** A display name as it is kept: no control character, one space between words, trimmed. */
export function cleanDisplayName(name: string): string {
  return name.replace(/\p{Cc}/gu, "").replace(/\s+/g, " ").trim()
}

/** The characters a name cannot hold: `#` tells a nickname from its tag ("Alex#0042") and `/` and `\` would break the address of a profile (`/player/Alex-0042`). The profiles table refuses them too (`clean_nickname`, migration 0015). */
export const NAME_FORBIDDEN_CHARACTERS = /[#/\\]/u

/** What a member is told of a name that holds one of them. */
export const NAME_FORBIDDEN_PROBLEM = "A name cannot contain #, / or \\."

/** The `data` an account made by a code by e-mail starts with, which Supabase Auth keeps in its `user_metadata`: the visitor's language (the account's from then on, and the one the e-mail is written in), and nothing at all when there is none. */
export function newAccountData(language: PlatformLanguage | null): Record<string, string> | undefined {
  return language ? { [LANGUAGE_KEY]: language } : undefined
}

/** The part of what went wrong that is read here. It is an `AuthError` of Supabase, or what the network layer threw, or anything: nothing is taken for granted. */
export type AuthFailure = { code?: string; status?: number; name?: string; reasons?: readonly string[] }

/** What an error says of itself, read safely: a thrown thing that is not an error says nothing. */
export function failureOf(error: unknown): AuthFailure {
  if (typeof error !== "object" || error === null) return {}
  const { code, status, name, reasons } = error as Record<string, unknown>
  return {
    ...(typeof code === "string" ? { code } : {}),
    ...(typeof status === "number" ? { status } : {}),
    ...(typeof name === "string" ? { name } : {}),
    ...(Array.isArray(reasons) ? { reasons: reasons.filter((reason): reason is string => typeof reason === "string") } : {}),
  }
}

/** The ways a call to Supabase Auth can fail, as far as a visitor is told apart: what to do next is what differs. */
export type FailureKind =
  /** The password does not meet the project's rules. */
  | "weak-password"
  /** The address cannot be used (a domain Supabase refuses, such as an example one). */
  | "invalid-email"
  /** The e-mail cannot go out: the sender refuses the address (the built-in one only reaches the team's), is down or timed out, or the server failed. */
  | "unavailable"
  /** Too many requests, from this address or this network. */
  | "rate-limit"
  /** Sign-ups are switched off in the project. */
  | "closed"
  /** The CAPTCHA the project asks for was not passed. */
  | "captcha"
  /** The address already has an account. Never told to the visitor (`resendOutcome`). */
  | "taken"
  /** The code is wrong or has expired: Supabase Auth says the same for both. */
  | "wrong-code"
  /** The browser could not reach the server. */
  | "network"
  | "other"

/** What the codes of Supabase Auth's errors mean here (https://supabase.com/docs/guides/auth/debugging/error-codes). */
const BY_CODE: Record<string, FailureKind> = {
  weak_password: "weak-password",
  email_address_invalid: "invalid-email",
  email_address_not_authorized: "unavailable",
  unexpected_failure: "unavailable",
  request_timeout: "unavailable",
  hook_timeout: "unavailable",
  hook_timeout_after_retry: "unavailable",
  over_email_send_rate_limit: "rate-limit",
  over_request_rate_limit: "rate-limit",
  signup_disabled: "closed",
  email_provider_disabled: "closed",
  captcha_failed: "captcha",
  user_already_exists: "taken",
  email_exists: "taken",
  otp_expired: "wrong-code",
}

/** Which way a failure went. Its code decides when it has one; a request that never reached the server (`AuthRetryableFetchError` with status 0) is the network's, and a server that answered with an error of its own is not the visitor's doing. */
export function failureKind(error: unknown): FailureKind {
  const { code, status, name } = failureOf(error)
  const known = code === undefined ? undefined : BY_CODE[code]
  if (known) return known
  if (name === "AuthRetryableFetchError" && (status === undefined || status === 0)) return "network"
  if (status !== undefined && status >= 500) return "unavailable"
  return "other"
}

/** What the visitor is told when a code cannot be sent, or not be checked, by what went wrong. */
const MESSAGES = {
  "invalid-email": "That e-mail address cannot be used. Check it, or use another one.",
  unavailable: "We could not send the e-mail. Try again in a few minutes.",
  "rate-limit": "Too many attempts. Wait a few minutes and try again.",
  closed: "Creating an account is not available right now. Try again later.",
  captcha: "We could not check that you are a person. Try again.",
  network: "We could not reach the server. Check your connection and try again.",
} as const satisfies Partial<Record<FailureKind, string>>

/** What a visitor is told when the code they typed does not work, by the error Supabase Auth answered with: wrong and expired are one answer, since it does not tell them apart. */
export function codeMessage(error: unknown): string {
  switch (failureKind(error)) {
    case "wrong-code":
      return "That code is wrong or has expired. Check it, or ask for a new one."
    case "rate-limit":
      return MESSAGES["rate-limit"]
    case "network":
      return MESSAGES.network
    default:
      return "That code did not work. Try again."
  }
}

/** What came of asking for a code: it is on its way, the visitor has to wait (and is told for how long), or it failed (and may try again at once). */
export type ResendOutcome = { status: "sent" } | { status: "wait"; message: string } | { status: "failed"; message: string }

/** `ResendOutcome` from the error Supabase Auth answered with (null when it answered none). It says the same for an address that has an account, and for one that has none. */
export function resendOutcome(error: unknown): ResendOutcome {
  if (error === null || error === undefined) return { status: "sent" }
  const kind = failureKind(error)
  switch (kind) {
    case "taken":
      return { status: "sent" }
    case "rate-limit":
      return { status: "wait", message: "Wait a minute before asking for another code." }
    case "unavailable":
    case "network":
    case "captcha":
    case "invalid-email":
    case "closed":
      return { status: "failed", message: MESSAGES[kind] }
    default:
      return { status: "failed", message: "We could not send the code. Try again." }
  }
}

/** The seconds left until `until` (a time in milliseconds), 0 when it has passed: what the button that asks for another code counts down. */
export function secondsLeft(until: number, now: number): number {
  return Math.max(0, Math.ceil((until - now) / 1000))
}

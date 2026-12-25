import { AuthApiError, AuthRetryableFetchError, AuthWeakPasswordError } from "@supabase/supabase-js"
import { describe, expect, it } from "vitest"
import {
  cleanDisplayName,
  codeMessage,
  failureKind,
  failureOf,
  newAccountData,
  resendOutcome,
  secondsLeft,
} from "./signup"

describe("cleanDisplayName", () => {
  it("drops control characters, trims and puts one space between words", () => {
    expect(cleanDisplayName("  Oré\u0000 \u0007Louvel  ")).toBe("Oré Louvel")
    expect(cleanDisplayName("a\n\n b")).toBe("a b")
    expect(cleanDisplayName("")).toBe("")
  })
})

describe("failureOf", () => {
  it("reads what an error of Supabase says of itself", () => {
    expect(failureOf(new AuthApiError("Too many", 429, "over_email_send_rate_limit"))).toEqual({ code: "over_email_send_rate_limit", status: 429, name: "AuthApiError" })
    expect(failureOf(new AuthWeakPasswordError("weak", 422, ["pwned", "length"]))).toMatchObject({ reasons: ["pwned", "length"], status: 422 })
  })

  it("reads nothing from what is not an error, and takes nothing for granted", () => {
    expect(failureOf(null)).toEqual({})
    expect(failureOf(undefined)).toEqual({})
    expect(failureOf("boom")).toEqual({})
    expect(failureOf({ code: 42, status: "500", name: {}, reasons: "pwned" })).toEqual({})
    expect(failureOf({ reasons: ["pwned", 3, null] })).toEqual({ reasons: ["pwned"] })
  })
})

describe("failureKind", () => {
  const api = (code: string, status = 400) => new AuthApiError("message", status, code)

  it.each([
    ["weak_password", "weak-password"],
    ["email_address_invalid", "invalid-email"],
    ["email_address_not_authorized", "unavailable"],
    ["unexpected_failure", "unavailable"],
    ["request_timeout", "unavailable"],
    ["hook_timeout", "unavailable"],
    ["over_email_send_rate_limit", "rate-limit"],
    ["over_request_rate_limit", "rate-limit"],
    ["signup_disabled", "closed"],
    ["email_provider_disabled", "closed"],
    ["captcha_failed", "captcha"],
    ["user_already_exists", "taken"],
    ["email_exists", "taken"],
    ["otp_expired", "wrong-code"],
    ["validation_failed", "other"],
    ["bad_json", "other"],
    ["a_code_nobody_has_heard_of", "other"],
  ])("takes %s for %s", (code, kind) => {
    expect(failureKind(api(code))).toBe(kind)
  })

  it("takes a request that never reached the server for the network's, and a server in trouble for the server's", () => {
    expect(failureKind(new AuthRetryableFetchError("Failed to fetch", 0))).toBe("network")
    expect(failureKind(new AuthRetryableFetchError("Service unavailable", 503))).toBe("unavailable")
    expect(failureKind(new AuthApiError("boom", 500, undefined))).toBe("unavailable")
  })

  it("takes anything else for another failure", () => {
    expect(failureKind(new Error("boom"))).toBe("other")
    expect(failureKind(undefined)).toBe("other")
    expect(failureKind(new AuthApiError("bad request", 400, undefined))).toBe("other")
  })
})

describe("codeMessage", () => {
  it("says a code that does not work is wrong or expired, since Supabase Auth does not tell the two apart", () => {
    expect(codeMessage(new AuthApiError("Token has expired or is invalid", 403, "otp_expired"))).toBe("That code is wrong or has expired. Check it, or ask for a new one.")
  })

  it("asks to wait when there were too many attempts, and says when the browser is offline", () => {
    expect(codeMessage(new AuthApiError("Too many", 429, "over_request_rate_limit"))).toBe("Too many attempts. Wait a few minutes and try again.")
    expect(codeMessage(new AuthRetryableFetchError("Failed to fetch", 0))).toBe("We could not reach the server. Check your connection and try again.")
  })

  it("says that it did not work for anything else", () => {
    expect(codeMessage(new AuthApiError("boom", 500, "unexpected_failure"))).toBe("That code did not work. Try again.")
    expect(codeMessage(new Error("boom"))).toBe("That code did not work. Try again.")
  })
})

describe("resendOutcome", () => {
  it("is sent when Supabase answered no error", () => {
    expect(resendOutcome(null)).toEqual({ status: "sent" })
  })

  it("reveals nothing of an address that has an account either: it is sent too", () => {
    expect(resendOutcome(new AuthApiError("User already registered", 422, "user_already_exists"))).toEqual({ status: "sent" })
    expect(resendOutcome(new AuthApiError("Email address already exists", 422, "email_exists"))).toEqual({ status: "sent" })
  })

  it("makes the visitor wait when an e-mail went out a minute ago, and tells them so", () => {
    expect(resendOutcome(new AuthApiError("For security purposes, you can only request this after 49 seconds", 429, "over_email_send_rate_limit"))).toEqual({
      status: "wait",
      message: "Wait a minute before asking for another code.",
    })
  })

  it("lets the visitor try again at once when it failed for another reason", () => {
    expect(resendOutcome(new AuthApiError("boom", 500, "unexpected_failure"))).toEqual({ status: "failed", message: "We could not send the e-mail. Try again in a few minutes." })
    expect(resendOutcome(new AuthRetryableFetchError("Failed to fetch", 0))).toEqual({ status: "failed", message: "We could not reach the server. Check your connection and try again." })
    expect(resendOutcome(new AuthApiError("captcha", 400, "captcha_failed"))).toEqual({ status: "failed", message: "We could not check that you are a person. Try again." })
    expect(resendOutcome(new Error("boom"))).toEqual({ status: "failed", message: "We could not send the code. Try again." })
  })
})

describe("the first code of an address", () => {
  it("says when the address cannot be used, and when sign-ups are closed", () => {
    expect(resendOutcome(new AuthApiError("message", 400, "email_address_invalid"))).toEqual({ status: "failed", message: "That e-mail address cannot be used. Check it, or use another one." })
    expect(resendOutcome(new AuthApiError("message", 422, "signup_disabled"))).toEqual({ status: "failed", message: "Creating an account is not available right now. Try again later." })
  })

  it("starts the account with the language of the visitor, or with nothing", () => {
    expect(newAccountData("fr")).toEqual({ pbgo_locale: "fr" })
    expect(newAccountData(null)).toBeUndefined()
  })
})

describe("secondsLeft", () => {
  it("counts the seconds until a time, rounded up, and stops at 0", () => {
    expect(secondsLeft(61_000, 1_000)).toBe(60)
    expect(secondsLeft(61_000, 1_001)).toBe(60)
    expect(secondsLeft(61_000, 60_999)).toBe(1)
    expect(secondsLeft(61_000, 61_000)).toBe(0)
    expect(secondsLeft(61_000, 90_000)).toBe(0)
  })
})

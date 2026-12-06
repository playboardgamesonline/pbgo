import { describe, expect, it } from "vitest"
import { ADD_EMAIL_MESSAGES, addEmailMessage, checkAddEmail, cleanEmailCode } from "./add-email"

describe("the fields of the window that adds an address", () => {
  it("keeps the address and judges the password as the sign-up does", () => {
    expect(checkAddEmail({ email: "  ore@example.com ", password: "correct horse", confirm: "correct horse" })).toEqual({ ok: true, email: "ore@example.com" })
  })

  it("says what is wrong with each field", () => {
    expect(checkAddEmail({ email: "", password: "", confirm: "" })).toEqual({ ok: false, problems: { email: "Enter your e-mail address.", password: "Choose a password." } })
    expect(checkAddEmail({ email: "ore@", password: "short", confirm: "short" })).toEqual({ ok: false, problems: { email: "That does not look like an e-mail address.", password: "Use at least 8 characters." } })
    expect(checkAddEmail({ email: "ore@example.com", password: "correct horse", confirm: "correct house" })).toEqual({ ok: false, problems: { confirm: "The two passwords are not the same." } })
  })
})

describe("a code as typed", () => {
  it("is six digits, spaces and dashes left out", () => {
    expect(cleanEmailCode("012345")).toBe("012345")
    expect(cleanEmailCode(" 012 345 ")).toBe("012345")
    expect(cleanEmailCode("012-345")).toBe("012345")
  })

  it("is nothing else", () => {
    for (const value of ["12345", "1234567", "12345a", "", null, 123456, undefined]) expect(cleanEmailCode(value), String(value)).toBeNull()
  })
})

describe("the words of a refusal", () => {
  it("has a sentence for each code and a plain one for any other", () => {
    for (const code of Object.keys(ADD_EMAIL_MESSAGES)) expect(addEmailMessage(code)).toBe(ADD_EMAIL_MESSAGES[code])
    expect(addEmailMessage("SOMETHING_ELSE")).toBe("Something went wrong. Try again.")
    expect(addEmailMessage(undefined)).toBe("Something went wrong. Try again.")
  })
})

import { describe, expect, it } from "vitest"
import { BIO_LINE_BREAKS_MAX, BIO_MAX, DISPLAY_NAME_MAX, checkBio, checkNickname, checkTag } from "@pbgo/accounts"
import { EDIT_PROFILE_TEXTS, profileProblem } from "./edit-profile"

const said = (checked: { ok: boolean; problem?: string }) => profileProblem(checked.problem ?? "", EDIT_PROFILE_TEXTS.fr)

describe("profileProblem", () => {
  it("says in the page's language what each check says in English", () => {
    const t = EDIT_PROFILE_TEXTS.fr
    expect(said(checkNickname(" "))).toBe(t.nameEmpty)
    expect(said(checkNickname("x".repeat(DISPLAY_NAME_MAX + 5)))).toBe(t.charactersMax(DISPLAY_NAME_MAX))
    expect(said(checkNickname("no/slash"))).toBe(t.nameForbidden)
    expect(said(checkTag(""))).toBe(t.tagEmpty)
    expect(said(checkTag("12a"))).toBe(t.tagDigits)
    expect(said(checkTag("0000"))).toBe(t.tagMin)
    expect(said(checkBio("x".repeat(BIO_MAX + 2)))).toBe(t.charactersMax(BIO_MAX))
    expect(said(checkBio(`x${"\n".repeat(BIO_LINE_BREAKS_MAX + 3)}x`))).toBe(t.lineBreaksMax(BIO_LINE_BREAKS_MAX))
  })

  it("keeps the English of the checks on the English page", () => {
    for (const checked of [checkNickname(""), checkNickname("a#"), checkTag(""), checkTag("x"), checkTag("0")]) {
      const problem = (checked as { problem: string }).problem
      expect(profileProblem(problem, EDIT_PROFILE_TEXTS.en)).toBe(problem)
    }
  })

  it("leaves a sentence it does not know as it is", () => {
    expect(profileProblem("Something else.", EDIT_PROFILE_TEXTS.fr)).toBe("Something else.")
  })
})

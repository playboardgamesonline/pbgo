// The version of the Terms of Use in force, and who is asked to accept it. Pure: the table is `server/terms.ts`, the window is the hub's (`TermsUpdate`). docs/accounts.md, "New terms".

/** The version members are asked to accept: the day the terms changed in a way that matters to them. A typo or a clearer sentence keeps it; a new one asks every member again. */
export const TERMS_VERSION = "2026-12-28"

/** When the window starts to ask (10:00 in Paris), the hour of the e-mail that announces it. An account made after it accepted this version at sign-up. */
export const TERMS_FROM = "2026-12-28T09:00:00Z"

/** When the version applies, two weeks later: until then a member may answer later, from then on the hub waits for the answer. */
export const TERMS_REQUIRED_FROM = "2027-01-11T09:00:00Z"

/** `due`: the member is asked to accept. `required`: they cannot put it off any more. */
export type TermsAsk = { due: boolean; required: boolean }

/** What a member is asked now. An account with no known date is asked, since nothing says it saw this version. */
export function termsAsk(member: { createdAt: string | null; accepted: boolean }, now: number): TermsAsk {
  const madeAfter = member.createdAt !== null && Date.parse(member.createdAt) >= Date.parse(TERMS_FROM)
  const due = !member.accepted && !madeAfter && now >= Date.parse(TERMS_FROM)
  return { due, required: due && now >= Date.parse(TERMS_REQUIRED_FROM) }
}

/** How long "Later" holds on a device. */
export const TERMS_LATER_MS = 24 * 60 * 60_000

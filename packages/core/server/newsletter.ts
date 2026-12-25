import "server-only"
import { NEWSLETTER_AT_SIGNUP_KEY } from "@pbgo/accounts"
import { LANGUAGE_KEY } from "@pbgo/accounts/language"
import { consentIn, NEWSLETTER_CONSENTS } from "../lib/consents"
import { LOOPS_LISTS, type NewsletterSource } from "../lib/newsletter"
import { deleteContact, setListMembership, type LoopsDeps } from "./loops-contacts"
import { supabaseAdmin } from "./supabase"

// The newsletter of a member: their consent, kept where only the server reads it (`marketing_consents`, migration 0031), and their place on the "Newsletter" mailing list of Loops, which the campaigns are sent to. The table is the truth:
// Loops follows it (a member who agrees is put on the list, one who takes it back is taken off), and tells us through its webhook when a member unsubscribes from the foot of a newsletter (`withdrawNewsletter(…, "email")`).

export type NewsletterState = { on: boolean; since: string | null }

/** Whether the member gets the newsletter, and since when. */
export async function readNewsletter(userId: string): Promise<NewsletterState> {
  const { data, error } = await supabaseAdmin().from("marketing_consents").select("consented_at, withdrawn_at").eq("user_id", userId).maybeSingle()
  if (error) throw error
  if (!data || data.withdrawn_at) return { on: false, since: null }
  return { on: true, since: String(data.consented_at) }
}

/** The member agrees: the consent is written (a new one, whatever came before), then they are put on the list of Loops. A member who gets it already is left as they are. */
export async function subscribeNewsletter(member: { userId: string; email: string }, source: NewsletterSource, consentText: string, deps?: LoopsDeps): Promise<void> {
  const current = await readNewsletter(member.userId)
  if (!current.on) {
    const { error } = await supabaseAdmin()
      .from("marketing_consents")
      .upsert({ user_id: member.userId, consented_at: new Date().toISOString(), source, consent_text: consentText, withdrawn_at: null, withdrawn_from: null }, { onConflict: "user_id" })
    if (error) throw error
  }
  await setListMembership(member, LOOPS_LISTS.newsletter, true, deps)
}

/**
 * The member takes it back: from the settings, from the link at the foot of a newsletter (Loops' webhook), or with their account. The row stays, with the day and the way (the proof of the consent and of its withdrawal), and the member is taken
 * off the list of Loops unless Loops is the one that told us.
 */
export async function withdrawNewsletter(member: { userId: string; email?: string | null }, from: "settings" | "email" | "account", deps?: LoopsDeps): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("marketing_consents")
    .update({ withdrawn_at: new Date().toISOString(), withdrawn_from: from })
    .eq("user_id", member.userId)
    .is("withdrawn_at", null)
  if (error) throw error
  if (from === "settings" && member.email) await setListMembership({ userId: member.userId, email: member.email }, LOOPS_LISTS.newsletter, false, deps)
}

/** An account that is deleted takes its contact of Loops with it (the row of the table goes with the account, `on delete cascade`). */
export const forgetNewsletterContact = (userId: string, deps?: LoopsDeps) => deleteContact(userId, deps)

/**
 * The box of the sign-up, once the address is confirmed: an account whose metadata says it was ticked (`NEWSLETTER_AT_SIGNUP_KEY`) gets the newsletter, with the consent of the sign-up and the day it was ticked, and the key is taken off so that
 * it is claimed once. Called by the link of the confirmation e-mail (`/auth/confirm`) and by the code of the sign-up (`POST /api/hub/newsletter`, `source: "signup"`). True when it subscribed the member.
 */
export async function claimSignupNewsletter(userId: string, deps?: LoopsDeps): Promise<boolean> {
  const admin = supabaseAdmin().auth.admin
  const { data, error } = await admin.getUserById(userId)
  if (error || !data.user) return false
  const user = data.user
  const ticked = (user.user_metadata as Record<string, unknown> | undefined)?.[NEWSLETTER_AT_SIGNUP_KEY]
  if (typeof ticked !== "string" || !user.email || !user.email_confirmed_at) return false
  // The words of the box were in the language of the sign-up page, which the account keeps as its own
  const consentText = consentIn(NEWSLETTER_CONSENTS, (user.user_metadata as Record<string, unknown>)[LANGUAGE_KEY])
  await subscribeNewsletter({ userId, email: user.email }, "signup", consentText, deps)
  await admin.updateUserById(userId, { user_metadata: { [NEWSLETTER_AT_SIGNUP_KEY]: null } })
  return true
}

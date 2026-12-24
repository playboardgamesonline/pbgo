import "server-only"
import { TERMS_VERSION } from "../lib/terms"
import { supabaseAdmin } from "./supabase"

// The versions of the Terms of Use a member accepted (`terms_acceptances`, migration 0038), kept where only the server reads them.

/** Whether the member accepted the version in force. */
export async function hasAcceptedTerms(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin().from("terms_acceptances").select("version").eq("user_id", userId).eq("version", TERMS_VERSION).maybeSingle()
  if (error) throw error
  return data !== null
}

/** The member accepts the version in force, read in `locale`. A second answer (another tab) leaves the first as it is. */
export async function acceptTerms(userId: string, locale: string): Promise<void> {
  const { error } = await supabaseAdmin().from("terms_acceptances").upsert({ user_id: userId, version: TERMS_VERSION, locale }, { onConflict: "user_id,version", ignoreDuplicates: true })
  if (error) throw error
}

/** Whether the member never answered about the newsletter: one who gets it, or who took it back, is not asked again. */
export async function newsletterUnanswered(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin().from("marketing_consents").select("user_id").eq("user_id", userId).maybeSingle()
  if (error) throw error
  return data === null
}

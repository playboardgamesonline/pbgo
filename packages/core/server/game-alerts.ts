import "server-only"
import { accountOf, languageOf, type PlatformLanguage } from "@pbgo/accounts"
import type { GameAlert, GameAlertSource } from "../lib/game-alerts"
import { supabaseAdmin } from "./supabase"

// The games a member asked to be told about by e-mail when they go live, kept where only the server reads and writes them (`game_alerts`, migration 0030). A row keeps the consent (when, where, the words agreed to), the day it was taken
// back (the row stays, as the proof of both) and the day the e-mail left, so that nobody gets it twice. The e-mail of a launch is sent by `scripts/launch-mail.ts`, on the owner's word.

/** The games the member asked for and has not taken back, the latest first. A game whose e-mail was sent is not listed: the request is done. */
export async function readGameAlerts(userId: string): Promise<GameAlert[]> {
  const { data, error } = await supabaseAdmin()
    .from("game_alerts")
    .select("game, consented_at")
    .eq("user_id", userId)
    .is("withdrawn_at", null)
    .is("notified_at", null)
    .order("consented_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map((row) => ({ game: String(row.game), since: String(row.consented_at) }))
}

/** Asks for the e-mail of a game: a new request, or one taken back that is made again (the consent is the new one). A request that waits already is left as it is. */
export async function requestGameAlert(userId: string, game: string, source: GameAlertSource, consentText: string): Promise<void> {
  const db = supabaseAdmin()
  const { data, error } = await db.from("game_alerts").select("withdrawn_at, notified_at").eq("user_id", userId).eq("game", game).maybeSingle()
  if (error) throw error
  if (data && data.withdrawn_at === null && data.notified_at === null) return
  const { error: written } = await db
    .from("game_alerts")
    .upsert({ user_id: userId, game, source, consent_text: consentText, consented_at: new Date().toISOString(), withdrawn_at: null, notified_at: null }, { onConflict: "user_id,game" })
  if (written) throw written
}

/** Takes the request back: the row stays, with the day it was withdrawn. Nothing happens when there is none. */
export async function withdrawGameAlert(userId: string, game: string): Promise<void> {
  const { error } = await supabaseAdmin().from("game_alerts").update({ withdrawn_at: new Date().toISOString() }).eq("user_id", userId).eq("game", game).is("withdrawn_at", null)
  if (error) throw error
}

/** The requests of a game: how many wait for its e-mail, and how many were sent it. Taken back ones are neither. */
export async function launchMailCounts(game: string): Promise<{ waiting: number; sent: number }> {
  const db = supabaseAdmin()
  const [waiting, sent] = await Promise.all([
    db.from("game_alerts").select("user_id", { count: "exact", head: true }).eq("game", game).is("withdrawn_at", null).is("notified_at", null),
    db.from("game_alerts").select("user_id", { count: "exact", head: true }).eq("game", game).not("notified_at", "is", null),
  ])
  if (waiting.error) throw waiting.error
  if (sent.error) throw sent.error
  return { waiting: waiting.count ?? 0, sent: sent.count ?? 0 }
}

/** What a member is written to: their address and how they are greeted. Null for an account that cannot be: deleted, closed (banned until it is reopened or deleted), or with no confirmed address (Steam's). */
export type LaunchRecipient = { email: string; name: string; language: PlatformLanguage | null }

/** What came of the sending: how many e-mails left, how many requests were skipped (an account that cannot be written to: its request is closed all the same) and how many failed (they wait for the next press). */
export type LaunchMailReport = { sent: number; skipped: number; failed: number }

export type LaunchMailDeps = {
  /** The member's address and greeting, or null when they cannot be written to. */
  recipient: (userId: string) => Promise<LaunchRecipient | null>
  /** Sends one e-mail to one member: true when it left (or was printed, on a development server). */
  send: (to: LaunchRecipient) => Promise<boolean>
  /** The most e-mails one press sends: the rest wait for the next. */
  limit?: number
}

/**
 * Sends the e-mail of a launch to the members who asked for the game and are still waiting for it, one by one, and marks each request as sent once its e-mail left, so that a second press never writes twice to anyone. A request whose
 * account cannot be written to is closed too (it is never going to be sent), one whose e-mail failed waits for the next press. The gamemaster presses the button; nothing sends it by itself.
 */
export async function sendLaunchMails(game: string, { recipient, send, limit = 500 }: LaunchMailDeps): Promise<LaunchMailReport> {
  const db = supabaseAdmin()
  const { data, error } = await db.from("game_alerts").select("user_id").eq("game", game).is("withdrawn_at", null).is("notified_at", null).order("consented_at").limit(limit)
  if (error) throw error
  const report: LaunchMailReport = { sent: 0, skipped: 0, failed: 0 }
  for (const row of data ?? []) {
    const userId = String(row.user_id)
    const to = await recipient(userId)
    const done = to ? await send(to) : true
    if (!done) {
      report.failed++
      continue
    }
    const { error: marked } = await db.from("game_alerts").update({ notified_at: new Date().toISOString() }).eq("user_id", userId).eq("game", game).is("notified_at", null)
    if (marked) throw marked
    if (to) report.sent++
    else report.skipped++
  }
  return report
}

/** The member as Supabase Auth has them: their confirmed address, unless the account is closed or gone. The greeting is the name their account goes by (`accountOf`). */
export async function launchRecipient(userId: string): Promise<LaunchRecipient | null> {
  const { data, error } = await supabaseAdmin().auth.admin.getUserById(userId)
  if (error || !data.user) return null
  const user = data.user
  if (!user.email || !user.email_confirmed_at) return null
  const banned = (user as { banned_until?: string | null }).banned_until
  if (banned && Date.parse(banned) > Date.now()) return null
  return { email: user.email, name: accountOf(user).nickname, language: languageOf(user) }
}

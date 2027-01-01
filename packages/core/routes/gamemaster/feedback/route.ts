import type { NamedGame } from "../../../lib/game-name"
import type { GamemasterRouteContext } from "../../../lib/binding"
import type { MailMessage } from "../../../lib/mail-layout"
import { requireAdmin } from "../../../server/admin"
import { ApiError, handle, readJson } from "../../../server/api"
import { sendMail } from "../../../server/mail"
import { supabaseAdmin } from "../../../server/supabase"
import { FEEDBACK_BUCKET, FEEDBACK_STATUSES, type Feedback, isMissingTable } from "../../../server/tasks"

export const GET = handle(async (_request: Request, { game }: GamemasterRouteContext) => {
  await requireAdmin()
  const { data, error } = await supabaseAdmin()
    .from("feedback")
    .select("*")
    .eq("game", game.slug)
    .order("created_at", { ascending: false })
    .limit(500)
  if (error) throw new ApiError(isMissingTable(error) ? "MIGRATION_MISSING" : "SERVER_ERROR", 409)
  const rows = data as Feedback[]
  const paths = rows.map((r) => r.screenshot).filter((p): p is string => !!p)
  const urls = new Map<string, string>()
  if (paths.length) {
    const { data: signed } = await supabaseAdmin().storage.from(FEEDBACK_BUCKET).createSignedUrls(paths, 3600)
    for (const item of signed ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl)
  }
  return rows.map((r) => ({ ...r, screenshot_url: r.screenshot ? (urls.get(r.screenshot) ?? null) : null }))
})

/** The e-mail of a fixed bug for one player, composed by the app (`apps/web/src/lib/feedback-fixed-mail.ts`: the words are core's, the site's name, sender and origin the app's). */
export type FeedbackFixedComposer = (input: { to: string; name: string; language: string | null; message: string; game: { slug: string } & NamedGame }) => MailMessage

/**
 * `PATCH /gamemaster/api/<slug>/feedback` with `{ id, status }`: a report read, fixed or archived. Marked `fixed`, a report whose player ticked "Tell me when it's fixed" e-mails them, once (`fixed_mail_at` is set first, so that two
 * presses never send two). Answers the row and `mailed`: whether the e-mail left.
 */
export const patchFeedback = (compose: FeedbackFixedComposer) =>
  handle(async (request: Request, { game }: GamemasterRouteContext) => {
    await requireAdmin()
    const { id, status } = await readJson<{ id?: unknown; status?: unknown }>(request)
    if (typeof id !== "string" || !FEEDBACK_STATUSES.includes(status as Feedback["status"])) throw new ApiError("INVALID_REQUEST")
    const db = supabaseAdmin()
    const { data, error } = await db.from("feedback").update({ status }).eq("game", game.slug).eq("id", id).select("*").maybeSingle()
    // A check that refuses `fixed`: migration 0032 is not applied
    if (error?.code === "23514") throw new ApiError("MIGRATION_MISSING", 409)
    if (error) throw error
    if (!data) throw new ApiError("NOT_FOUND", 404)
    const row = data as Feedback
    if (status !== "fixed" || !row.notify_fixed || !row.email || row.fixed_mail_at) return { ...row, mailed: false }
    // Claimed before it leaves: only the press that sets the date sends
    const { data: claimed } = await db.from("feedback").update({ fixed_mail_at: new Date().toISOString() }).eq("id", id).is("fixed_mail_at", null).select("*").maybeSingle()
    if (!claimed) return { ...row, mailed: false }
    const result = await sendMail(compose({ to: row.email, name: row.nickname ?? "", language: row.locale ?? null, message: row.message, game: { slug: game.slug, name: game.name, names: game.names } }))
    const mailed = result === "sent" || result === "logged"
    // Not sent (no key, Loops down): the claim is let go of, so that "Mark fixed" can try again
    if (!mailed) await db.from("feedback").update({ fixed_mail_at: null }).eq("id", id)
    return { ...(claimed as Feedback), fixed_mail_at: mailed ? (claimed as Feedback).fixed_mail_at : null, mailed }
  })

export const DELETE = handle(async (request: Request, { game }: GamemasterRouteContext) => {
  await requireAdmin()
  const id = new URL(request.url).searchParams.get("id")
  if (!id) throw new ApiError("INVALID_REQUEST")
  const db = supabaseAdmin()
  const { data: row } = await db.from("feedback").select("screenshot").eq("game", game.slug).eq("id", id).maybeSingle()
  if (row?.screenshot) await db.storage.from(FEEDBACK_BUCKET).remove([row.screenshot])
  const { error } = await db.from("feedback").delete().eq("game", game.slug).eq("id", id)
  if (error) throw error
  return { ok: true }
})

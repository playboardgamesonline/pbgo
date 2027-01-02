import "server-only"
import { GROUP_IDLE_DAYS, abandonedTableCutoff, feedbackCutoff, finishedStateCutoff, friendRequestCutoff, invitationCutoff, messageCutoff, presenceCutoff, searchCutoff, sharePictureCutoff, tableCutoff, unrankedSeatCutoff } from "../lib/retention"
import { dueAccounts, eraseAccount } from "./account-deletion"
import { isMissingFunction, isMissingTable } from "./db-error"
import { FEEDBACK_BATCH_SIZE, removeFeedbackRows, type FeedbackRow } from "./feedback-removal"
import type { GameRow } from "./games"
import { isWorthKeeping, lastLife } from "./pause"
import { purgeSharePictures } from "./share-pictures"
import { supabaseAdmin } from "./supabase"

/** Feedback goes in batches of this size, so that a request to the Storage API and a `delete` stay small. */
export const PURGE_BATCH_SIZE = FEEDBACK_BATCH_SIZE
/** A run deletes this many batches at most (5,000 feedback): a backlog is finished by the next nights and a run stays short. */
export const PURGE_MAX_BATCHES = 50
/** The seats of the old unranked games go in batches of this size, and the states of the tables that are over in batches of the second (`fold_old_results` and `drop_finished_states`, migration 0008); a run does 20 batches at most of each. */
export const FOLD_BATCH_SIZE = 1000
export const STATE_BATCH_SIZE = 500
export const SWEEP_MAX_BATCHES = 20
/** A run deletes this many closed accounts whose day has passed (PLT-36) and no more: each takes the feedback sent with its address with it, and the rest are for the next nights. */
export const ERASE_MAX_ACCOUNTS = 20
/** The statuses of a table whose game never ended: an abandoned one goes after `ABANDONED_TABLE_HOURS` */
const UNFINISHED = ["lobby", "starting", "playing"]
/** A dry run counts the accounts that are due up to this many. */
const ERASE_DRY_LIMIT = 1000

/** A table that everybody walked away from while its game was in play, with what it takes to write the game down. */
export type AbandonedTable = Pick<GameRow, "code" | "version" | "players" | "options" | "state"> & { game: string }

/** Writes down the game of such a table and deletes it, and says whether it did (`abandonGame` with the game of the registry, which core does not know). */
export type CloseAbandoned = (table: AbandonedTable) => Promise<boolean>

export type PurgeReport = {
  /** Nothing was deleted: the counts are what a real run would delete now */
  dryRun: boolean
  /** A table last written before the first, a feedback received before the second, a member last seen before the third, the state of a table that is over before the fourth, the seats of an unranked game that ended before the fifth, a friend request sent before the sixth, an invitation to a table sent before the seventh, a message written before the eighth, a picture shared before the ninth, a wish or a search before the tenth, is old enough (`lib/retention.ts`) */
  cutoffs: { tables: string; abandoned: string; feedback: string; presence: string; states: string; seats: string; friendRequests: string; invitations: string; messages: string; shares: string; searches: string }
  tables: number
  /** The tables whose game never ended and that nobody wrote to or was seen at for `ABANDONED_TABLE_HOURS` */
  abandoned: number
  /** The games among them that were kept, paused, for their players to come back to (`server/pause.ts`) */
  paused: number
  /** The paused games that nobody took up again before their table was due to go, written down as games that were not finished */
  expired: number
  feedback: number
  /** The members' rows of `member_presence` (the last time each was seen on the site) */
  presence: number
  /** The friend requests nobody answered in time (`friend_requests`, PLT-23) */
  friendRequests: number
  /** The invitations (to a table, to a group, requests to join one), whatever became of them, a day after they were sent (`table_invitations`, PLT-109, PLT-23) */
  invitations: number
  /** The groups nobody in them has been seen in for `GROUP_IDLE_DAYS` (`friend_groups`, PLT-23) */
  groups: number
  /** The messages between friends, a month after they were written (`friend_messages`, PLT-25) */
  messages: number
  /** The pictures of finished games that players shared, a month after they were sent, files included (`share_pictures`) */
  shares: number
  /** The games of BoardGameGeek that people would like, a year after they said it (`game_wishes`) */
  wishes: number
  /** The words of the searches of a day, a year after it (`search_terms`) */
  searches: number
  /** The states of tables that are over, whose game is written down (`games.state`) */
  states: number
  /** The seats of unranked games, folded into the totals of their players (`game_participants`) */
  seats: number
  /** The screenshots of those feedback, and of the feedback that went with an account, removed from the bucket before their rows */
  screenshots: number
  /** The closed accounts whose day has passed, deleted with what they hold (PLT-36) */
  accounts: number
  /** The feedback sent with the address of one of those accounts, deleted before it (screenshots in `screenshots`) */
  accountFeedback: number
  /** One line per job that failed (the other one still ran); empty when all went well */
  errors: string[]
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String(error.message) : String(error))

/**
 * The nightly clean-up of what the Privacy Policy promises (PLT-113): the tables written more than `TABLE_RETENTION_DAYS` ago and, sooner, the tables whose game never ended that everybody left `ABANDONED_TABLE_HOURS` ago, the
 * feedback received more than `FEEDBACK_RETENTION_MONTHS` ago, each feedback with its screenshot, the members' last sight on the site
 * more than `PRESENCE_RETENTION_DAYS` ago, the friend requests that waited longer than `FRIEND_REQUEST_RETENTION_DAYS` (PLT-23), the invitations to a table a day after they were sent (`INVITATION_RETENTION_DAYS`, PLT-109), the messages between friends `MESSAGE_RETENTION_DAYS` after they were written (PLT-25), the pictures of shared games `SHARE_PICTURE_RETENTION_DAYS` after they were sent, and, for the games that are written down (PLT-13), the state of a table that is over a day after its last write and the seats of an unranked game a year after it ended. Called by
 * `GET /api/cron/purge`, which Vercel Cron runs every night. Idempotent: a run that stops half way (an error, the batch limit) is finished by the next one. The jobs are independent, one that fails is reported in
 * `errors` and does not hold the others back.
 */
export async function purgeExpired({ now = new Date(), dryRun = false, closeAbandoned }: { now?: Date; dryRun?: boolean; closeAbandoned?: CloseAbandoned } = {}): Promise<PurgeReport> {
  const cutoffs = {
    tables: tableCutoff(now).toISOString(),
    abandoned: abandonedTableCutoff(now).toISOString(),
    feedback: feedbackCutoff(now).toISOString(),
    presence: presenceCutoff(now).toISOString(),
    states: finishedStateCutoff(now).toISOString(),
    seats: unrankedSeatCutoff(now).toISOString(),
    friendRequests: friendRequestCutoff(now).toISOString(),
    invitations: invitationCutoff(now).toISOString(),
    messages: messageCutoff(now).toISOString(),
    shares: sharePictureCutoff(now).toISOString(),
    searches: searchCutoff(now).toISOString(),
  }
  const report: PurgeReport = { dryRun, cutoffs, tables: 0, abandoned: 0, paused: 0, expired: 0, feedback: 0, presence: 0, friendRequests: 0, invitations: 0, groups: 0, messages: 0, shares: 0, wishes: 0, searches: 0, states: 0, seats: 0, screenshots: 0, accounts: 0, accountFeedback: 0, errors: [] }
  // Before the tables of that age go: a paused game is written down as its table does
  try {
    report.expired = await closeExpired(cutoffs.tables, dryRun, closeAbandoned)
  } catch (error) {
    report.errors.push(`expired: ${messageOf(error)}`)
  }
  try {
    report.tables = await purgeTables(cutoffs.tables, dryRun)
  } catch (error) {
    report.errors.push(`tables: ${messageOf(error)}`)
  }
  try {
    Object.assign(report, await purgeAbandoned(cutoffs.abandoned, dryRun, closeAbandoned))
  } catch (error) {
    report.errors.push(`abandoned: ${messageOf(error)}`)
  }
  try {
    report.presence = await purgePresence(cutoffs.presence, dryRun)
  } catch (error) {
    report.errors.push(`presence: ${messageOf(error)}`)
  }
  try {
    report.friendRequests = await purgeFriendRequests(cutoffs.friendRequests, dryRun)
  } catch (error) {
    report.errors.push(`friendRequests: ${messageOf(error)}`)
  }
  try {
    report.invitations = await purgeInvitations(cutoffs.invitations, dryRun)
  } catch (error) {
    report.errors.push(`invitations: ${messageOf(error)}`)
  }
  try {
    report.groups = await purgeGroups(dryRun)
  } catch (error) {
    report.errors.push(`groups: ${messageOf(error)}`)
  }
  try {
    report.messages = await purgeMessages(cutoffs.messages, dryRun)
  } catch (error) {
    report.errors.push(`messages: ${messageOf(error)}`)
  }
  try {
    report.shares = await purgeSharePictures(cutoffs.shares, dryRun)
  } catch (error) {
    report.errors.push(`shares: ${messageOf(error)}`)
  }
  try {
    report.wishes = await purgeOld("game_wishes", "created_at", cutoffs.searches, dryRun)
    report.searches = await purgeOld("search_terms", "day", cutoffs.searches.slice(0, 10), dryRun)
  } catch (error) {
    report.errors.push(`searches: ${messageOf(error)}`)
  }
  try {
    report.states = await sweep("drop_finished_states", cutoffs.states, dryRun, STATE_BATCH_SIZE)
  } catch (error) {
    report.errors.push(`states: ${messageOf(error)}`)
  }
  try {
    report.seats = await sweep("fold_old_results", cutoffs.seats, dryRun, FOLD_BATCH_SIZE)
  } catch (error) {
    report.errors.push(`seats: ${messageOf(error)}`)
  }
  try {
    await eraseDueAccounts(now, dryRun, report)
  } catch (error) {
    report.errors.push(`accounts: ${messageOf(error)}`)
  }
  try {
    await purgeFeedback(cutoffs.feedback, dryRun, report)
  } catch (error) {
    report.errors.push(`feedback: ${messageOf(error)}`)
  }
  return report
}

/**
 * Deletes the accounts that their members closed, once the day their link works until has passed (PLT-36): `ERASE_MAX_ACCOUNTS` at most in a run, the oldest first. Each takes the feedback sent with its address with it, then goes with what it holds
 * (`erase_account`, migration 0011). An account that fails is reported and the others still go; the next night finds it again. The error says what failed, never whose account it was. With `dryRun` it only counts.
 */
async function eraseDueAccounts(now: Date, dryRun: boolean, report: PurgeReport) {
  const due = await dueAccounts(now, dryRun ? ERASE_DRY_LIMIT : ERASE_MAX_ACCOUNTS)
  if (dryRun) {
    report.accounts = due.length
    return
  }
  for (const account of due) {
    try {
      const done = await eraseAccount(account.userId, account.email, { dueBefore: now })
      if (done.erased) report.accounts += 1
      report.accountFeedback += done.feedback
      report.screenshots += done.screenshots
    } catch (error) {
      report.errors.push(`accounts: ${messageOf(error)}`)
    }
  }
}

/**
 * Asks a clean-up function of the database (migration 0008) for one batch after another until a batch is not full, or `SWEEP_MAX_BATCHES` have gone: it deletes the old rows it finds, at most `size`, and answers how many.
 * With `dryRun` it is asked once and counts all of them without deleting. The count is what was done, the batches that went before a failure are lost to the report but not undone, and the next night finds the rest.
 */
async function sweep(name: "drop_finished_states" | "fold_old_results", cutoff: string, dryRun: boolean, size: number): Promise<number> {
  const db = supabaseAdmin()
  let total = 0
  for (let batch = 0; batch < SWEEP_MAX_BATCHES; batch++) {
    const { data, error } = await db.rpc(name, { p_before: cutoff, p_limit: size, p_dry: dryRun })
    if (error) throw error
    const count = typeof data === "number" ? data : 0
    total += count
    if (dryRun || count < size) break
  }
  return total
}

/** Every game's tables in one statement: they are few, and `updated_at` has an index. */
async function purgeTables(cutoff: string, dryRun: boolean): Promise<number> {
  const games = supabaseAdmin().from("games")
  const { count, error } = dryRun
    ? await games.select("code", { count: "exact", head: true }).lt("updated_at", cutoff)
    : await games.delete({ count: "exact" }).lt("updated_at", cutoff)
  if (error) throw error
  return count ?? 0
}

/**
 * The tables whose game never ended (`lobby`, `starting`, `playing`), last written before `cutoff` and where nobody was seen since (`games.seen`): everybody walked away and nothing will end them. They are few, so they are read and
 * then deleted one by one, each guarded by the version it was read at, so that a move or a join made in between keeps its table. A game that was played, and not for the rank, is not deleted but paused: its players find it when they come back. Any other game in play is written down as it goes, unfinished, for the history of its players (`closeAbandoned`);
 * when it cannot be, its table goes all the same.
 */
async function purgeAbandoned(cutoff: string, dryRun: boolean, closeAbandoned?: CloseAbandoned): Promise<{ abandoned: number; paused: number }> {
  const db = supabaseAdmin()
  const { data, error } = await db.from("games").select("game, code, version, status, seen, players, ranked, actions, updated_at").in("status", UNFINISHED).lt("updated_at", cutoff)
  if (error) throw error
  const rows = (data ?? []) as Array<{ game: string; code: string; version: number; status: string; seen: Record<string, string> | null; players: GameRow["players"] | null; ranked: boolean | null; actions: Record<string, number> | null; updated_at: string }>
  const abandoned = rows.filter((row) => Object.values(row.seen ?? {}).every((at) => !(Date.parse(at) >= Date.parse(cutoff))))
  const kept = abandoned.filter((row) => row.status === "playing" && isWorthKeeping(row))
  if (dryRun) return { abandoned: abandoned.length - kept.length, paused: kept.length }
  let paused = 0
  let deleted = 0
  for (const row of abandoned) {
    if (kept.includes(row)) {
      const pausedAt = new Date(lastLife({ players: row.players ?? [], seen: row.seen ?? {}, updated_at: row.updated_at })).toISOString()
      // `updated_at` stays the day the table was last played: its time to go is counted from it
      const { count, error: failure } = await db.from("games").update({ status: "paused", paused_at: pausedAt, takeover_votes: [], version: row.version + 1 }, { count: "exact" }).eq("game", row.game).eq("code", row.code).eq("version", row.version)
      if (!failure) {
        paused += count ?? 0
        continue
      }
      // A project where migration 0043 is not applied yet: the game is written down and its table goes, as before
      console.error("A game that everybody left could not be paused", { game: row.game }, failure.code, failure.message)
    }
    if (closeAbandoned && row.status === "playing" && (await closeAbandonedGame(row, closeAbandoned))) {
      deleted += 1
      continue
    }
    const { count, error: failure } = await db.from("games").delete({ count: "exact" }).eq("game", row.game).eq("code", row.code).eq("version", row.version)
    if (failure) throw failure
    deleted += count ?? 0
  }
  return { abandoned: deleted, paused }
}

/** The paused games whose table was last written before `cutoff`: nobody came back to them in time, so each is written down as a game that was not finished and its table goes. One that cannot be written down goes with the tables of its age (`purgeTables`). */
async function closeExpired(cutoff: string, dryRun: boolean, closeAbandoned?: CloseAbandoned): Promise<number> {
  const { data, error } = await supabaseAdmin().from("games").select("game, code, version").in("status", ["paused"]).lt("updated_at", cutoff)
  if (error) throw error
  const rows = (data ?? []) as Array<{ game: string; code: string; version: number }>
  if (dryRun || !closeAbandoned) return dryRun ? rows.length : 0
  let closed = 0
  for (const row of rows) if (await closeAbandonedGame(row, closeAbandoned)) closed += 1
  return closed
}

/** Reads the game of a table that everybody walked away from, at the version it was found at, and has it written down and its table deleted. False when it was not: the caller deletes the table. */
async function closeAbandonedGame({ game, code, version }: { game: string; code: string; version: number }, close: CloseAbandoned): Promise<boolean> {
  const { data, error } = await supabaseAdmin().from("games").select("code, version, players, options, state").eq("game", game).eq("code", code).eq("version", version)
  if (error) throw error
  const table = (data as Omit<AbandonedTable, "game">[] | null)?.[0]
  return table ? close({ ...table, game }) : false
}

/** The members' rows go in one statement: there is one row per member, and `seen_at` has an index. */
async function purgePresence(cutoff: string, dryRun: boolean): Promise<number> {
  const presence = supabaseAdmin().from("member_presence")
  const { count, error } = dryRun
    ? await presence.select("user_id", { count: "exact", head: true }).lt("seen_at", cutoff)
    : await presence.delete({ count: "exact" }).lt("seen_at", cutoff)
  if (error) throw error
  return count ?? 0
}

/** The requests nobody answered go in one statement: the table holds the requests that wait and nothing else, and `created_at` has an index. A project where migration 0017 is not applied yet has none. */
async function purgeFriendRequests(cutoff: string, dryRun: boolean): Promise<number> {
  const requests = supabaseAdmin().from("friend_requests")
  const { count, error } = dryRun
    ? await requests.select("sender", { count: "exact", head: true }).lt("created_at", cutoff)
    : await requests.delete({ count: "exact" }).lt("created_at", cutoff)
  if (error) {
    if (isMissingTable(error)) return 0
    throw error
  }
  return count ?? 0
}

/** The invitations a day old go in one statement (`created_at` has an index). A project where migration 0024 is not applied yet has none. */
async function purgeInvitations(cutoff: string, dryRun: boolean): Promise<number> {
  const invitations = supabaseAdmin().from("table_invitations")
  const { count, error } = dryRun
    ? await invitations.select("id", { count: "exact", head: true }).lt("created_at", cutoff)
    : await invitations.delete({ count: "exact" }).lt("created_at", cutoff)
  if (error) {
    if (isMissingTable(error)) return 0
    throw error
  }
  return count ?? 0
}

/** The groups that nobody in has been seen in for `GROUP_IDLE_DAYS` go, with their requests, in one call of the database (`groups_purge`, which counts them when it is a dry run). A project where migration 0027 is not applied yet has none. */
async function purgeGroups(dryRun: boolean): Promise<number> {
  const { data, error } = await supabaseAdmin().rpc("groups_purge", { p_idle: `${GROUP_IDLE_DAYS} days`, p_dry: dryRun })
  if (error) {
    if (isMissingFunction(error) || isMissingTable(error)) return 0
    throw error
  }
  return typeof data === "number" ? data : 0
}

/** The messages a month old go in one statement (`created_at` has an index). A project where migration 0025 is not applied yet has none. */
async function purgeMessages(cutoff: string, dryRun: boolean): Promise<number> {
  const messages = supabaseAdmin().from("friend_messages")
  const { count, error } = dryRun
    ? await messages.select("id", { count: "exact", head: true }).lt("created_at", cutoff)
    : await messages.delete({ count: "exact" }).lt("created_at", cutoff)
  if (error) {
    if (isMissingTable(error)) return 0
    throw error
  }
  return count ?? 0
}

/** The rows of what visitors look for that are older than `cutoff`, in one statement. A project where migration 0044 is not applied yet has none. */
async function purgeOld(table: "game_wishes" | "search_terms", column: string, cutoff: string, dryRun: boolean): Promise<number> {
  const rows = supabaseAdmin().from(table)
  const { count, error } = dryRun ? await rows.select(column, { count: "exact", head: true }).lt(column, cutoff) : await rows.delete({ count: "exact" }).lt(column, cutoff)
  if (error) {
    if (isMissingTable(error)) return 0
    throw error
  }
  return count ?? 0
}

/** The counts go into `report` as each batch is done, so that a run that fails half way still says what it did. */
async function purgeFeedback(cutoff: string, dryRun: boolean, report: PurgeReport) {
  const db = supabaseAdmin()
  if (dryRun) {
    const [old, withScreenshot] = await Promise.all([
      db.from("feedback").select("id", { count: "exact", head: true }).lt("created_at", cutoff),
      db.from("feedback").select("id", { count: "exact", head: true }).lt("created_at", cutoff).not("screenshot", "is", null),
    ])
    if (old.error) throw old.error
    if (withScreenshot.error) throw withScreenshot.error
    report.feedback = old.count ?? 0
    report.screenshots = withScreenshot.count ?? 0
    return
  }
  for (let batch = 0; batch < PURGE_MAX_BATCHES; batch++) {
    const { data, error } = await db.from("feedback").select("id, screenshot").lt("created_at", cutoff).order("created_at").limit(PURGE_BATCH_SIZE)
    if (error) throw error
    const rows = (data ?? []) as FeedbackRow[]
    if (!rows.length) return
    // The screenshots first, then the rows (`removeFeedbackRows`): a row that outlives its image is found again tomorrow, an image that outlives its row can never be found again
    const done = await removeFeedbackRows(db, rows)
    report.feedback += done.deleted
    report.screenshots += done.screenshots
    if (rows.length < PURGE_BATCH_SIZE) return
  }
}

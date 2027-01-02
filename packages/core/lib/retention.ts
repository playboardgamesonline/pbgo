/**
 * How long the database keeps what it holds about people (PLT-113). The one place the periods are written: the nightly clean-up
 * (`server/retention.ts`) reads them, and so does the Privacy Policy page, so that what a visitor reads and what the job does cannot
 * drift apart. Pure and without any import, so that the page and the server both take it.
 */

/** A table (`games`) goes this many days after it was last written: a move, a join, a change of options, a pause. A game that is paused is kept as long, for its players to take up again, and is then written down as one that was not finished. Presence does not count (`touch_game_player` leaves `updated_at` alone). */
export const TABLE_RETENTION_DAYS = 30

/** A feedback (`feedback`) goes this many calendar months after it was received, with its screenshot. */
export const FEEDBACK_RETENTION_MONTHS = 12

/** The last time a signed-in member was seen on the site (`member_presence`) goes this many days after the last beat. It counts the players online for two minutes, so a day is more than it needs. */
export const PRESENCE_RETENTION_DAYS = 1

/**
 * A friend request that nobody answered (`friend_requests`, PLT-23) goes this many days after it was sent: the nightly clean-up deletes it, and the sender can ask again. The friendships and the blocks stay as long as the two accounts do, and a request
 * that is answered is not kept at all (accepting makes the friendship, declining and cancelling leave nothing).
 */
export const FRIEND_REQUEST_RETENTION_DAYS = 30

/**
 * An invitation to a table (`table_invitations`, PLT-109) goes this many days after it was sent, whatever became of it (waiting, accepted, declined, expired): it lasts `INVITATION_TTL_MINUTES` (`lib/invitations.ts`), so a day is more than it needs.
 * The nightly clean-up deletes them; a send also clears the old ones of its pair.
 */
export const INVITATION_RETENTION_DAYS = 1

/**
 * A group (`friend_groups`, PLT-23) goes when nobody in it has been seen on the site for this many days (`member_presence`, which the nightly clean-up empties a day after the last beat): the group of a game night that nobody came back to. A group also goes at once when it has fewer than two members
 * (a member leaves, is removed, closes or deletes their account: a trigger of migration 0027), and its invitations and requests are the invitations' (`INVITATION_RETENTION_DAYS`).
 */
export const GROUP_IDLE_DAYS = 1

/**
 * A message between friends (`friend_messages`, PLT-25) goes this many days after it was written, read or not: the nightly clean-up deletes it. A conversation is also deleted at once when the two stop being friends (migration 0025), and with either account.
 * A default of the owner's to confirm: chats here are for a game night, not an archive.
 */
export const MESSAGE_RETENTION_DAYS = 30

/** The picture of a finished game that a player shared on a social network (`share_pictures`) goes this many days after it was sent, and the page of its link with it: chosen by the owner on 25 December 2026. */
export const SHARE_PICTURE_RETENTION_DAYS = 30

/**
 * A game of BoardGameGeek that somebody would like to play here (`game_wishes`) and the words typed in the search (`search_terms`, which name nobody) go this many calendar months after: what people wanted a year ago says little of what to add next. A member's wish goes with
 * their account too, and at once when it is taken back.
 */
export const SEARCH_RETENTION_MONTHS = 12

/** The notice of a sign-up in the owner's Slack goes after this many days. No job of ours deletes it: it is the retention set in the Slack workspace (docs/legal.md, "Settings outside the repository"), said here for the Privacy Policy. */
export const SIGNUP_NOTICE_RETENTION_DAYS = 90

/**
 * The state of a table that is over (the hidden information of the game: hands, decks) goes this many hours after the table was last written, once the game it played is written down (`game_results`). The end screen and the
 * rematch need it for a while, nothing needs it after a day. The owner's rule of 11 October 2026 (PLT-13): the state is deleted once the result is recorded.
 */
export const FINISHED_STATE_RETENTION_HOURS = 24

/**
 * A table whose game never ended (`lobby`, `starting`, `playing`), but for a game that was played and is not ranked, which is paused instead (`server/pause.ts`), goes this many hours after the last move, join or change of options, once nobody has been seen at it for as long either (`games.seen`): everybody walked away, as six players
 * did from a Time Bomb that nobody cut a wire of. Such a table is no player's any more after the same time (`TABLE_IDLE_MS` of `server/games.ts`, which this equals), so it only stays in the counts of the games in progress and in the database.
 */
export const ABANDONED_TABLE_HOURS = 6

/**
 * The seats of a game that was not ranked (`game_participants`: who sat where, with the name and the picture the table showed, the place and the score) go this many calendar months after the game ended. The totals of the players
 * (`player_stats`) have counted the game by then, and the game itself (`game_results`) holds no one, so it stays. The seats of a ranked game stay as long as the account does. The owner's rule of 11 October 2026 (PLT-13): the unranked
 * results older than a year are folded into the totals of the players. The results themselves, and the ratings, are not cleaned up here: a result is kept, and a rating goes with its account.
 */
export const UNRANKED_SEAT_RETENTION_MONTHS = 12

/**
 * A member who deletes their account (PLT-36) has it CLOSED at once: nobody can sign in to it, and the e-mail they are sent holds a link that reopens it for this many days at least (to the end of the UTC day that is this many days away). Then the
 * link is dead, and the nightly clean-up deletes the account with what it holds (`erase_account`, migration 0011). The day is fixed when the account is closed (`account_deletions.scheduled_for`), so a later change of this number moves no promise
 * already made. The row of the settings, the e-mail, the Privacy Policy and the Terms print it.
 */
export const ACCOUNT_DELETION_GRACE_DAYS = 7

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** A table whose `updated_at` is strictly before this instant is old enough to delete. */
export function tableCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - TABLE_RETENTION_DAYS * DAY_MS)
}

/** A friend request whose `created_at` is strictly before this instant has waited longer than `FRIEND_REQUEST_RETENTION_DAYS`: it is old enough to delete. */
export function friendRequestCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - FRIEND_REQUEST_RETENTION_DAYS * DAY_MS)
}

/** An invitation whose `created_at` is strictly before this instant is old enough to delete (`INVITATION_RETENTION_DAYS`). */
export function invitationCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - INVITATION_RETENTION_DAYS * DAY_MS)
}

/** A message whose `created_at` is strictly before this instant is old enough to delete (`MESSAGE_RETENTION_DAYS`). */
export function messageCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - MESSAGE_RETENTION_DAYS * DAY_MS)
}

/** A shared picture whose `created_at` is strictly before this instant is old enough to delete (`SHARE_PICTURE_RETENTION_DAYS`), and is no longer shown. */
export function sharePictureCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - SHARE_PICTURE_RETENTION_DAYS * DAY_MS)
}

/** A member whose `seen_at` is strictly before this instant has not been seen for longer than `PRESENCE_RETENTION_DAYS`: their row is old enough to delete. */
export function presenceCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - PRESENCE_RETENTION_DAYS * DAY_MS)
}

/** The same moment `months` calendar months earlier, in UTC. A day that the earlier month does not have lands on that month's last day (29 February 2028 → 28 February 2027). */
function monthsBefore(now: Date, months: number): Date {
  const cutoff = new Date(now)
  const day = cutoff.getUTCDate()
  cutoff.setUTCDate(1)
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months)
  const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate()
  cutoff.setUTCDate(Math.min(day, lastDay))
  return cutoff
}

/** A feedback whose `created_at` is strictly before this instant is old enough to delete: the same moment `FEEDBACK_RETENTION_MONTHS` calendar months earlier, in UTC. */
export function feedbackCutoff(now: Date = new Date()): Date {
  return monthsBefore(now, FEEDBACK_RETENTION_MONTHS)
}

/** A wish or a day of searches strictly before this instant is old enough to delete: the same moment `SEARCH_RETENTION_MONTHS` calendar months earlier, in UTC. */
export function searchCutoff(now: Date = new Date()): Date {
  return monthsBefore(now, SEARCH_RETENTION_MONTHS)
}

/** The state of a table that is over and was last written strictly before this instant is old enough to delete, if its game is written down. */
export function finishedStateCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - FINISHED_STATE_RETENTION_HOURS * HOUR_MS)
}

/** A table that never ended, last written and last seen strictly before this instant, is abandoned (`ABANDONED_TABLE_HOURS`). */
export function abandonedTableCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - ABANDONED_TABLE_HOURS * HOUR_MS)
}

/** The seats of an unranked game that ended strictly before this instant are old enough to delete: the same moment `UNRANKED_SEAT_RETENTION_MONTHS` calendar months earlier, in UTC. */
export function unrankedSeatCutoff(now: Date = new Date()): Date {
  return monthsBefore(now, UNRANKED_SEAT_RETENTION_MONTHS)
}

/**
 * The moment the link that reopens an account stops working, and the account is due to be deleted, when its member closed it at `now`: the last millisecond of the UTC day that is `ACCOUNT_DELETION_GRACE_DAYS` days away. The e-mail says that day
 * ("until 16 November"), so the link works through the whole of it, and the nightly clean-up deletes the account in the night after.
 */
export function accountDeletionDate(now: Date = new Date()): Date {
  const day = new Date(now.getTime() + ACCOUNT_DELETION_GRACE_DAYS * DAY_MS)
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + 1) - 1)
}

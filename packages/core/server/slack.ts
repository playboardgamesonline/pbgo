import "server-only"
import { GAMEMASTER_PATH } from "../lib/admin-nav"
import type { GameEntry } from "../lib/binding"
import { isTestTable } from "../lib/gamemaster-stats"
import { SITE_URL } from "../lib/site-url"
import { gameMessage, type SlackMessage } from "../lib/slack-messages"
import { modeOf, visibilityOf } from "../lib/table-settings"
import { hiddenMembers } from "./dashboard"
import type { GameRow } from "./games"
import { supabaseAdmin } from "./supabase"
import { readTableSettingsOf } from "./table-settings"

// The owner's Slack (docs/gamemaster.md, "Slack"): one incoming webhook per channel, each an address that can only write to its channel. Production alone has them (`pnpm setup-env`), so nothing leaves a preview or a development server, and
// without one nothing is read or sent. The address is a secret: it is never logged. docs/legal.md, "Recipients".

const TIMEOUT_MS = 5_000

const VARIABLES = { signups: "SLACK_SIGNUPS_WEBHOOK_URL", games: "SLACK_GAMES_WEBHOOK_URL" } as const

export type SlackChannel = keyof typeof VARIABLES

type Env = Record<string, string | undefined>

/** The webhook of a channel, or null when it is not set or is not an address of Slack's webhooks: what is sent holds personal data, and goes nowhere else. */
export function slackWebhook(channel: SlackChannel, env: Env = process.env): string | null {
  const url = env[VARIABLES[channel]]?.trim() ?? ""
  return /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/]+$/.test(url) ? url : null
}

/** Sends a message to a channel. True when Slack took it. Never throws: a failure is logged, with the status or the kind of error and not a word of the message. */
export async function sendSlack(channel: SlackChannel, message: SlackMessage, { fetcher = fetch, env = process.env }: { fetcher?: typeof fetch; env?: Env } = {}): Promise<boolean> {
  const url = slackWebhook(channel, env)
  if (!url) return false
  try {
    const response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: message.text, unfurl_links: false, unfurl_media: false }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) console.error(`[slack] ${channel}: Slack answered ${response.status}`)
    return response.ok
  } catch (error) {
    console.error(`[slack] ${channel}: not sent, ${error instanceof Error ? error.name : "unknown error"}`)
    return false
  }
}

/** Tells the owner that a game begins at this table, from `after()`. A table where only the owner's own accounts sit (`GAMEMASTER_HIDDEN_MEMBERS`) says nothing. Never throws. */
export async function announceGame(game: Pick<GameEntry, "slug" | "name">, row: Pick<GameRow, "code" | "players">, { rematch = false }: { rematch?: boolean } = {}): Promise<void> {
  if (!slackWebhook("games")) return
  try {
    const [settings, { data }] = await Promise.all([readTableSettingsOf(game.slug, row.code), supabaseAdmin().from("games").select("member_ids").eq("game", game.slug).eq("code", row.code).maybeSingle()])
    const accounts = (data as { member_ids?: Record<string, string> | null } | null)?.member_ids ?? {}
    // The accounts of the seats that play: the table also remembers those who left it
    const members = row.players.map((player) => accounts[player.id]).filter((id): id is string => !!id)
    if (isTestTable(members, hiddenMembers())) return
    await sendSlack(
      "games",
      gameMessage({
        game: game.name,
        players: row.players.length,
        members: members.length,
        ranked: modeOf(settings) === "ranked",
        visibility: visibilityOf(settings),
        rematch,
        watchUrl: `${SITE_URL}${GAMEMASTER_PATH}/${game.slug}/watch/${row.code}`,
      }),
    )
  } catch (error) {
    console.error("[slack] games: not sent,", error instanceof Error ? error.name : "unknown error")
  }
}

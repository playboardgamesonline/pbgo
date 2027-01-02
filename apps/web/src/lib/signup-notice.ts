import "server-only"
import { AFTER_SIGN_IN, PROVIDER_NAMES, type Account } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { createAdminClient } from "@pbgo/accounts/server"
import { CODE_PLACEHOLDER, scrubText } from "@pbgo/analytics"
import { GAMEMASTER_PATH } from "@pbgo/core/lib/admin-nav"
import { SITE_URL } from "@pbgo/core/lib/site-url"
import { signupMessage } from "@pbgo/core/lib/slack-messages"
import { hiddenMembers } from "@pbgo/core/server/dashboard"
import { sendSlack, slackWebhook } from "@pbgo/core/server/slack"
import { PLATFORM_LANGUAGE_NAMES } from "@pbgo/accounts/language"

/** The key of `app_metadata` that says the owner was told of the account: only the server writes there, and it goes with the account. */
export const ANNOUNCED_KEY = "pbgo_announced"

/** An account older than this is not new: whoever opens the page of the first steps by hand is not announced. */
export const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000

export const isNewAccount = (account: Pick<Account, "createdAt">, now: number): boolean => now - Date.parse(account.createdAt ?? "") < NEW_ACCOUNT_MS

/** The page a new member came from, out of the page they go on to: its path with no query, no table code and no handle (`scrubText`). Null for the default of the sign-in, which says that they came from no page. */
export function signupPage(next: string): string | null {
  const path = next.split(/[?#]/)[0] ?? next
  if (path === AFTER_SIGN_IN) return null
  // After `/game/` the hub has the slug of a game, never a code: `scrubText` would take one of six letters (`hanabi`) for the code of a table
  const [, game, rest] = /^((?:\/[a-z]{2})?\/game\/[a-z0-9-]+)(\/.*)?$/.exec(path) ?? []
  if (game === undefined) return scrubText(path)
  return rest === undefined || rest === "/" || rest === "/new" ? path : `${game}/${CODE_PLACEHOLDER}`
}

/**
 * Tells the owner of a new member in Slack (docs/gamemaster.md, "Slack"), from `after()` of the page of their first steps, which every sign-in that makes an account leads to. Once per account: it is marked before the message leaves, so a
 * page drawn again says nothing. `name` is null for a name that is only the start of the address. Never throws.
 */
export async function announceSignup(account: Account, { next, name }: { next: string; name: string | null }): Promise<void> {
  if (!slackWebhook("signups") || isDemoAccount(account) || !isNewAccount(account, Date.now()) || hiddenMembers().has(account.id.toLowerCase())) return
  try {
    const admin = createAdminClient()?.auth.admin
    if (!admin) return
    const { data, error } = await admin.getUserById(account.id)
    if (error || !data.user || data.user.app_metadata?.[ANNOUNCED_KEY] === true) return
    const marked = await admin.updateUserById(account.id, { app_metadata: { [ANNOUNCED_KEY]: true } })
    if (marked.error) return console.error("[slack] signups: the account could not be marked, nothing sent")
    const country = account.country === null ? null : (new Intl.DisplayNames(["en"], { type: "region" }).of(account.country) ?? account.country)
    await sendSlack(
      "signups",
      signupMessage({
        name,
        email: account.email,
        method: account.provider === null ? "E-mail" : PROVIDER_NAMES[account.provider],
        page: signupPage(next),
        language: account.language === null ? null : PLATFORM_LANGUAGE_NAMES[account.language],
        country,
        playersUrl: `${SITE_URL}${GAMEMASTER_PATH}/players`,
      }),
    )
  } catch (error) {
    console.error("[slack] signups: not sent,", error instanceof Error ? error.name : "unknown error")
  }
}

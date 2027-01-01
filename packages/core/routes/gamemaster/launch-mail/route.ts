import type { NamedGame } from "../../../lib/game-name"
import type { GamemasterRouteContext } from "../../../lib/binding"
import type { MailMessage } from "../../../lib/mail-layout"
import { requireAdmin } from "../../../server/admin"
import { ApiError, handle, readJson } from "../../../server/api"
import { isMissingTable } from "../../../server/db-error"
import { launchMailCounts, launchRecipient, sendLaunchMails } from "../../../server/game-alerts"
import { sendMail } from "../../../server/mail"

/** The e-mail of a launch for one member, composed by the app (`apps/web/src/lib/launch-mail.ts`: the words are core's, the site's name, sender and origin the app's). */
export type LaunchMailComposer = (input: { to: string; name: string; language: string | null; game: { slug: string } & NamedGame }) => MailMessage

async function counted<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("MIGRATION_MISSING", 409)
    throw error
  }
}

/** `GET /gamemaster/api/<slug>/launch-mail`: how many members wait for the e-mail of this game's launch, and how many were sent it. The gamemaster only. */
export const GET = handle(async (_request: Request, { game }: GamemasterRouteContext) => {
  await requireAdmin()
  return counted(() => launchMailCounts(game.slug))
})

/**
 * `POST /gamemaster/api/<slug>/launch-mail` with `{ "confirm": true }`: sends the e-mail of the launch to every member who asked for the game and waits for it (`sendLaunchMails`: once each, marked as sent as it leaves). Refused for a game
 * that is not live (409 `GAME_NOT_LIVE`): the e-mail says it can be played. The gamemaster only; the button asks to confirm first, and nothing sends it by itself. Answers what came of it and the counts after it.
 */
export const launchMailRoute = (compose: LaunchMailComposer) =>
  handle(async (request: Request, { game }: GamemasterRouteContext) => {
    await requireAdmin()
    const { confirm } = await readJson<{ confirm?: unknown }>(request)
    if (confirm !== true) throw new ApiError("INVALID_REQUEST")
    if (!game.live) throw new ApiError("GAME_NOT_LIVE", 409)
    const report = await counted(() =>
      sendLaunchMails(game.slug, {
        recipient: launchRecipient,
        send: async (to) => {
          const result = await sendMail(compose({ to: to.email, name: to.name, language: to.language, game: { slug: game.slug, name: game.name, names: game.names } }))
          return result === "sent" || result === "logged"
        },
      }),
    )
    return { ...report, ...(await launchMailCounts(game.slug)) }
  })

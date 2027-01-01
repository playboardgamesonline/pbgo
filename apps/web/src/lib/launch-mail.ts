import { composeLaunchMail } from "@pbgo/core/lib/launch-mail"
import { gameNameIn } from "@pbgo/core/lib/game-name"
import type { LaunchMailComposer } from "@pbgo/core/routes/gamemaster/launch-mail/route"
import { CONTACT, MAIL_FROM, SITE_NAME, SITE_URL } from "@/site"

/** The e-mail of a launch (the game a member asked for is live): the words are core's (`composeLaunchMail`, tested), the name, the contact address, the sender and the origin are the site's. */
export const launchMail: LaunchMailComposer = ({ to, name, language, game }) =>
  composeLaunchMail({ siteName: SITE_NAME, contact: CONTACT, from: MAIL_FROM, origin: SITE_URL }, { to, name, language, game: { name: gameNameIn(game, language ?? "en"), url: `${SITE_URL}/game/${game.slug}` }, settingsUrl: `${SITE_URL}/me/settings/notifications` })

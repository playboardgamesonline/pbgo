import { composeFeedbackFixedMail } from "@pbgo/core/lib/feedback-fixed-mail"
import { gameNameIn } from "@pbgo/core/lib/game-name"
import type { FeedbackFixedComposer } from "@pbgo/core/routes/gamemaster/feedback/route"
import { CONTACT, MAIL_FROM, SITE_NAME, SITE_URL } from "@/site"

/** The e-mail of a fixed bug (the player asked to be told): the words are core's (`composeFeedbackFixedMail`, tested), the name, the contact address, the sender and the origin are the site's. */
export const feedbackFixedMail: FeedbackFixedComposer = ({ to, name, language, message, game }) =>
  composeFeedbackFixedMail({ siteName: SITE_NAME, contact: CONTACT, from: MAIL_FROM, origin: SITE_URL }, { to, name, language, message, game: { name: gameNameIn(game, language ?? "en"), url: `${SITE_URL}/game/${game.slug}` } })

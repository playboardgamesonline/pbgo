import { composeFriendRequestMail } from "@pbgo/core/lib/friend-request-mail"
import type { FriendRequestComposer } from "@pbgo/core/routes/api/hub/friends/route"
import { CONTACT, MAIL_FROM, SITE_NAME, SITE_URL } from "@/site"

/** The e-mail of a friend request: the words are core's, in the recipient's language (`composeFriendRequestMail`, tested), the name, the contact address, the sender and the origin are the site's. The button leads to the site, whose social panel lists the request. */
export const friendRequestMail: FriendRequestComposer = ({ to, name, friend, language }) =>
  composeFriendRequestMail({ siteName: SITE_NAME, contact: CONTACT, from: MAIL_FROM, origin: SITE_URL }, { to, name, friend, language, link: `${SITE_URL}/play`, settingsUrl: `${SITE_URL}/me/settings/notifications` })

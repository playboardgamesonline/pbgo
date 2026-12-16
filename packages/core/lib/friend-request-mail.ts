import { greeting, mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a friend request: another member asked to be the member's friend (`/api/hub/friends/request`). Short, one button to the site, where the request waits in the social panel. Pure, so that the words are tested; the site's name,
// contact address and origin come from the app (`apps/web/src/lib/friend-request-mail.ts`), and `server/friend-request-mail.ts` sends it through Loops. The template of Loops, `friend-request`, is written from the same words (`mail-templates.ts`).
// It is a notification of the account, not marketing: on until the member switches it off (Settings › Notifications, `emailFriendRequests`), and every one says where.

export type FriendRequestMailInput = {
  to: string
  /** How the member is greeted: their username, or empty for a plain "Hi". */
  name: string
  /** The handle of the member who sent the request, as the platform writes it (`Alex#0042`). */
  friend: string
  /** Where the request waits: the site, whose social panel lists it. */
  link: string
  /** The address of the Notifications section of the settings, where this e-mail is switched off. */
  settingsUrl: string
}

/** The variables of the template in Loops: the greeting, the sender's handle and the address of the site. */
export type FriendRequestMailVariables = { greeting: string; friend: string; link: string }

/** The e-mail: who asked, the button to answer, and why the member gets it (with the way to stop). */
export function friendRequestMailParts(site: Pick<MailSite, "siteName" | "contact" | "origin">, vars: FriendRequestMailVariables, settingsUrl = `${site.origin.replace(/\/+$/, "")}/me/settings/notifications`): MailFrame & { text: string } {
  const news = `${vars.friend} wants to be your friend on ${site.siteName}. Accept their request to see when they're online and to invite each other to a game.`
  const why = `You get this e-mail because someone sent you a friend request. You can turn these e-mails off in your notification settings.`
  return {
    subject: `${vars.friend} sent you a friend request`,
    preheader: `Answer it on ${site.siteName}.`,
    title: "New friend request",
    body: [mailParagraph(vars.greeting), mailParagraph(news), mailButton("See the request", vars.link), mailRule(), mailParagraph(why, { small: true, last: true })],
    text: [vars.greeting, "", news, "", `See the request: ${vars.link}`, "", `${why} ${settingsUrl}`, "", `Questions? Write to ${site.contact}.`].join("\n"),
  }
}

export function composeFriendRequestMail(site: MailSite, input: FriendRequestMailInput): MailMessage {
  const variables: FriendRequestMailVariables = { greeting: greeting(input.name), friend: input.friend, link: input.link }
  const parts = friendRequestMailParts(site, variables, input.settingsUrl)
  return {
    to: input.to,
    template: "friend-request",
    variables: { ...variables, greeting: plainVariable(variables.greeting), friend: plainVariable(variables.friend) },
    subject: parts.subject,
    text: parts.text,
    html: mailLayout(site, parts),
  }
}

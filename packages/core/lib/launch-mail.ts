import { greeting, mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a launch: a member asked to be told when a game to come goes live ("Notify me when it's live", `game_alerts`), and the game is live. Short, one button to the game's page. Pure, so that the words are tested; the site's
// name, contact address and origin come from the app (`apps/web/src/lib/launch-mail.ts`), the frame from `mail-layout.ts`, and `server/game-alerts.ts` sends it through Loops, once per request, when the gamemaster presses the button.
// The template of Loops, `game-launch`, is written from the same words (`mail-templates.ts`). It is a transactional e-mail: one per member, who asked for it, for that game.

export type LaunchMailInput = {
  to: string
  /** How the member is greeted: their username, or empty for a plain "Hi". */
  name: string
  /** The game's name and the address of its page (`<origin>/game/<slug>`). */
  game: { name: string; url: string }
  /** The address of the Notifications section of the settings, where the member's requests are listed (in the text alone). */
  settingsUrl: string
}

/** The variables of the template in Loops: the greeting, the game's name and the address of its page. */
export type LaunchMailVariables = { greeting: string; game: string; link: string }

/** The e-mail: the game is live, the button to its page, and why the member gets it (they asked, once, for this game). */
export function launchMailParts(site: Pick<MailSite, "siteName" | "contact" | "origin">, vars: LaunchMailVariables, settingsUrl = `${site.origin.replace(/\/+$/, "")}/me/settings/notifications`): MailFrame & { text: string } {
  const news = `You asked us to tell you when ${vars.game} came out. It's here: you can play it online now, for free, with your friends or with anyone.`
  const why = `You get this e-mail once, because you pressed "Notify me when it's live" on the page of ${vars.game}. We won't write to you about it again.`
  const others = "The other games you asked for are listed in your notification settings."
  return {
    subject: `${vars.game} is live on ${site.siteName}`,
    preheader: `You can play ${vars.game} online now.`,
    title: `${vars.game} is live`,
    body: [mailParagraph(vars.greeting), mailParagraph(news), mailButton(`Play ${vars.game}`, vars.link), mailRule(), mailParagraph(why, { small: true }), mailParagraph(others, { small: true, last: true })].join("\n                "),
    text: [vars.greeting, "", news, "", `Play ${vars.game}: ${vars.link}`, "", why, `${others} ${settingsUrl}`, "", `Questions? Write to ${site.contact}.`].join("\n"),
  }
}

export function composeLaunchMail(site: MailSite, input: LaunchMailInput): MailMessage {
  const variables: LaunchMailVariables = { greeting: greeting(input.name), game: input.game.name, link: input.game.url }
  const parts = launchMailParts(site, variables, input.settingsUrl)
  return { to: input.to, template: "game-launch", variables: { ...variables, greeting: plainVariable(variables.greeting) }, subject: parts.subject, text: parts.text, html: mailLayout(site, parts) }
}

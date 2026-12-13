import { greeting, mailButton, mailLayout, mailParagraph, mailRule, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a launch: a member asked to be told when a game to come goes live ("Notify me when it's live", `game_alerts`), and the game is live. Short, one button to the game's page. Pure, so that the words are tested; the site's
// name, contact address, sender and origin come from the app (`apps/web/src/lib/launch-mail.ts`), the frame from `mail-layout.ts`, and `server/game-alerts.ts` sends it, once per request, when the gamemaster presses the button.

export type LaunchMailInput = {
  to: string
  /** How the member is greeted: their username, or empty for a plain "Hi". */
  name: string
  /** The game's name and the address of its page (`<origin>/game/<slug>`). */
  game: { name: string; url: string }
  /** The address of the Notifications section of the settings, where the member's requests are listed. */
  settingsUrl: string
}

/** The e-mail: the game is live, the button to its page, and why the member gets it (they asked, once, for this game). */
export function composeLaunchMail(site: MailSite, input: LaunchMailInput): MailMessage {
  const hello = greeting(input.name)
  const subject = `${input.game.name} is live on ${site.siteName}`
  const news = `You asked us to tell you when ${input.game.name} came out. It's here: you can play it online now, for free, with your friends or with anyone.`
  const why = `You get this e-mail once, because you pressed "Notify me when it's live" on the page of ${input.game.name}. We won't write to you about it again.`
  const others = "The other games you asked for are listed in your notification settings."

  const text = [hello, "", news, "", `Play ${input.game.name}: ${input.game.url}`, "", why, `${others} ${input.settingsUrl}`, "", `Questions? Write to ${site.contact}.`].join("\n")

  const html = mailLayout(site, {
    subject,
    preheader: `You can play ${input.game.name} online now.`,
    title: `${input.game.name} is live`,
    body: [mailParagraph(hello), mailParagraph(news), mailButton(`Play ${input.game.name}`, input.game.url), mailRule(), mailParagraph(why, { small: true }), mailParagraph(others, { small: true, last: true })].join("\n                "),
  })

  return { from: site.from, to: input.to, subject, text, html, replyTo: site.contact }
}

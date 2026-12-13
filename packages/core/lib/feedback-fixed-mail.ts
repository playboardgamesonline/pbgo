import { greeting, mailButton, mailLayout, mailParagraph, mailRule, plainVariable, type MailFrame, type MailMessage, type MailSite } from "./mail-layout"

// The e-mail of a fixed bug: a player reported a bug with their address and ticked "Tell me when it's fixed" (`feedback.notify_fixed`), and the gamemaster marked it fixed. Short, one button to the game's page. Pure, so that the words
// are tested; the site's name, contact address and origin come from the app (`apps/web/src/lib/feedback-fixed-mail.ts`), and `routes/gamemaster/feedback` sends it through Loops, once, when the gamemaster presses "Mark fixed".
// The template of Loops, `feedback-fixed`, is written from the same words (`mail-templates.ts`). It is a transactional e-mail: one, to the player who asked for it, about their report.

/** How much of the player's report the e-mail quotes, so that they know which one it is. */
export const FEEDBACK_EXCERPT_LENGTH = 200

export type FeedbackFixedMailInput = {
  to: string
  /** The nickname the report was sent with, or empty for a plain "Hi". */
  name: string
  /** The player's report, quoted (cut to `FEEDBACK_EXCERPT_LENGTH`). */
  message: string
  /** The game's name and the address of its page (`<origin>/game/<slug>`). */
  game: { name: string; url: string }
}

/** The variables of the template in Loops: the greeting, the game's name, the start of the report and the address of the game's page. */
export type FeedbackFixedMailVariables = { greeting: string; game: string; report: string; link: string }

/** The start of a report, on one line, cut on a word with an ellipsis. */
export function feedbackExcerpt(message: string, max = FEEDBACK_EXCERPT_LENGTH): string {
  const line = message.replace(/\s+/g, " ").trim()
  if (line.length <= max) return line
  const cut = line.slice(0, max)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, "")}…`
}

/** The e-mail: the bug the player reported is fixed, what they wrote, the button to the game, and why they get it (they asked, once, for this report). */
export function feedbackFixedMailParts(site: Pick<MailSite, "siteName" | "contact" | "origin">, vars: FeedbackFixedMailVariables): MailFrame & { text: string } {
  const news = `You reported a bug in ${vars.game} and asked us to tell you when it was fixed. It is: the fix is live on ${site.siteName} now. Thank you for taking the time to write to us.`
  const quote = `You wrote: “${vars.report}”`
  const why = `You get this e-mail once, because you ticked "Tell me when it's fixed" when you sent your report. We won't write to you about it again.`
  return {
    subject: `The bug you reported in ${vars.game} is fixed`,
    preheader: `Thanks for telling us. You can play ${vars.game} again.`,
    title: "It's fixed",
    body: [mailParagraph(vars.greeting), mailParagraph(news), mailParagraph(quote, { small: true }), mailButton(`Play ${vars.game}`, vars.link), mailRule(), mailParagraph(why, { small: true, last: true })],
    text: [vars.greeting, "", news, "", quote, "", `Play ${vars.game}: ${vars.link}`, "", why, "", `Questions? Write to ${site.contact}.`].join("\n"),
  }
}

export function composeFeedbackFixedMail(site: MailSite, input: FeedbackFixedMailInput): MailMessage {
  const variables: FeedbackFixedMailVariables = { greeting: greeting(input.name), game: input.game.name, report: feedbackExcerpt(input.message), link: input.game.url }
  const parts = feedbackFixedMailParts(site, variables)
  return {
    to: input.to,
    template: "feedback-fixed",
    variables: { ...variables, greeting: plainVariable(variables.greeting), report: plainVariable(variables.report) },
    subject: parts.subject,
    text: parts.text,
    html: mailLayout(site, parts),
  }
}

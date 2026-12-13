import lists from "./loops-lists.json"

// The newsletter (`marketing_consents`, migration 0031): an opt-in of a member, never a default. Pure: the words the member agrees to, which the box of the sign-up and the switch of the settings show and the database keeps with the consent,
// and the mailing lists of Loops it goes to. The table and Loops are `server/newsletter.ts`.

/** Where the consent was given: the box of the sign-up (unticked), or the switch of the settings. */
export const NEWSLETTER_SOURCES = ["signup", "settings"] as const

export type NewsletterSource = (typeof NEWSLETTER_SOURCES)[number]

/** The words next to the box and the switch, which the member agrees to, kept with the consent: what they get, how often at most, and that it stops in one click. */
export const NEWSLETTER_CONSENT = "Send me the news of Play Board Games Online: new games and features, at most twice a month. Unsubscribe in one click."

/**
 * The ids of the mailing lists of Loops (made in its dashboard, Audience › Mailing lists, which its API cannot do; read with `GET /v1/lists` and written here): "Newsletter", the members who agreed to it, and "Game launches", the guests
 * who asked to be told when a game goes live. Not secrets. Empty until the lists exist: nothing is sent to Loops for a list with no id.
 */
export const LOOPS_LISTS: { newsletter: string; gameLaunches: string } = lists

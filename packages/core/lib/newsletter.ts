import lists from "./loops-lists.json"

// The newsletter (`marketing_consents`, migration 0031): an opt-in of a member, never a default. Pure: where it was agreed to (the words are `NEWSLETTER_CONSENTS` of `consents.ts`, in each language) and the mailing lists of Loops it goes to. The table and Loops are `server/newsletter.ts`.

/** Where the consent was given: the box of the sign-up (unticked), the switch of the settings, or the box (unticked) of the window that asks to accept new terms. */
export const NEWSLETTER_SOURCES = ["signup", "settings", "terms"] as const

export type NewsletterSource = (typeof NEWSLETTER_SOURCES)[number]

/**
 * The ids of the mailing lists of Loops (made in its dashboard, Audience › Mailing lists, which its API cannot do; read with `GET /v1/lists` and written here): "Newsletter", the members who agreed to it, and "Game launches", the guests
 * who asked to be told when a game goes live. Not secrets. Empty until the lists exist: nothing is sent to Loops for a list with no id.
 */
export const LOOPS_LISTS: { newsletter: string; gameLaunches: string } = lists

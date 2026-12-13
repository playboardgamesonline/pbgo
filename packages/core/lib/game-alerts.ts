// The games a member asked to be told about by e-mail when they go live (the "Notify me when it's live" button of a game to come, `game_alerts`, migration 0030). Pure: the words the member agrees to, which the button shows and the
// database keeps with the request, and what a request is, so that the route, the button and the tests read them the same way. The table and its reads are `server/game-alerts.ts`, the e-mail of a launch `launch-mail.ts`.

/** Where a request was made: the button of a game's page, or the settings (which only take one off, today). */
export const GAME_ALERT_SOURCES = ["game-page", "settings"] as const

export type GameAlertSource = (typeof GAME_ALERT_SOURCES)[number]

/** The words under the button, which the member agrees to by pressing it, and which the database keeps with the request (the game is the row's): one e-mail, for this game, and nothing else. The button shows these words and no others. */
export const GAME_ALERT_CONSENT = "We'll send you one e-mail when this game is live. Nothing else."

/** A game's slug as the catalog writes it (the same rule as the table's check): a game to come is in the catalog, not always in the registry, so the route takes any slug of that shape. */
export const isAlertSlug = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,62}$/.test(value)

/** A request as the settings list it: the game, and when it was made. */
export type GameAlert = { game: string; since: string }

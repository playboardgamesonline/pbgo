// The games a member asked to be told about by e-mail when they go live (the "Notify me when it's live" button of a game to come, `game_alerts`, migration 0030). Pure: the words the member agrees to, which the button shows and the
// database keeps with the request, and what a request is, so that the route, the button and the tests read them the same way. The table and its reads are `server/game-alerts.ts`, the e-mail of a launch `launch-mail.ts`.

/** Where a request was made: the button of a game's page, or the settings (which only take one off, today). */
export const GAME_ALERT_SOURCES = ["game-page", "settings"] as const

export type GameAlertSource = (typeof GAME_ALERT_SOURCES)[number]

/** The words under the button, which the member agrees to by pressing it, and which the database keeps with the request (the game is the row's): one e-mail, for this game, and nothing else. The button shows these words and no others. */
export const GAME_ALERT_CONSENT = "We'll send you one e-mail when this game is live. Nothing else."

/**
 * The words under the e-mail field of a guest (not signed in), which they agree to by sending it. Loops, which keeps the request, first e-mails them a link to confirm the address (double opt-in): nothing more is sent until they press it.
 */
export const GUEST_GAME_ALERT_CONSENT = "We'll e-mail you a link to confirm your address, then one e-mail when this game is live. Nothing else."

/** The public form of Loops that keeps a guest's request (on the list "Game launches", with Loops' double opt-in): its id, as in `https://app.loops.so/api/newsletter-form/<id>`. Not a secret: a web page would show it. */
export const LOOPS_LAUNCH_FORM = "cmxhlf4kp0efb0l4w9avdr3j4"

/** The contact property of Loops that lists, comma separated, the games a guest asked for: the campaign of a launch goes to the contacts of "Game launches" whose property holds the game. */
export const LAUNCH_ALERTS_PROPERTY = "launchAlerts"

/** The games of that property, with one more (each once, in the order asked). */
export function withLaunchAlert(current: unknown, game: string): string {
  const games = typeof current === "string" ? current.split(",").map((g) => g.trim()).filter(Boolean) : []
  return (games.includes(game) ? games : [...games, game]).join(",")
}

/** An e-mail address as a guest types it in: one @, a dot after it, no spaces or brackets, 254 characters at most (the same rule as the feedback's). */
export const isEmailAddress = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && /^[^\s@<>()",;:\\]{1,64}@[^\s@<>()",;:\\]{1,190}\.[^\s@<>()",;:\\]{2,}$/.test(value)

/** A game's slug as the catalog writes it (the same rule as the table's check): a game to come is in the catalog, not always in the registry, so the route takes any slug of that shape. */
export const isAlertSlug = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,62}$/.test(value)

/** A request as the settings list it: the game, and when it was made. */
export type GameAlert = { game: string; since: string }

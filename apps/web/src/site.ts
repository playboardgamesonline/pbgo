export { SITE_URL } from "@pbgo/core/lib/site-url"

/** The name of the site, in words: the title of its pages, its share cards, its legal notice and the line of the footer. */
export const SITE_NAME = "Play Board Games Online"

/** The year of the copyright line of the footer: the one the site opened in. */
export const COPYRIGHT_YEAR = 2026

/** Who built the site, and the page that credits them in the footer. */
export const AUTHOR = { name: "oré ˖ ࣪⊹)", url: "https://aurelienlouvel.space" }

export const SITE_DESCRIPTION = "Play board and card games online in your browser, with no download and for free, with friends and players from around the world. Pick a game, open a table, share the link."

/** Publisher of the site (legal notice); each game's own notice (toolbar menu) names it too. */
export const PUBLISHER = { name: "oré", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

/**
 * The sender of the e-mails that the site's own code sends (the link that reopens a deleted account, PLT-36): the name of the site and an address on the subdomain that Resend verified, the one Supabase Auth sends its
 * e-mails from too (`docs/accounts.md`, "Setting it up", 6). Nobody reads what is written to it: the replies go to `CONTACT`.
 */
export const MAIL_FROM = `${SITE_NAME} <no-reply@mail.playboardgamesonline.app>`

/**
 * Whether the Pricing page exists. There is no pricing to show yet (no paid plan is on sale, since the games are not licensed), so for now the page answers 404, the bar has no tab for it and the Billing settings have no way
 * to it. The page, its plans (`lib/plans.ts`) and the card (`PlanCard`) are kept: the day a plan is on sale, set this to true, rewrite the sentence of the Terms about the plans and the notes in `CLAUDE.md` and `docs/`.
 */
export const PRICING_OPEN = false

/**
 * Whether the Billing section of the settings exists. There is nothing to bill (no paid plan is on sale), so for now it has no entry in the settings and its address shows the 404 page. The section is kept, with its empty states: set this
 * to true the day a plan is on sale, and say so in `CLAUDE.md` and `docs/accounts.md`.
 */
export const BILLING_OPEN = false

/**
 * Whether the Notifications section of the settings exists. It holds the notice of a game that went live and the e-mails of the games a member asked for, so it is open. Set it to false to hide it again (no entry in the settings, the 404
 * page at its address), and say so in `CLAUDE.md` and `docs/accounts.md`.
 */
export const NOTIFICATIONS_OPEN = true

/**
 * Whether the browser notifications of PLT-24 (a game that waits for the member, a friend's invitation) have their rows in the Notifications section. Nothing shows one yet, so their switches would change nothing: hidden until PLT-24
 * shows them. Their choices are kept in the account all the same (`notifyTurn`, `notifyInvites`).
 */
export const BROWSER_NOTIFICATIONS_OPEN = false

/**
 * Whether the live games are in beta: every playable game wears a small "Beta" badge, on its card in the hub's lists and in the head of its page, and the search's suggestions say "Beta" where they
 * say nothing else ("New" wins). The owner's word (2026-12-09): the games that are out are still being polished. Set this to false the day they leave the beta, and say so in `docs/catalog.md`.
 */
export const LIVE_GAMES_IN_BETA = true

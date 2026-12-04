export const SLUG = "skull-king"

// Defaults, replaced by the /admin settings (Sanity document "settings")
export const NAME = "Skull King"

export const KEYWORDS = ["Skull King", "Skull King en ligne", "jeu de plis", "jeu de pirates", "jeu de cartes en ligne", "jeu de société en ligne", "jeu entre amis", "jeu gratuit", "multijoueur"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

export const STUDIO_URL = "https://skull-king.sanity.studio"

/**
 * The codes of the game's own refusals: the ones the engine throws that every game does not share (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn, unknown card, a bid out of range, the Tigress played undeclared…).
 * Skull King has one, the rule of following suit (booklet, p. 7): a suited card of another suit while the hand holds the lead suit. Its message is written in Sanity (Gamemaster › Copy › Errors; the seed in `content/data/texts.ts` drafts it).
 * `error-codes.test.ts` keeps this list and the engine in step, and `content/parity/engine.test.ts` this list and the seed.
 */
export const ERROR_CODES = ["MUST_FOLLOW_SUIT"]

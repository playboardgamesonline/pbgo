export const SLUG = "pili-pili"

// Defaults, replaced by the gamemaster settings (/gamemaster/<slug>, Sanity document "settings")
export const NAME = "Pili Pili"

export const KEYWORDS = ["Pili Pili", "Pili Pili en ligne", "jeu de plis", "jeu de paris", "jeu de cartes en ligne", "jeu de société en ligne", "jeu entre amis", "jeu gratuit", "multijoueur"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

/**
 * The codes of the game's own refusals: the ones the engine throws that every game does not share (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn, unknown card, a bet out of
 * range, a player who cannot be picked…). Pili Pili has four: the last bet that would make the total equal to the tricks (p. 4), a bet the mission forbids (p. 14), the same bet as the player before with No copy
 * (p. 18), and a card that is neither the highest nor the lowest with Highest or lowest (p. 19). Their messages are written in Sanity (Gamemaster › Copy › Errors). `error-codes.test.ts` keeps this list and the
 * engine in step.
 */
export const ERROR_CODES = ["BET_TOTAL", "BET_FORBIDDEN", "BET_COPY", "HIGHEST_OR_LOWEST"]

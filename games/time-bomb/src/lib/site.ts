export const SLUG = "time-bomb"

// Defaults, replaced by the /admin settings (Sanity document "settings")
export const NAME = "TimeBomb"

export const KEYWORDS = ["TimeBomb", "Time Bomb en ligne", "jeu de bluff", "jeu à rôles cachés", "jeu de cartes en ligne", "jeu de société en ligne", "jeu entre amis", "jeu gratuit", "multijoueur"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

export const STUDIO_URL = "https://time-bomb.sanity.studio"

/**
 * The codes of the game's own refusals: the ones the engine throws that every game does not share (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn, invalid target, game over…). TimeBomb has none: the engine
 * refuses a cut with the shared codes only (`TIME_BOMB_ERROR_CODES` of the engine), so nothing is worded in Sanity for it. `error-codes.test.ts` keeps this list and the engine in step.
 */
export const ERROR_CODES: string[] = []

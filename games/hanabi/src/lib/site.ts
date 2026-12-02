export const SLUG = "hanabi"

// Defaults, replaced by the /admin settings (Sanity document "settings")
export const NAME = "Hanabi"

export const KEYWORDS = ["Hanabi", "Hanabi en ligne", "jeu coopératif", "jeu de cartes", "feux d'artifice", "Antoine Bauza", "jeu de société en ligne", "jouer entre amis"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

export const STUDIO_URL = "https://hanabi.sanity.studio"

/**
 * The codes of the game's own refusals: the ones the engine throws that every game does not share (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn, unknown card, invalid target…). Hanabi has two, the
 * blue tokens of the box lid: information cannot be given with no blue token in the lid (2019 booklet, p. 3), and a card cannot be discarded while the 8 are in it (p. 4). Their messages are written in Sanity (Gamemaster › Copy › Errors; the seed in
 * `content/data/texts.ts` drafts them). `error-codes.test.ts` keeps this list and the engine in step.
 */
export const ERROR_CODES = ["NO_CLUE_TOKEN", "CLUE_TOKENS_FULL"]

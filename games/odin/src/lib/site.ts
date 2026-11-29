export const SLUG = "odin"

// Defaults, replaced by the /admin settings (Sanity document "settings")
export const NAME = "Odin"

export const KEYWORDS = ["Odin", "Odin en ligne", "jeu de défausse", "jeu de cartes viking", "jeu de cartes en ligne", "jeu de société en ligne", "jeu entre amis", "jeu gratuit", "multijoueur"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

export const STUDIO_URL = "https://odin-online.sanity.studio"

/**
 * The codes of the game's own refusals: the ones the engine throws that every game does not share (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn, unknown card, wrong phase…). Odin has five, the rules of a play
 * (rulebook, p. 1): a round starts with one card or the whole hand, the player who starts a round cannot pass, and a play on the set in the middle has as many cards or one more, of one number or one colour, worth more.
 * Their messages are written in Sanity (Gamemaster › Copy › Errors; the seed in `content/data/texts.ts` drafts them). `error-codes.test.ts` keeps this list and the engine in step.
 */
export const ERROR_CODES = ["LEAD_ONE_CARD", "CANNOT_PASS", "WRONG_COUNT", "NOT_A_SET", "TOO_LOW"]

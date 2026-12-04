export const SLUG = "trio"

// Defaults, replaced by the /admin settings (Sanity document "settings")
export const NAME = "Trio"

export const KEYWORDS = ["Trio", "Trio en ligne", "jeu de mémoire", "jeu de déduction", "jeu de cartes en ligne", "jeu de société en ligne", "jeu entre amis", "jeu gratuit", "multijoueur"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

export const STUDIO_URL = "https://trio-online.sanity.studio"

/**
 * The codes of the game's own refusals: the ones the engine throws that every game does not share (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn, a player who is not at the table, a number or a choice that is
 * not one…). Trio has three, the places and the hands a card cannot be revealed from (leaflet pp. 3–4; FAQ 7; open point 3): a place of the middle whose card was won in a trio, a card of the middle already face up in this turn, and a hand that
 * holds no card. Their messages are written in Sanity (Gamemaster › Copy › Errors; the seed in `content/data/texts.ts` drafts them). `error-codes.test.ts` keeps this list and the engine in step.
 */
export const ERROR_CODES = ["EMPTY_PLACE", "FACE_UP", "EMPTY_HAND"]

export const SLUG = "dnup"

// Defaults, replaced by the gamemaster settings (/gamemaster/<slug>, Sanity document "settings")
export const NAME = "dnup"

export const KEYWORDS = ["jeu de cartes en ligne", "jeu de société en ligne", "jeu entre amis", "jeu gratuit", "multijoueur"]

export const AUTHOR = { name: "oré", signature: "oré ˖ ࣪⊹", url: "https://ore.today" }

export const CONTACT = "hey@playboardgamesonline.app"

/**
 * The codes of the game's own refusals: the ones the engine throws that are not shared by every game (`SHARED_ERROR_CODES` of `@pbgo/engine-kit`, which the platform words: not your turn,
 * unknown card, wrong phase…). Their messages are written in Sanity (Gamemaster › Copy › Errors). `error-codes.test.ts` keeps this list and the engine in step.
 */
export const ERROR_CODES = [
  "MIXED_VALUES", // the cards played do not share one active value: they are not a set (p. 1)
  "SET_TOO_LOW", // a set of the same size and a value as high or higher is on the table (p. 1, action A)
  "VALUE_MISMATCH", // the card added does not have the value of the set (p. 2, action B)
  "ADD_TOO_LOW", // the set a card is added to meets a set of its new size and a value as high or higher (p. 2, action B)
]

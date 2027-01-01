/** A game as it is called: its name, which is the English one and the one every language reads that has none of its own, and its names in the languages that call it otherwise ("Omens" is "Présages" in French). */
export type NamedGame = { name: string; names?: Readonly<Partial<Record<string, string>>> }

/** What a game is called in a language: its own name there, else the English one. Any code is taken (a page of the hub is in one of thirteen languages, and a game may have a name in none). */
export const gameNameIn = (game: NamedGame, language: string): string => game.names?.[language] ?? game.name

/**
 * The title of a game's own screens (the tab of its board, its web manifest) in a language: the title its Sanity project gives it, which is one for every language, but for a game that is called otherwise in some
 * languages (`names` of its registry entry), which takes its name in the one asked.
 */
export const gameTitleIn = (game: NamedGame, title: string, language: string): string => (game.names ? gameNameIn(game, language) : title)

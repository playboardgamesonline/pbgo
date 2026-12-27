// A player has one table at a time, but a search of several games opens a lobby in each of them (`games.settings`, `search`), since the first one that fills is the one they play. The lists that span games show those lobbies as what they are for whoever opened them: one table, with several games.

/** A game of a table that has several: which one, its lobby and its picture, and whether the visitor may sit down at it. */
export type TableGame = { game: string; code: string; name: string; picture?: string; logo?: string; joinable: boolean }

/** The names of the games of a table, as one line. */
export const tableName = (games: readonly Pick<TableGame, "name">[]): string => games.map(({ name }) => name).join(", ")

/**
 * The tables of a list with those of one search (`searchOf`) brought together, in the order of the list: the first of them stands for them all, a lobby that has a seat free before one that has none, and `games` are the games of the table, its own first. A table of no search is alone.
 */
export function groupTables<T>(tables: readonly T[], { searchOf, joinable }: { searchOf: (table: T) => string | undefined; joinable: (table: T) => boolean }): { table: T; all: readonly T[] }[] {
  const groups = new Map<string | T, T[]>()
  for (const table of tables) {
    const key = searchOf(table) ?? table
    const group = groups.get(key)
    if (group) group.push(table)
    else groups.set(key, [table])
  }
  return [...groups.values()].map((group) => {
    const all = [...group.filter(joinable), ...group.filter((table) => !joinable(table))]
    return { table: all[0]!, all }
  })
}

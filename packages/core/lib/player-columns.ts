/**
 * From how many players the list of the players stands in two columns, and in three, which is the most (the owner, 2026-12-26). `rail` is the column of information beside the board, `corner` the corner of a phone or of a narrow window, where the list lies over the table and has less height: up to five players one column is the narrowest, and leaves the seat at the right its cards
 */
export const PLAYER_COLUMNS = { rail: [7, 13], corner: [6, 11] } as const

/** How many columns the list of `players` players has, in the column of information (`rail`) or in the corner of the screen */
export function playerColumns(players: number, rail: boolean): 1 | 2 | 3 {
  const [two, three] = rail ? PLAYER_COLUMNS.rail : PLAYER_COLUMNS.corner
  return players >= three ? 3 : players >= two ? 2 : 1
}

/** How many rows the list has then: the columns are filled one after the other, in seat order */
export const playerRows = (players: number, rail: boolean): number => Math.ceil(players / playerColumns(players, rail))

/** The symbols of the aid cards, in the order of the picture of the teams: the star, the moon and the diamond */
export const STAR = 0
export const MOON = 1
export const DIAMOND = 2

/** The symbol of team `team` at a table of `players` players: at five, the team of three has the diamond */
export const symbolOf = (team: number, players: number): number => (players === 5 && team === 1 ? DIAMOND : team)

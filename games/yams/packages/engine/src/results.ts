import { ranks, type Results } from "@pbgo/engine-kit"
import { totalsOf } from "./scoring"
import type { State } from "./types"

/** The ranking of a finished game: the highest total of the sheet wins; the detail is the upper part, its bonus, the lower part and the bonus Yam's */
export function results(state: State): Results {
  const sheets = state.players.map((player) => ({ player, ...totalsOf(player.scores, player.extra) }))
  const places = ranks(
    sheets.map((sheet) => sheet.total),
    "high",
  )
  return {
    players: sheets
      .map(({ player, upper, bonus, total }, seat) => {
        const lower = player.scores.slice(6).reduce<number>((a, b) => a + (b ?? 0), 0)
        const detail = [
          { key: "upper", points: upper },
          { key: "bonus", points: bonus },
          { key: "lower", points: lower },
          ...(player.extra > 0 ? [{ key: "extra", points: player.extra }] : []),
        ]
        return { playerId: player.id, total, rank: places[seat]!, detail }
      })
      .sort((a, b) => a.rank - b.rank),
    winners: sheets.filter((_, seat) => places[seat] === 1).map(({ player }) => player.id),
  }
}


import { expect, it } from "vitest"
import { GAME } from "./game"

const players = ["a", "b", "c", "d"].map((id) => ({ id, nickname: id }))
const state = GAME.setup({ players, options: {}, seed: 3 })

it("shows a player their hand and nobody else's", () => {
  const view = GAME.view(state, "b")
  expect(view.me!.hand.map((card) => card.id)).toEqual(state.hands[1])
  for (const id of [0, 2, 3].flatMap((seat) => state.hands[seat]!)) expect(JSON.stringify(view)).not.toContain(`"${id}"`)
  expect(GAME.view(state, null).me).toBeNull()
})

it("says which cards may be played on one's turn only", () => {
  const active = state.seats[state.leader]!
  expect(GAME.view(state, active).me!.playable).toHaveLength(12)
  const other = state.seats[(state.leader + 1) % 4]!
  expect(GAME.view(state, other).me!.playable).toEqual([])
})

it("never says who leads next when it is still to be drawn", () => {
  const between = { ...state, hands: state.hands.map(() => []), scores: [[5, 5, 9, 9]] }
  expect(GAME.view(between, "a").phase).toEqual({ kind: "between", next: null })
  expect(GAME.view({ ...between, scores: [[5, 6, 9, 12]] }, "a").phase).toEqual({ kind: "between", next: "a" })
})

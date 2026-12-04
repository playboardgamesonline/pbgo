import { CATALOGUE, type State, type TrioEvent, step } from "@trio/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/**
 * Tables of Trio for the tests of the board, rigged from numbers: the ids are the cards' places in the catalogue (`ids[i] = i`), so the three copies of the number n are the ids 3(n − 1) to 3(n − 1) + 2, given out in that order. Every card of the box is
 * placed, so the engine's own steps run on them. `hands` are the numbers of each seat's hand (sorted by the builder), `middle` the numbers of the places of the middle, the rest of the box going to the middle after them.
 */
export function tableOf({ hands, middle, turn = 0, spicy = false }: { hands: number[][]; middle: number[]; turn?: number; spicy?: boolean }): State {
  const next = new Map<number, number>()
  const take = (number: number) => {
    const copy = next.get(number) ?? 0
    next.set(number, copy + 1)
    if (copy > 2) throw new Error(`a fourth ${number}`)
    return 3 * (number - 1) + copy
  }
  const handIds = hands.map((hand) => [...hand].sort((a, b) => a - b).map(take))
  const middleIds: (number | null)[] = middle.map(take)
  // the rest of the box, into the middle, so that every id is somewhere
  for (let id = 0; id < CATALOGUE.length; id++) if (!handIds.flat().includes(id) && !middleIds.includes(id)) middleIds.push(id)
  return {
    options: { spicy },
    seats: hands.map((_, i) => `p${i}`),
    ids: CATALOGUE.map((_, i) => i),
    rng: 7,
    hands: handIds,
    middle: middleIds,
    shown: [],
    won: hands.map(() => []),
    turn,
  }
}

/** Plays the reveals in order, each by the player of the turn, and gives the state and the log they leave, a version per reveal, as the platform keeps it */
export function playOut(state: State, reveals: ({ place: number } | { target: string; end: "lowest" | "highest" })[], log: LogLine<TrioEvent>[] = []): { state: State; log: LogLine<TrioEvent>[] } {
  let now = state
  const lines = [...log]
  let v = lines.reduce((greatest, line) => Math.max(greatest, line.v), 0)
  for (const reveal of reveals) {
    const played = step(now, { type: "reveal", playerId: now.seats[now.turn]!, ...reveal })
    v += 1
    for (const entry of played.events) lines.push({ v, event: entry.event })
    now = played.state
  }
  return { state: now, log: lines }
}

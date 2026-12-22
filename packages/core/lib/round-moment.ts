import { useSyncExternalStore } from "react"

/**
 * The moment at the end of a round, on the table (`@pbgo/table`'s end of round: the cards gather into a pack, it goes to the draw pile, the table breathes, then the next deal): the table says when it starts and how long it lasts. The game has
 * moved on to the next round meanwhile, so what says whose turn it is waits for the moment to be over: the banner, the crown on the table, the sound of "your turn", the made-up players of the preview. A visitor who asks for less motion has
 * none
 */
let endsAt = 0
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The table starts the moment of the end of a round, for `seconds` from now, or says again how long it lasts; 0 ends it */
export function startRoundMoment(seconds: number): void {
  clearTimeout(timer)
  endsAt = seconds > 0 ? Date.now() + seconds * 1000 : 0
  if (endsAt) timer = setTimeout(() => startRoundMoment(0), seconds * 1000)
  for (const listener of listeners) listener()
}

/** Whether the moment of the end of a round is playing */
export const roundMomentPlays = (): boolean => endsAt > 0

/** The same for a component, drawn again when it starts and when it is over */
export function useRoundMoment(): boolean {
  return useSyncExternalStore(subscribe, roundMomentPlays, () => false)
}

/** Runs `run` once no end of a round is playing, at once when none is. Gives what calls it off */
export function afterRoundMoment(run: () => void): () => void {
  if (!roundMomentPlays()) {
    run()
    return () => {}
  }
  const stop = subscribe(() => {
    if (roundMomentPlays()) return
    stop()
    run()
  })
  return stop
}

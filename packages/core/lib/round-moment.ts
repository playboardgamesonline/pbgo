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

/** The first deal waits for the opening of the table (the camera, the plates, the draw pile), as the next ones wait for the end of a round */
let opens = false
let openingTimer: ReturnType<typeof setTimeout> | undefined

/** The table opens, and its first cards go out `seconds` from now; 0 when it is gone */
export function startOpeningMoment(seconds: number): void {
  clearTimeout(openingTimer)
  opens = seconds > 0
  if (opens) openingTimer = setTimeout(() => startOpeningMoment(0), seconds * 1000)
  for (const listener of listeners) listener()
}

/** Whether the cards that were dealt have not gone out yet: the table opens, or puts a round away. What tells the deal in words waits with them */
export const dealWaits = (): boolean => opens || roundMomentPlays()

/** The same for a component, drawn again when they go out */
export function useDealWaits(): boolean {
  return useSyncExternalStore(subscribe, dealWaits, () => false)
}

/**
 * Nobody plays before the table is ready: from the moment the start screen goes to the last card of the deal, and while a round is put away and the next one dealt. The table says how long (`holdPlay`), each card dealt meanwhile holds it until it
 * lands, and everything a player acts with reads it: the cards take no press and do not light up, the canvas takes no pointer, the keyboard has nothing to land on, and a move is not sent (`useMoves`)
 */
let heldUntil = 0
let holdTimer: ReturnType<typeof setTimeout> | undefined

/** Holds the play for `seconds` from now at least: a hold already longer stays as it is */
export function holdPlay(seconds: number): void {
  const until = Date.now() + seconds * 1000
  if (seconds <= 0 || until <= heldUntil) return
  heldUntil = until
  clearTimeout(holdTimer)
  holdTimer = setTimeout(releasePlay, seconds * 1000)
  for (const listener of listeners) listener()
}

/** The play is open at once: the table went away, or its opening is cut short */
export function releasePlay(): void {
  clearTimeout(holdTimer)
  heldUntil = 0
  for (const listener of listeners) listener()
}

/** Whether nobody may play yet: the table opens, puts a round away or deals */
export const playHeld = (): boolean => heldUntil > 0 || roundMomentPlays()

/** The same for a component, drawn again when the play is held and when it opens */
export function usePlayHeld(): boolean {
  return useSyncExternalStore(subscribe, playHeld, () => false)
}

/** For how many seconds more the play is held by the cards that were dealt: until the last one has landed */
export const playHeldFor = (): number => Math.max(0, (heldUntil - Date.now()) / 1000)

/** Runs `run` once the play is open (no opening, no end of a round, no deal playing), at once when it is. Gives what calls it off */
export function afterRoundMoment(run: () => void): () => void {
  if (!playHeld()) {
    run()
    return () => {}
  }
  const stop = subscribe(() => {
    if (playHeld()) return
    stop()
    run()
  })
  return stop
}

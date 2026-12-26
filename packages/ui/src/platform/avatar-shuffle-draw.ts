// What `AvatarShuffle` draws and what rolls past before it, apart from the drawing on the screen so that the tests read it.

type Random = () => number

const pick = <T,>(values: readonly T[], random: Random): T | undefined => values[Math.floor(random() * values.length)]

/** The next picture, at random among those that did not come up yet, never the one that is shown: once all of them were seen, they are all in again. Null when there is no other. `seen` is what to give back at the next draw. */
export function drawPicture(values: readonly string[], current: string | null, seen: readonly string[], random: Random = Math.random): { value: string; seen: string[] } | null {
  const others = values.filter((value) => value !== current)
  const fresh = others.filter((value) => !seen.includes(value))
  const value = pick(fresh.length > 0 ? fresh : others, random)
  if (value === undefined) return null
  const before = fresh.length > 0 ? seen : []
  return { value, seen: [...new Set([...before, ...(current === null ? [] : [current]), value])] }
}

/** The pictures of a reel, from the one that is shown to the one that was drawn, with others between them, never one twice in a row. */
export function reelOf(values: readonly string[], from: string | null, to: string, between = 10, random: Random = Math.random): (string | null)[] {
  const reel: (string | null)[] = [from]
  for (let index = 0; index < between; index++) {
    const last = reel[reel.length - 1]
    const next = pick(
      values.filter((value) => value !== last && (index < between - 1 || value !== to)),
      random,
    )
    if (next !== undefined) reel.push(next)
  }
  return [...reel, to]
}

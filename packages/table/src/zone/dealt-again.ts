import type { Key } from "react"

/** How many times each card of a zone was dealt to it by a new round, by its key */
export type TimesDealt = ReadonlyMap<Key, number>
export const NEVER_DEALT: TimesDealt = new Map()

/** Once a new round deals `keys` to the zone */
export function dealtAgain(times: TimesDealt, keys: readonly Key[]): TimesDealt {
  if (keys.length === 0) return times
  const next = new Map(times)
  for (const key of keys) next.set(key, (next.get(key) ?? 0) + 1)
  return next
}

/** The key a card is drawn under: another one each time a new round deals it, so that a card a player held at the end of a round, and is dealt again, is not taken for one that stayed in their hand */
export const zoneKey = (key: Key, times: TimesDealt): Key => {
  const dealt = times.get(key)
  return dealt === undefined ? key : `${String(key)}~${dealt}`
}

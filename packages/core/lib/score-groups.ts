import type { SharedScore } from "@pbgo/engine-kit"

/** Players who stand together in the list of the players, with the score they share; `shared` is null for those who share none */
export type ScoreGroup<P> = { players: P[]; shared: SharedScore | null }

/**
 * The players of a table as the list shows them: together with the ones they share a score with (`sharedScores` of the view), the groups in the order of their first player and each in seat order, so that a table with no shared
 * score is one group, in seat order. Players who share none stand together after the first of them.
 */
export function scoreGroups<P extends { id: string }>(players: readonly P[], sharedScores: readonly SharedScore[] = []): ScoreGroup<P>[] {
  const groups = new Map<SharedScore | null, P[]>()
  for (const player of players) {
    const shared = sharedScores.find((score) => score.players.includes(player.id)) ?? null
    groups.set(shared, [...(groups.get(shared) ?? []), player])
  }
  return [...groups].map(([shared, members]) => ({ players: members, shared }))
}

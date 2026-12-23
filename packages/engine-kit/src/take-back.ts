import type { GameDefinition, PlayerAction } from "./contract"

/**
 * Whether the move that led from `before` to `after` may be taken back by the player who made it: the game says so (`GameDefinition.takeBack`), never for a game that is over, and never when the game says nothing. The platform adds its own
 * conditions, which are not the engine's: a normal table, a few seconds, nobody having moved since.
 */
export function canTakeBack<State, Action extends PlayerAction>(game: Pick<GameDefinition<State, Action, unknown, unknown, unknown>, "takeBack" | "isOver">, before: State, action: Action, after: State): boolean {
  return !!game.takeBack && !game.isOver(after) && game.takeBack(before, action, after)
}

/** What a view shows of the cards: the faces it holds, by what they are and never by their id (a card that goes back into hiding takes a new one), and how many times each is there. */
function facesIn(value: unknown, faces = new Map<string, number>()): Map<string, number> {
  if (Array.isArray(value)) for (const item of value) facesIn(item, faces)
  else if (value && typeof value === "object") {
    const card = value as Record<string, unknown>
    if (typeof card.id === "number") {
      const face = card.type ?? (card.family ? `${String(card.family)}/${String(card.role)}` : undefined)
      if (typeof face === "string") faces.set(face, (faces.get(face) ?? 0) + 1)
    }
    for (const item of Object.values(card)) facesIn(item, faces)
  }
  return faces
}

/**
 * What is wrong with a move that the game lets its player take back, for the tests of a game (`simulate`'s `onMove`): it must have told nobody anything that its player did not know before making it, or taking it back is a free look at a hidden card.
 * No stream of the state may have moved, and every face that a viewer sees after it and did not see before must be one that the player who moved could already see. `open` are the faces everybody saw earlier though no view shows them any more (the cards under the top of a face-up pile). Empty when nothing is wrong, and when the move cannot be taken back.
 */
export function takeBackProblems<State, Action extends PlayerAction>(
  game: Pick<GameDefinition<State, Action, unknown, unknown, unknown>, "takeBack" | "isOver" | "view">,
  { before, action, after, players, open = [] }: { before: State; action: Action; after: State; players: readonly string[]; open?: readonly string[] },
): string[] {
  if (!canTakeBack(game, before, action, after)) return []
  const problems: string[] = []
  const was = (before as { rng?: unknown }).rng
  if (was !== (after as { rng?: unknown }).rng) problems.push(`${action.type} drew from the shuffles and can be taken back`)
  const known = new Set([...facesIn(game.view(before, action.playerId)).keys(), ...open])
  for (const viewer of [...players, null]) {
    const seen = facesIn(game.view(before, viewer))
    for (const [face, count] of facesIn(game.view(after, viewer))) {
      if (count > (seen.get(face) ?? 0) && !known.has(face)) problems.push(`${action.type} showed ${face} to ${viewer ?? "a spectator"} and can be taken back, though ${action.playerId} had not seen it`)
    }
  }
  return problems
}

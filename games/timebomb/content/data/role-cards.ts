import type { SeedDoc } from "@pbgo/content-kit"
import { FACES_PER_TEAM, TEAM_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { TeamKey } from "../../apps/studio/schemaTypes/constants.ts"

/** The `_id` of a role card: `role-card-sherlock-1` to `role-card-sherlock-5`, `role-card-moriarty-1` to `role-card-moriarty-3`. */
export const roleCardId = (team: TeamKey, face: number) => `role-card-${team}-${face}`

/** A role card of the game: its team, the number of its face and its `_id`. */
export type RoleCardRef = { team: TeamKey; face: number; id: string }

/** The eight role cards (rulebook, p. 3), the Sherlock team first as the rulebook lists them, the faces of a team in the order of their numbers. */
export const ROLE_CARD_LIST: RoleCardRef[] = TEAM_KEYS.flatMap((team) =>
  Array.from({ length: FACES_PER_TEAM[team] }, (_, index) => ({ team, face: index + 1, id: roleCardId(team, index + 1) })),
)

/**
 * The seed documents of the eight role cards: the team and the face, nothing else. One card per face, so no quantity; no name, since the rulebook names none of the characters and the team carries the name. What a team wants
 * is the engine's, and the picture comes with the art.
 */
export function buildRoleCards(): SeedDoc[] {
  return ROLE_CARD_LIST.map(({ team, face, id }) => ({ _id: id, _type: "roleCard", team, face }))
}

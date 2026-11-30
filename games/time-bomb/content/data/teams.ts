import type { SeedDoc } from "@pbgo/content-kit"
import { TEAM_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { TeamKey } from "../../apps/studio/schemaTypes/constants.ts"
import { localeStringOf } from "./said.ts"
import type { Said } from "./said.ts"

/**
 * The name of each team. French: the rulebook's own words (pp. 3 to 5, "l'équipe Sherlock", "l'équipe Moriarty"), with the capital a name takes at the start of a label. English: the words of the rules spec
 * (docs/games/time-bomb/rules.md, Glossary), which translates the French rulebook; IELLO's English rulebook was not read, so the English is ours, for the owner to read.
 */
const NAMES: Record<TeamKey, Said> = {
  sherlock: { fr: "Équipe Sherlock", en: "Sherlock team" },
  moriarty: { fr: "Équipe Moriarty", en: "Moriarty team" },
}

/** The `_id` of a team: `team-sherlock`, `team-moriarty`. */
export const teamId = (key: TeamKey) => `team-${key}`

/** The seed documents of the two teams, the Sherlock team first as the rulebook lists them: the key and the name, nothing else. */
export function buildTeams(): SeedDoc[] {
  return TEAM_KEYS.map((key) => ({ _id: teamId(key), _type: "team", key, name: localeStringOf(NAMES[key]) }))
}

import { SHARED_EFFECTS, type SoundConfig } from "@pbgo/core/lib/sound-config"

/**
 * The effects Hanabi plays: the shared ones as they are (`SHARED_EFFECTS` of core: the cards of the table play `hover`, `select`, `slide` and `place` by themselves, the announcements `turn` and `victory`, the platform's buttons `click`), and none of its own
 * yet (the skill's default, until the game is playable and the owner asks). The files are not in the code: the owner uploads one for each effect in Gamemaster › Audio, and an effect with no file stays silent.
 */
export const SOUNDS = { effects: { ...SHARED_EFFECTS } } satisfies SoundConfig

declare const groupId: unique symbol

/**
 * The group a table is played by (`group` of `game_started` and `game_finished`): 16 lowercase hex characters, a hash that the server makes of the player ids of the table. A brand on a string, so that an event cannot be given any other text:
 * `groupIdOf` is the one way to get one.
 */
export type GroupId = string & { readonly [groupId]: true }

const GROUP = /^[0-9a-f]{16}$/

/** The value as a group id, or null when it is not one (anything that is not 16 lowercase hex characters). */
export function groupIdOf(value: unknown): GroupId | null {
  return typeof value === "string" && GROUP.test(value) ? (value as GroupId) : null
}

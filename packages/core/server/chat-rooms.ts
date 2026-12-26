import { createHmac } from "node:crypto"
import { type ChatAccess, chatAccessOf } from "@pbgo/engine-kit"
import type { GameBinding } from "../lib/binding"
import { chatChannel } from "../lib/chat"
import type { GameRow } from "./games"

/**
 * The private rooms of a game's chat (the Werewolves' at night, the dead's: `GameDefinition.chat`). A room is a Realtime channel of its own, which the server alone writes to, as the table's (migration 0038). The database lets a
 * browser read any channel of a chat whose name it knows, so the name of a room's channel holds a code that only the server can make, from its secret key: a player learns it from `GET …/chat` once the game lets them read the
 * room, and never before. A player who read a room once may still listen to it later (a name does not change during a game); what the rooms hold is what a chat says, never the state, and the Werewolves' room changes nothing a
 * Werewolf did not know.
 */

const SECRET = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY

/** The channel of the room `room` of a table, or `null` when the server has no secret to sign it with (no room then). */
export function roomChannel(slug: string, code: string, room: string): string | null {
  if (!SECRET) return null
  const sign = createHmac("sha256", SECRET).update(`chat-room:${slug}:${code}:${room}`).digest("hex").slice(0, 32)
  return `${chatChannel(slug, code)}:${room}:${sign}`
}

/** What a seated player may do in the chat of a table now: the game's rule while it is played, everything in the lobby (no state yet). */
export function chatAccess(binding: GameBinding, row: Pick<GameRow, "state" | "status">, playerId: string): ChatAccess {
  const game = binding.GAME
  if (!game || row.state === null || row.state === undefined) return { table: true, rooms: [] }
  return chatAccessOf(game, row.state, playerId)
}

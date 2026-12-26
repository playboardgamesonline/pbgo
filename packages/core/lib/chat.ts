/**
 * Chat constants shared by the client (`realtime.ts`, `components/game/chat.tsx`) and the chat API route.
 *
 * Messages and reactions go through `POST /api/<slug>/games/[code]/chat`: the server reads the player from the cookie,
 * then broadcasts on the chat channel. Clients only listen to the `*_SERVER_EVENT` events and never send them.
 */

export const CHAT_MAX_LENGTH = 200

/** Realtime channel of a table's chat (the slug keeps two games sharing a table code apart on the shared Supabase project). */
export const chatChannel = (slug: string, code: string) => `chat:${slug}:${code}`

/** Event names, broadcast by the server only: the channel is private, and the database gives a browser the right to read it and none to write to it (migration 0038). */
export const CHAT_SERVER_EVENT = "chat:server"
export const REACTION_SERVER_EVENT = "reaction:server"

/** Ids of the built-in reactions (`DEFAULT_REACTIONS` in `soundboard.ts`, keep in sync). A game adds its own through `REACTIONS` in its binding. */
export const DEFAULT_REACTION_IDS = ["clap", "laugh", "wow", "party", "evil", "sad", "fire", "love"] as const

/** A message: to the table's chat, or to one of the game's private rooms (`room`, its key). */
export type ChatMessage = { id: string; playerId: string; text: string; at: number; room?: string }
export type ChatReaction = { id: string; playerId: string; reaction: string }

/** Client-chosen id, used only to match the optimistic message with its broadcast. */
export const CHAT_ID = /^[A-Za-z0-9-]{1,64}$/

/** What a player may do in the chat now (`GET /api/<slug>/games/[code]/chat`): write at the table, and the private rooms they read, each with the name of its channel and whether they may write in it. */
export type ChatRooms = { table: boolean; rooms: { key: string; write: boolean; channel: string }[] }

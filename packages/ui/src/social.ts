// What the social panel of the navbar (`@pbgo/ui/platform/social-panel`) is made of beyond the friends (`./friends`): the conversations with them, the requests to be
// friends, and the time written on a message. No React in this file, so that it is tested as it is.

import type { Friend } from "./friends"
import { UI_WORDS, type SocialWords } from "./words"

/** A message of a conversation: who wrote it, what it says, and when (a date and a time, ISO 8601). */
export type Message = { id: string; from: "me" | "them"; text: string; at: string }

/** A conversation with a friend: the messages, the oldest first, and how many of theirs have not been read yet. */
export type Conversation = { id: string; friend: Friend; messages: readonly Message[]; unread: number }

/** A request to be friends that waits for an answer: to accept or decline when it came in, to cancel when it went out. */
export type FriendRequest = {
  id: string
  nickname: string
  tag: string
  /** Their picture; the initials of their name when there is none. */
  avatarUrl?: string | null
  direction: "incoming" | "outgoing"
}

/** What an invitation is for: a table of a game (PLT-109), the visitor's friend's group, or a request to join the visitor's own group (PLT-23). */
export type InvitationKind = "table" | "group" | "join"

type InvitationBase = {
  id: string
  nickname: string
  tag: string
  avatarUrl?: string | null
  expiresAt: string
}

/**
 * An invitation that waits for the visitor's answer: who sent it and until when (an ISO date). An invitation to a table names its game (the table itself is not named: its code is the server's); an invitation to a group, or a request of somebody to join the visitor's
 * group, names nothing more. A request to join is answered by any member of the group: the first answer is everybody's.
 */
export type Invitation = (InvitationBase & { kind: "table"; game: { slug: string; name: string } }) | (InvitationBase & { kind: "group" | "join" })

/** How long an invitation has left, in the one unit that fits, for its row: "2 min left", "under a minute left", "expired" once it has passed. `now` is a parameter so that it is tested. */
export function timeLeft(expiresAt: string, now: number = Date.now(), words: SocialWords = UI_WORDS.social): string {
  const seconds = Math.round((Date.parse(expiresAt) - now) / 1000)
  if (!(seconds > 0)) return words.expired
  if (seconds < 60) return words.underMinute
  return words.minutesLeft(Math.floor(seconds / 60))
}

/** The last message of a conversation, if it has any. */
export const lastMessage = (conversation: Conversation): Message | undefined => conversation.messages.at(-1)

/** The conversations, the one with the latest message first; those with no message are last. */
export function sortedConversations(conversations: readonly Conversation[]): Conversation[] {
  const at = (conversation: Conversation) => {
    const last = lastMessage(conversation)
    return last ? Date.parse(last.at) : Number.NEGATIVE_INFINITY
  }
  return [...conversations].sort((a, b) => at(b) - at(a))
}

/** How many messages wait to be read, in all the conversations. */
export const unreadOf = (conversations: readonly Conversation[]): number => conversations.reduce((total, conversation) => total + conversation.unread, 0)

/** How long ago, in the one unit that fits, for the list of messages: "now", "2m ago", "1h ago", "3d ago". `now` is a parameter so that it is tested. */
export function timeAgo(iso: string, now: number = Date.now(), words: SocialWords = UI_WORDS.social): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000))
  if (seconds < 60) return words.now
  if (seconds < 3600) return words.ago(Math.floor(seconds / 60), "m")
  if (seconds < 86400) return words.ago(Math.floor(seconds / 3600), "h")
  return words.ago(Math.floor(seconds / 86400), "d")
}

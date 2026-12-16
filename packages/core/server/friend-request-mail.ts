import "server-only"
import { after } from "next/server"
import { accountOf, DEFAULT_LANGUAGE, handleText, languageOf, preferencesOf, type Handle, type PlatformLanguage } from "@pbgo/accounts"
import type { MailMessage } from "../lib/mail-layout"
import { sendMail, type MailResult } from "./mail"
import { supabaseAdmin } from "./supabase"

// The e-mail of a friend request (`lib/friend-request-mail.ts`), sent once a request is written (`/api/hub/friends/request`, outcome `sent`). It goes only when the request really waits for the other member: a member who blocked the sender is
// answered `sent` too and has nothing written, so the request is read back first, and never tells the sender anything. It goes to a confirmed address, of an account that is not closed, whose member did not switch it off (`emailFriendRequests`).
// It is sent after the answer (`after`), so the sender never waits on Loops, and nothing of it reaches them: a failure is logged without an address.

/** The e-mail the app composes for one recipient (`apps/web/src/lib/friend-request-mail.ts`: the words are core's, the site's name, sender and origin the app's). */
export type FriendRequestComposer = (input: { to: string; name: string; friend: string; language: PlatformLanguage }) => MailMessage

/** Who the request goes to, as far as the e-mail is concerned: their address, name and language, or null when it must not be sent. */
export type FriendRequestRecipient = { email: string; name: string; language: PlatformLanguage }

/** The steps of the e-mail, which the tests replace. */
export type FriendRequestMailSteps = {
  /** The account of the member who goes by the handle. */
  target: (handle: Handle) => Promise<string | null>
  /** Whether the request from `sender` to `recipient` waits. */
  waits: (sender: string, recipient: string) => Promise<boolean>
  /** The recipient's address and name, when they take this e-mail. */
  recipient: (userId: string) => Promise<FriendRequestRecipient | null>
  /** The sender's handle (`Alex#0042`), from their profile. */
  senderHandle: (userId: string) => Promise<string | null>
  send: (mail: MailMessage) => Promise<MailResult>
}

async function target(handle: Handle): Promise<string | null> {
  const { data, error } = await supabaseAdmin().rpc("friend_target", { p_nickname: handle.nickname, p_tag: handle.tag })
  if (error) throw error
  return typeof data === "string" ? data : null
}

async function waits(sender: string, recipient: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin().from("friend_requests").select("sender").eq("sender", sender).eq("recipient", recipient).maybeSingle()
  if (error) throw error
  return data !== null
}

async function recipient(userId: string): Promise<FriendRequestRecipient | null> {
  const { data, error } = await supabaseAdmin().auth.admin.getUserById(userId)
  if (error || !data.user) return null
  const user = data.user
  if (!user.email || !user.email_confirmed_at) return null
  const banned = (user as { banned_until?: string | null }).banned_until
  if (banned && Date.parse(banned) > Date.now()) return null
  if (!preferencesOf(user).emailFriendRequests) return null
  return { email: user.email, name: accountOf(user).nickname, language: languageOf(user) ?? DEFAULT_LANGUAGE }
}

async function senderHandle(userId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin().from("profiles").select("nickname, tag").eq("user_id", userId).maybeSingle()
  if (error || !data) return null
  return handleText({ nickname: data.nickname as string, tag: data.tag as number })
}

const STEPS: FriendRequestMailSteps = { target, waits, recipient, senderHandle, send: (mail) => sendMail(mail) }

/** Sends the e-mail of the request the account just sent to the member who goes by `handle`, if it must go. Says what came of it; never throws. */
export async function mailFriendRequest(senderId: string, handle: Handle, compose: FriendRequestComposer, steps: FriendRequestMailSteps = STEPS): Promise<MailResult | "skipped"> {
  try {
    const to = await steps.target(handle)
    if (!to || to === senderId || !(await steps.waits(senderId, to))) return "skipped"
    const [who, friend] = await Promise.all([steps.recipient(to), steps.senderHandle(senderId)])
    if (!who || !friend) return "skipped"
    return await steps.send(compose({ to: who.email, name: who.name, friend, language: who.language }))
  } catch (error) {
    console.error(`Friend request e-mail not sent: ${error instanceof Error ? error.name : "unknown error"}`)
    return "failed"
  }
}

/** The same, after the answer has left: the sender never waits for it. */
export function mailFriendRequestLater(senderId: string, handle: Handle, compose: FriendRequestComposer): void {
  after(() => mailFriendRequest(senderId, handle, compose).then(() => undefined))
}

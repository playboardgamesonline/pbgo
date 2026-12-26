"use client"

import { Sent02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { MessageCircleIcon, SmilePlusIcon, XIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useId, useRef, useState } from "react"
import { cn } from "@pbgo/ui/utils"
import { useApi, useBinding } from "../../lib/binding-context"
import { CHAT_MAX_LENGTH, type ChatRooms } from "../../lib/chat"
import { openChat, openChatRoom, type ChatMessage } from "../../lib/realtime"
import { gameReactions, playReaction, prepareSoundboard, reactionLabel, type Reaction } from "../../lib/soundboard"
import { useMotion } from "../../lib/use-motion"
import { useText } from "../skin-provider"
import { useGame } from "./context"
import { ReactionWheelButton } from "./reaction-wheel"

const VISIBLE_MS = 9000
const KEEP = 40
const MIN_GAP_MS = 700
const REACTION_GAP_MS = 350
const PARTICLES = 9

type Particle = { id: string; emoji: string; x: number; drift: number; size: number; delay: number; duration: number }

function burst(emoji: string): Particle[] {
  return Array.from({ length: PARTICLES }, () => ({
    id: crypto.randomUUID(),
    emoji,
    x: 12 + Math.random() * 76,
    drift: (Math.random() - 0.5) * 90,
    size: 22 + Math.random() * 22,
    delay: Math.random() * 0.25,
    duration: 1.5 + Math.random() * 1.1,
  }))
}

/**
 * Chat of the game, bottom right, against the bottom edge of the screen like the table: the cookie banner floats over it (its `z-50`) until the visitor answers, and does not lift it. Messages show up then fade out; hovering or
 * typing brings the recent history back. It does not move when the social panel opens over it (`GameHud` is the `group/hud` that sees it).
 * The messages are text laid on the table with no pill behind them (`table-ink`), in the game's look, and so are the field, the palette of reactions and the toggle: the game's fonts, its dark surface and its accent.
 * Nicknames in the player's colour, as in the log. Realtime broadcast without storage (nothing is kept once the game is left).
 * Sending goes through the chat API route (author = player cookie); the channel is only listened to.
 *
 * A reaction is a message made of its emoji (and its sound). Lively games (`UI_THEME.motion`) also let the emojis float up the
 * screen; a calm game, or a visitor who prefers reduced motion, only gets the message.
 *
 * On a short viewport (a phone held sideways) the chat is two round buttons in the corner, for a thumb: the big one of the messages, which unfolds the field to its left, and over it the one of the reactions, which opens their wheel
 * (held, the finger slides to a reaction and lets go; tapped, the wheel stays to be tapped: `ReactionWheelButton`). The messages still show up above them.
 */
export function Chat({ className }: { className?: string }) {
  const t = useText()
  const { SLUG, REACTIONS: own, CHAT_ROOMS: roomNames } = useBinding()
  const api = useApi()
  const motionMode = useMotion()
  const reactions = gameReactions(own)
  const { game, nickname, color } = useGame()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState("")
  const [active, setActive] = useState(false)
  const [board, setBoard] = useState(false)
  // short viewport only: the input row is unfolded
  const [open, setOpen] = useState(false)
  const [particles, setParticles] = useState<Particle[]>([])
  const lastReaction = useRef(0)
  // The clock the messages fade by: it is read in the effect below, not while drawing, and ticks every second while a message still shows
  const [now, setNow] = useState(() => Date.now())
  const last = useRef(0)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const formId = useId()
  // ids of our own reactions, already played locally: their server broadcast is skipped
  const ownReactions = useRef(new Set<string>())
  // read by the realtime callback, which outlives a render
  const bursts = useRef(false)
  const lively = motionMode === "lively"
  useEffect(() => {
    bursts.current = lively
  }, [lively])
  const meId = game.meId
  // The private rooms of a game that has some (`CHAT_ROOMS`), and whether the player may write at the table now: asked again at each move of the table, since the step decides it
  const [access, setAccess] = useState<ChatRooms>({ table: true, rooms: [] })
  const [tab, setTab] = useState<string | null>(null)
  const hasRooms = roomNames !== undefined
  useEffect(() => {
    if (!hasRooms || !meId) return
    let live = true
    api
      .chatRooms(game.code)
      .then((rooms) => live && setAccess(rooms))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [hasRooms, meId, api, game.code, game.version])
  const channels = access.rooms.map((room) => `${room.key}=${room.channel}`).join(" ")
  useEffect(() => {
    if (!channels) return
    const opened = channels.split(" ").map((pair) => {
      const [key, channel] = pair.split("=") as [string, string]
      return openChatRoom(channel, key, (m) => setMessages((all) => (all.some((x) => x.id === m.id) ? all : [...all, m].slice(-KEEP))))
    })
    return () => opened.forEach((c) => c?.close())
  }, [channels])
  const room = tab === null ? null : (access.rooms.find((r) => r.key === tab) ?? null)
  const activeTab = room?.key ?? null
  const canWrite = room === null ? access.table : room.write
  const shownMessages = hasRooms ? messages.filter((m) => (m.room ?? null) === activeTab) : messages

  const showReaction = useCallback((playerId: string, reaction: Reaction, local: boolean) => {
    if (bursts.current) setParticles((all) => [...all, ...burst(reaction.emoji)].slice(-60))
    setMessages((all) => [...all, { id: crypto.randomUUID(), playerId, text: reaction.emoji, at: Date.now() }].slice(-KEEP))
    if (!local) playReaction(reaction)
  }, [])

  useEffect(() => {
    const c = openChat(
      SLUG,
      game.code,
      // our own messages are already shown (optimistic copy with the same id)
      (m) => setMessages((all) => (all.some((x) => x.id === m.id) ? all : [...all, m].slice(-KEEP))),
      (r) => {
        if (ownReactions.current.delete(r.id)) return
        const reaction = reactions.find((x) => x.id === r.reaction)
        if (reaction) showReaction(r.playerId, reaction, false)
      },
    )
    return () => c?.close()
  }, [SLUG, game.code, reactions, showReaction])

  // re-renders periodically so the messages fade out
  const recent = messages.some((m) => now - m.at < VISIBLE_MS)
  useEffect(() => {
    if (!recent) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [recent, messages])

  const history = active || open
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [messages.length, history])

  // unfolding the input row (short viewport) is typing intent
  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])

  function send(e: React.FormEvent) {
    e.preventDefault()
    const body = text.trim().slice(0, CHAT_MAX_LENGTH)
    if (!body || !meId || !canWrite || Date.now() - last.current < MIN_GAP_MS) return
    last.current = Date.now()
    const m: ChatMessage = { id: crypto.randomUUID(), playerId: meId, text: body, at: Date.now(), ...(activeTab === null ? {} : { room: activeTab }) }
    setMessages((all) => [...all, m].slice(-KEEP))
    setText("")
    // refused by the server (rate limit, left the game…): withdraw the message and give the text back
    api.chat(game.code, { id: m.id, text: body, ...(activeTab === null ? {} : { room: activeTab }) }).catch(() => {
      setMessages((all) => all.filter((x) => x.id !== m.id))
      setText((current) => current || body)
    })
  }

  const react = useCallback(
    (reaction: Reaction) => {
      if (!meId || !access.table || Date.now() - lastReaction.current < REACTION_GAP_MS) return
      lastReaction.current = Date.now()
      prepareSoundboard()
      playReaction(reaction)
      const id = crypto.randomUUID()
      ownReactions.current.add(id)
      showReaction(meId, reaction, true)
      api.chat(game.code, { id, reaction: reaction.id }).catch(() => ownReactions.current.delete(id))
    },
    [meId, access.table, showReaction, api, game.code],
  )

  // the palette stays open until a click elsewhere (moving from the button to an emoji no longer closes it)
  const boardRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!board) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) return void (e.key === "Escape" && setBoard(false))
      if (!boardRef.current?.contains(e.target as Node)) setBoard(false)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [board])

  if (!meId) return null
  return (
    <div
      // what players write is theirs: the recordings and the autocapture leave the whole chat out (`ph-no-capture`)
      className={cn(
        "ph-no-capture pointer-events-none fixed font-sans text-foreground right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 flex w-[min(22rem,calc(100vw-2.5rem))] flex-col gap-2",
        "short:right-[max(1rem,env(safe-area-inset-right))] short:bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
        open ? "short:w-[min(26rem,calc(100vw-2rem))]" : "short:w-72",
        // The social panel opens over this corner and the chat does not move: it is put away once the panel covers it
        "group-has-[[data-slot=social-dock][data-state=open]]/hud:invisible group-has-[[data-slot=social-dock][data-state=open]]/hud:transition-[visibility] group-has-[[data-slot=social-dock][data-state=open]]/hud:delay-250 group-has-[[data-slot=social-dock][data-state=open]]/hud:duration-0",
        // Under the column of information, a little wider than it: a sentence needs more room than a score
        "rail:right-6 rail:w-[calc(var(--rail)+3rem)]",
        className,
      )}
      data-chat-shown={(shownMessages.length > 0 && (history || recent)) || undefined}
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-12 h-72 overflow-visible short:h-48" aria-hidden>
        {particles.map((p) => (
          <motion.span
            key={p.id}
            className="absolute bottom-0 select-none"
            style={{ left: `${p.x}%`, fontSize: p.size }}
            initial={{ y: 0, x: 0, opacity: 0, scale: 0.4 }}
            animate={{ y: -240 - p.size * 2, x: p.drift, opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 0.9] }}
            transition={{ duration: p.duration, delay: p.delay, ease: "easeOut", times: [0, 0.15, 0.7, 1] }}
            onAnimationComplete={() => setParticles((all) => all.filter((x) => x.id !== p.id))}
          >
            {p.emoji}
          </motion.span>
        ))}
      </div>
      <div className={cn("relative h-60 [mask-image:linear-gradient(to_bottom,transparent_0%,black_55%)]", open ? "short:h-32" : "short:h-24", "rail:h-40")}>
      <ul
        ref={list}
        aria-live="polite"
        aria-label={t("chat")}
        className={cn(
          "pointer-events-auto absolute inset-x-0 bottom-0 flex max-h-full flex-col justify-end gap-1 overflow-y-auto pr-1 [scrollbar-width:none]",
          !history && "pointer-events-none",
        )}
      >
        {shownMessages.map((m) => {
          const shown = history || now - m.at < VISIBLE_MS
          return (
            <li
              key={m.id}
              className={cn(
                "table-ink w-fit max-w-full py-0.5 text-sm leading-snug text-foreground transition-opacity duration-700",
                shown ? "opacity-100" : "hidden opacity-0",
              )}
            >
              <span className="mr-1.5 font-semibold brightness-150" style={{ color: color(m.playerId) }}>
                {nickname(m.playerId)}
              </span>
              <span className="break-words">{m.text}</span>
            </li>
          )
        })}
      </ul>
      </div>
      {access.rooms.length > 0 && (
        <div role="tablist" aria-label={t("chat")} className={cn("pointer-events-auto flex flex-wrap justify-end gap-1", !open && "short:hidden")}>
          {[null, ...access.rooms.map((r) => r.key)].map((key) => (
            <button
              key={key ?? "table"}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setTab(key)}
              className={cn(
                "cursor-pointer rounded-full border border-foreground/20 bg-surface-dark/75 px-3 py-1 text-xs text-foreground backdrop-blur-md transition-colors hover:bg-surface-dark motion-reduce:transition-none",
                activeTab === key && "border-accent-game/70 bg-surface-dark",
              )}
            >
              {key === null ? t("chatTable") : (roomNames?.[key] ?? key)}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-end justify-end gap-2">
        <form
          id={formId}
          onSubmit={send}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className={cn(
            "pointer-events-auto flex min-w-0 flex-1 items-center gap-1 rounded-full border border-foreground/20 bg-surface-dark/75 backdrop-blur-md focus-within:border-accent-game/70 py-1 pr-1 pl-4 short:mb-1.5 short:py-2 short:opacity-100 opacity-80 transition-[opacity,border-color] duration-200 focus-within:opacity-100 hover:opacity-100 motion-reduce:transition-none",
            !open && "short:hidden",
          )}
        >
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setActive(true)}
            onBlur={() => setActive(false)}
            maxLength={CHAT_MAX_LENGTH}
            disabled={!canWrite}
            placeholder={canWrite ? t("chatPlaceholder") : t("chatClosed")}
            aria-label={canWrite ? t("chatPlaceholder") : t("chatClosed")}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-foreground/60"
          />
          <div ref={boardRef} className="relative short:hidden">
            <AnimatePresence>
              {board && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 bottom-full grid w-44 grid-cols-4 gap-1 rounded-3xl border border-foreground/20 bg-surface-dark/90 p-2 pb-2 backdrop-blur-md shadow-float [margin-bottom:0.35rem] before:absolute before:inset-x-0 before:-bottom-2 before:h-2 before:content-['']"
                >
                  {reactions.map((r) => (
                    <button key={r.id} type="button" title={reactionLabel(r, t)} aria-label={reactionLabel(r, t)} onClick={() => react(r)} className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-xl transition-transform hover:scale-125 hover:bg-foreground/10 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100">
                      {r.emoji}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <button type="button" aria-label={t("chatReactions")} aria-expanded={board} title={t("chatReactions")} onClick={() => { prepareSoundboard(); setBoard((b) => !b) }} className={cn("flex size-8 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10", board && "bg-foreground/10")}>
              <SmilePlusIcon className="size-4.5" strokeWidth={1.8} />
            </button>
          </div>
          <button type="submit" disabled={!text.trim() || !canWrite} aria-label={t("chatSend")} title={t("chatSend")} className="flex size-8 cursor-pointer items-center justify-center rounded-full text-foreground transition-opacity disabled:cursor-default disabled:opacity-30">
            <HugeiconsIcon icon={Sent02Icon} strokeWidth={1.8} className="size-4.5" />
          </button>
        </form>
        <div className="hidden shrink-0 flex-col items-center gap-2.5 short:flex">
          <ReactionWheelButton reactions={reactions} onReact={react} />
          <button
            type="button"
            data-hud="chat-toggle"
            aria-label={t("chat")}
            aria-expanded={open}
            aria-controls={formId}
            title={t("chat")}
            onClick={() => setOpen((o) => !o)}
            className="pointer-events-auto flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-foreground/20 bg-surface-dark/75 text-foreground shadow-float backdrop-blur-md transition-colors hover:bg-surface-dark motion-reduce:transition-none"
          >
            {open ? <XIcon className="size-5" strokeWidth={1.8} /> : <MessageCircleIcon className="size-5" strokeWidth={1.8} />}
          </button>
        </div>
      </div>
    </div>
  )
}

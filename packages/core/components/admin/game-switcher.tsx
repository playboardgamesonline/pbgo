"use client"

import { DashboardSquare01Icon, Search01Icon, Tick02Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { usePathname, useRouter } from "next/navigation"
import { type ReactNode, useMemo, useRef, useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Badge } from "@pbgo/ui/platform/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@pbgo/ui/platform/popover"
import { cn } from "@pbgo/ui/utils"
import { switchHref } from "../../lib/admin-nav"

/** A game as the gamemaster lists it: what the registry knows, without loading the game (the switcher lists all of them on every page). */
export type SwitcherGame = { slug: string; name: string; live: boolean }

/**
 * The game's icon from the catalog (`/api/catalog/<slug>/icon`, a small picture of the platform's image CDN), else the icon of its own tab (`/<slug>/icons/favicon`: a game that is not in the catalog, or has no
 * icon there), and the first letter of its name while it loads or when neither has one.
 */
export function GameMark({ game, size = "sm", className }: { game: { name: string; slug?: string }; size?: "default" | "sm" | "lg"; className?: string }) {
  const { slug } = game
  // The game and not a boolean: a mark that turns to another game asks the catalog first again
  const [absent, setAbsent] = useState<string>()
  const src = absent === slug ? `/${slug}/icons/favicon` : `/api/catalog/${slug}/icon`
  return (
    <Avatar size={size} className={className}>
      {slug && <AvatarImage src={src} alt="" loading="lazy" onLoadingStatusChange={(status) => status === "error" && setAbsent(slug)} />}
      <AvatarFallback>{([...game.name][0] ?? "").toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}

function GameLabel({ game }: { game: SwitcherGame }) {
  return (
    <>
      <GameMark game={game} />
      <span className="min-w-0 flex-1 truncate">{game.name}</span>
      {game.live && <Badge variant="secondary">Live</Badge>}
    </>
  )
}

function PlatformLabel() {
  return (
    <>
      <Avatar size="sm">
        <AvatarFallback>
          <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} className="size-3.5" />
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 truncate">Platform</span>
    </>
  )
}

/** Words compared whatever their case and accents. */
const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

/**
 * Header of the sidebar: the platform first (the whole site, its own pages), then every game of the registry, the live ones first, with a
 * search field at the top of the list (typing keeps the games whose name or slug holds the text; Enter opens the first, the arrows move
 * between them); the current one is ticked (`slug` null: the platform). Choosing a game stays on the same page of the sidebar (Mechanics
 * stays Mechanics) and goes to the game's first page when there is no such page to keep; choosing the platform goes to its dashboard.
 * `confirmLeave` asks before dropping unsaved changes.
 */
export function GameSwitcher({ games, slug, confirmLeave }: { games: SwitcherGame[]; slug: string | null; confirmLeave: () => boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const list = useRef<HTMLDivElement>(null)
  const current = games.find((g) => g.slug === slug)
  const sorted = useMemo(() => [...games].sort((a, b) => Number(b.live) - Number(a.live)), [games])
  const q = fold(query.trim())
  const shown = q ? sorted.filter((g) => fold(g.name).includes(q) || g.slug.includes(q)) : sorted
  const showPlatform = !q || fold("platform").includes(q)

  const go = (target: string | null) => {
    setOpen(false)
    if (target !== slug && confirmLeave()) router.push(switchHref(target, pathname))
  }
  const move = (from: HTMLElement | null, step: 1 | -1) => {
    const items = [...(list.current?.querySelectorAll<HTMLButtonElement>("[data-switch-item]") ?? [])]
    if (!items.length) return
    const at = from ? items.indexOf(from as HTMLButtonElement) : -1
    items[(at + step + items.length) % items.length]?.focus()
  }

  const item = (key: string, target: string | null, label: ReactNode, selected: boolean) => (
    <button
      key={key}
      type="button"
      data-switch-item=""
      onClick={() => go(target)}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault()
          move(e.currentTarget, e.key === "ArrowDown" ? 1 : -1)
        }
      }}
      className={cn(
        "flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm outline-none transition-colors duration-fast ease-standard hover:bg-accent focus-visible:bg-accent",
        selected && "bg-accent/60",
      )}
    >
      {label}
      {selected && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className="size-4 shrink-0" aria-hidden="true" />}
    </button>
  )

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setQuery("")
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Platform or game"
          className="flex h-9 w-full items-center gap-2 rounded-xl border text-left border-transparent bg-input/50 px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          {current ? <GameLabel game={current} /> : <PlatformLabel />}
          <HugeiconsIcon icon={UnfoldMoreIcon} strokeWidth={2} aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-0 rounded-2xl p-0">
        <label className="flex items-center gap-2 border-b px-3">
          <HugeiconsIcon icon={Search01Icon} strokeWidth={2} aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault()
                move(null, 1)
              } else if (e.key === "Enter") {
                e.preventDefault()
                if (shown[0]) go(shown[0].slug)
                else if (showPlatform) go(null)
              }
            }}
            placeholder="Search games..."
            aria-label="Search games"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>
        <div ref={list} className="flex max-h-96 flex-col gap-0.5 overflow-y-auto p-1.5">
          {showPlatform && item("@platform", null, <PlatformLabel />, !current)}
          {shown.map((game) => item(game.slug, game.slug, <GameLabel game={game} />, game.slug === slug))}
          {!showPlatform && shown.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">No game matches.</p>}
        </div>
      </PopoverContent>
    </Popover>
  )
}

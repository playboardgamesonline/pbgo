"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type ReactNode, type RefObject, useEffect, useRef } from "react"
import { GAMES } from "@pbgo/games/registry"
import type { FramedMessage, FramedTable } from "@pbgo/table/framed"
import { Logo } from "@pbgo/ui/platform/logo"
import { NavbarBrand } from "@pbgo/ui/platform/navbar"
import { Slider } from "@pbgo/ui/platform/slider"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"

// What the labs that tune the kit on the games' real boards share: the page (the board on the left, the controls on the right), the board itself, the choice of the game and the controls.

/** The games of the labs: the live ones, with their real boards */
export const LAB_GAMES = GAMES.filter((game) => game.live)
export type LabGame = (typeof LAB_GAMES)[number]

const LABS = [
  { href: "/docs/playground/transitions", label: "Transitions" },
  { href: "/docs/playground/ambience", label: "Ambience" },
  { href: "/docs/playground/motion", label: "Motion" },
] as const

const seatsOf = (game: LabGame) => ("players" in game ? game.players : { min: 2, max: 4 })

/** How many turns are played before the board is shown: enough for every place of the layout to hold something */
const turnsOf = (slug: string) => (slug === "skull-king" ? 22 : 8)

export function LabShell({ title, board, children }: { title: string; board: ReactNode; children: ReactNode }) {
  const path = usePathname()
  return (
    <div className="flex h-svh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b px-4">
        <NavbarBrand href="/docs" aria-label="Docs">
          <Logo className="h-6" />
        </NavbarBrand>
        <h1 className="mr-auto font-heading text-xl">{title}</h1>
        {LABS.filter((lab) => lab.href !== path).map((lab) => (
          <Link key={lab.href} href={lab.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            {lab.label}
          </Link>
        ))}
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="relative min-h-0 flex-1 max-lg:min-h-[55svh]">{board}</main>
        <aside aria-label="Controls" className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t p-5 lg:w-[26rem] lg:border-t-0 lg:border-l">
          {children}
        </aside>
      </div>
    </div>
  )
}

/**
 * The real board of a game: the made-up table of `/<slug>/preview/play` in a frame, which can be played, told what the lab sets (`table`) as it changes, and again each time a table is drawn there. `boards` is the start of its address: on
 * production the made-up tables are the gamemaster's, under the address their session is sent to
 */
export function LabBoard({ boards, game, players, deal, table, frame: given }: { boards: string; game: LabGame; players: number; deal: number; table: FramedTable; frame?: RefObject<HTMLIFrameElement | null> }) {
  const own = useRef<HTMLIFrameElement>(null)
  const frame = given ?? own
  const seats = seatsOf(game)
  const seated = Math.min(seats.max, Math.max(seats.min, players))
  useEffect(() => {
    const tell = () => {
      const message: FramedMessage = { type: "pbgo:table", table }
      frame.current?.contentWindow?.postMessage(message, window.location.origin)
    }
    const hear = (event: MessageEvent<{ type?: string } | null>) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "pbgo:table-ready") tell()
    }
    tell()
    window.addEventListener("message", hear)
    return () => window.removeEventListener("message", hear)
  }, [table, frame])
  return (
    <iframe
      ref={frame}
      key={`${game.slug}-${seated}-${deal}`}
      title={`${game.name}, a made-up game`}
      src={`${boards}/${game.slug}/preview/play?players=${seated}&turns=${turnsOf(game.slug)}&seed=${deal}&bare`}
      className="absolute inset-0 size-full"
    />
  )
}

/** The game whose board is shown, and how many sit at it */
export function GamePicker({ games, game, players, onPick, onPlayers }: { games: readonly LabGame[]; game: LabGame; players: number; onPick: (game: LabGame) => void; onPlayers: (players: number) => void }) {
  const seats = seatsOf(game)
  return (
    <>
      <Choice value={game.slug} options={games.map((one) => one.slug)} label={(slug) => games.find((one) => one.slug === slug)!.name} onPick={(slug) => onPick(games.find((one) => one.slug === slug)!)} />
      <Knob label="Players" value={Math.min(seats.max, Math.max(seats.min, players))} min={seats.min} max={seats.max} step={1} onChange={onPlayers} />
    </>
  )
}

export function Choice<T extends string>({ value, options, label = (one) => one, onPick }: { value: T; options: readonly T[]; label?: (option: T) => string; onPick: (option: T) => void }) {
  return (
    <ToggleGroup type="single" value={value} onValueChange={(next: string) => next && onPick(next as T)} variant="segmented" className="flex-wrap">
      {options.map((option) => (
        <ToggleGroupItem key={option} value={option} className="px-2 text-xs">
          {label(option)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function Knob({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <div className="flex justify-between gap-3">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">{step >= 1 ? value : value.toFixed(2)}</span>
      </div>
      <Slider min={min} max={max} step={step} value={[value]} onValueChange={(next: number[]) => onChange(next[0]!)} aria-label={label} />
    </div>
  )
}

export function Colour({ label, value, onPick }: { label: string; value: string; onPick: (color: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      {label}
      <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="h-8 w-12 cursor-pointer bg-transparent" />
    </label>
  )
}

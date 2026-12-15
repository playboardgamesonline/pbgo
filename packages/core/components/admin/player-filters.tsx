"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { Input } from "@pbgo/ui/platform/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@pbgo/ui/platform/select"
import { directoryHref, type DirectoryQuery } from "../../lib/player-directory"

type Option = { key: string; label: string; n: number }

const ALL = "all"

/**
 * The search and the filters of the gamemaster's list of every player: each change writes the address (`?q=&kind=&game=&country=&sort=`)
 * and the server draws the list again, back on its first page. The search waits a moment after the last key.
 */
export function PlayerFilters({ query, games, countries }: { query: DirectoryQuery; games: Option[]; countries: Option[] }) {
  const router = useRouter()
  const path = usePathname()
  const [pending, start] = useTransition()
  const [text, setText] = useState(query.q)

  const go = (change: Partial<DirectoryQuery>) =>
    start(() =>
      router.replace(directoryHref(path, query, { ...change, page: 1 }), {
        scroll: false,
      }),
    )

  useEffect(() => {
    if (text.trim() === query.q) return
    const timer = setTimeout(() => go({ q: text.trim() }), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the text starts a search; `go` is new on every drawing
  }, [text])

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search a nickname…" aria-label="Search a player" className="w-56" />
      <Select value={query.kind} onValueChange={(v) => go({ kind: v as DirectoryQuery["kind"] })}>
        <SelectTrigger aria-label="Kind of player">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Members and guests</SelectItem>
          <SelectItem value="member">Members</SelectItem>
          <SelectItem value="guest">Guests</SelectItem>
        </SelectContent>
      </Select>
      <Select value={query.game || ALL} onValueChange={(v) => go({ game: v === ALL ? "" : v })}>
        <SelectTrigger aria-label="Game played">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Every game</SelectItem>
          {games.map((g) => (
            <SelectItem key={g.key} value={g.key}>
              {g.label} ({g.n})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={query.country || ALL} onValueChange={(v) => go({ country: v === ALL ? "" : v })}>
        <SelectTrigger aria-label="Country">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Every country</SelectItem>
          {countries.map((c) => (
            <SelectItem key={c.key} value={c.key}>
              {c.label} ({c.n})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={query.sort} onValueChange={(v) => go({ sort: v as DirectoryQuery["sort"] })}>
        <SelectTrigger aria-label="Order">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="recent">Seen last</SelectItem>
          <SelectItem value="games">Most tables</SelectItem>
          <SelectItem value="new">Newest</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

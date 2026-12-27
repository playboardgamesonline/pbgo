"use client"

import { useImperativeHandle, useRef, useState, type Ref } from "react"
import type { AnyProvider } from "@pbgo/accounts"
import { Button } from "@pbgo/ui/platform/button"
import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@pbgo/ui/platform/dropdown-menu"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import type { TableGame } from "@/lib/table-games"
import { useJoinTable } from "./join-table"

type Join = (code: string) => Promise<boolean>

/** The join of one game and the windows it may open: the join is a hook of its game, so a table of several games has one of these for each, outside the menu, which closes on a pick. */
function GameJoin({ game, signedIn, providers, ref }: { game: string; signedIn: boolean; providers: readonly AnyProvider[] | null; ref: Ref<Join> }) {
  const { join, dialogs } = useJoinTable(game, signedIn, { providers })
  useImperativeHandle(ref, () => join, [join])
  return <>{dialogs}</>
}

/** The Join button of an open table in a list that spans games: it sits the visitor down and takes them there. A table of several games (a search of several, `groupTables`) asks which one first, in a menu of the games that have a seat free. */
export function JoinTableButton({ games, signedIn, providers = null, label, className }: { games: readonly TableGame[]; signedIn: boolean; providers?: readonly AnyProvider[] | null; /** What a screen reader is told in place of "Join" */ label?: string; className?: string }) {
  const words = useUiWords()
  const joins = useRef(new Map<string, Join>())
  const [joining, setJoining] = useState(false)
  const open = games.filter((game) => game.joinable)
  const press = async ({ game, code }: TableGame) => {
    setJoining(true)
    try {
      await joins.current.get(game)?.(code)
    } finally {
      setJoining(false)
    }
  }
  const first = open[0]
  if (!first) return null
  return (
    <>
      {open.length === 1 ? (
        <Button size="sm" className={className} disabled={joining} aria-label={label} onClick={() => void press(first)}>
          {words.lobby.join}
        </Button>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className={className} disabled={joining} aria-label={label}>
              {words.lobby.join}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            {open.map((game) => (
              <DropdownMenuItem key={game.game} onSelect={() => void press(game)}>
                <CoverTile className="aspect-4/3 h-8 w-auto" picture={game.picture} logo={game.logo} />
                {game.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {open.map(({ game }) => (
        <GameJoin
          key={game}
          game={game}
          signedIn={signedIn}
          providers={providers}
          ref={(join: Join | null) => {
            if (join) joins.current.set(game, join)
            else joins.current.delete(game)
          }}
        />
      ))}
    </>
  )
}

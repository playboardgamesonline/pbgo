import { CoverTile } from "@pbgo/ui/platform/cover-tile"
import { cn } from "@pbgo/ui/utils"
import type { TableGame } from "@/lib/table-games"

/** The most covers a table of several games shows: its name says them all. */
const MOST_COVERS = 4

/** The picture of an open table in a list that spans games: the cover of its game, and for a table of several games a cover for each, four at the most, side by side in the same frame. Its height is the caller's (`className`). */
export function TableCover({ games, className }: { games: readonly TableGame[]; className?: string }) {
  const shown = games.slice(0, MOST_COVERS)
  if (shown.length < 2) return <CoverTile className={cn("aspect-4/3 w-auto", className)} picture={shown[0]?.picture} logo={shown[0]?.logo} />
  return (
    <span className={cn("grid aspect-4/3 w-auto shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded-tile", className)}>
      {shown.map(({ game, picture, logo }, index) => (
        <CoverTile key={game} className={cn("size-full rounded-none", shown.length === 3 && index === 0 && "row-span-2")} picture={picture} logo={logo} />
      ))}
    </span>
  )
}

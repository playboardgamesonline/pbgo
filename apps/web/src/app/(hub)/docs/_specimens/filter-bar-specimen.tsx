"use client"

import { useState } from "react"
import { HourglassIcon, Medal01Icon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { Button } from "@pbgo/ui/platform/button"
import { DialFigure, FilterBar, FilterCount, FilterMore, FilterSection, FilterSegment, FilterSubmit, FilterTiles, SeatsFigure } from "@pbgo/ui/platform/filter-bar"
import { SearchField } from "@pbgo/ui/platform/search-field"

const PLAYERS = [1, 2, 3, 4, 5, 6, 7, 8]
const MINUTES = [10, 15, 20, 30, 45, 55]
const LEVELS = ["Easy", "Medium", "Hard"]

/** The bar of a list, on picks of its own: nothing is searched or filtered. */
export function FilterBarSpecimen() {
  const [query, setQuery] = useState("")
  const [players, setPlayers] = useState<number | null>(4)
  const [minutes, setMinutes] = useState<number | null>(null)
  const [level, setLevel] = useState<string | null>(null)
  return (
    <FilterBar>
      <SearchField bare aria-label="Search" placeholder="Search..." value={query} onValueChange={setQuery} clearLabel="Clear the search" className="md:h-full md:pl-6" />
      <FilterSegment icon={UserMultipleIcon} label="Players" any="Any" value={players === null ? undefined : `${players} players`} onClear={() => setPlayers(null)} clearLabel="Clear" className="max-md:hidden">
        {(close) => (
          <FilterTiles
            label="Players"
            className="grid-cols-4"
            tiles={PLAYERS.map((count) => ({ value: count, figure: <SeatsFigure count={count} />, says: `${count} players` }))}
            picked={players === null ? [] : [players]}
            onToggle={(count) => {
              setPlayers(count === players ? null : count)
              close()
            }}
          />
        )}
      </FilterSegment>
      <FilterMore label="More filters" counts={<FilterCount count={(minutes === null ? 0 : 1) + (level === null ? 0 : 1)} />}>
        {(close) => (
          <>
            <FilterSection icon={HourglassIcon} label="Duration">
              <FilterTiles label="Duration" className="grid-cols-6" tiles={MINUTES.map((value) => ({ value, label: `${value}′`, figure: <DialFigure minutes={value} className="size-8" /> }))} picked={minutes === null ? [] : [minutes]} onToggle={(value) => setMinutes(value === minutes ? null : value)} />
            </FilterSection>
            <FilterSection icon={Medal01Icon} label="Level">
              <FilterTiles inline label="Level" className="grid-cols-3" tiles={LEVELS.map((value) => ({ value, label: value }))} picked={level === null ? [] : [level]} onToggle={(value) => setLevel(value === level ? null : value)} />
            </FilterSection>
            <Button type="button" size="lg" className="self-end" onClick={close}>
              Show 12 games
            </Button>
          </>
        )}
      </FilterMore>
      <FilterSubmit className="max-md:hidden">Search</FilterSubmit>
    </FilterBar>
  )
}

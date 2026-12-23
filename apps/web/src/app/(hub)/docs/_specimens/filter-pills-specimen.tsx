"use client"

import { useState } from "react"
import { Medal01Icon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { FilterChoices, FilterPill, FilterRow, FilterToggle } from "@pbgo/ui/platform/filter-pill"
import { SearchField } from "@pbgo/ui/platform/search-field"

const PLAYERS = [2, 3, 4, 5, 6, 7, 8]
const LEVELS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

/** The field and the pills of a list, on picks of their own: nothing is searched or filtered. */
export function FilterPillsSpecimen() {
  const [query, setQuery] = useState("")
  const [players, setPlayers] = useState<number | null>(4)
  const [level, setLevel] = useState<string | null>(null)
  const [isNew, setIsNew] = useState(false)
  return (
    <div className="flex w-full flex-col gap-3">
      <SearchField aria-label="Search" placeholder="Search..." value={query} onValueChange={setQuery} clearLabel="Clear the search" className="flex-none" />
      <FilterRow aria-label="Filters">
        <FilterPill icon={UserMultipleIcon} label="Players" value={players === null ? undefined : `${players} players`} onClear={() => setPlayers(null)} clearLabel="Clear">
          <FilterChoices title="Players" choices={PLAYERS.map((count) => ({ value: count, label: count, says: `${count} players` }))} picked={players} onPick={setPlayers} />
        </FilterPill>
        <FilterPill icon={Medal01Icon} label="Level" value={LEVELS.find((one) => one.value === level)?.label} onClear={() => setLevel(null)} clearLabel="Clear">
          <FilterChoices title="Level" columns={1} choices={LEVELS} picked={level} onPick={setLevel} />
        </FilterPill>
        <FilterToggle pressed={isNew} onPressedChange={setIsNew}>
          New
        </FilterToggle>
      </FilterRow>
    </div>
  )
}

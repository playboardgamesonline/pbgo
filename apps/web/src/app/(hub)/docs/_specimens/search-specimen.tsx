"use client"

import { useState } from "react"
import { AnimatePresence } from "motion/react"
import { HourglassIcon, Medal01Icon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { Button } from "@pbgo/ui/platform/button"
import { DialFigure, FilterButton, FilterCount, FilterSection, FilterTiles, SeatsFigure } from "@pbgo/ui/platform/filters"
import { NavbarSearch } from "@pbgo/ui/platform/navbar"
import { SearchField, SearchKindSuggestion, SearchSuggestionGroup, SearchSuggestions, SearchSuggestionsAll } from "@pbgo/ui/platform/search-field"
import { SearchWindow, SearchWindowFoot } from "@pbgo/ui/platform/search-window"

const PLAYERS = [1, 2, 3, 4, 5, 6, 7, 8]
const MINUTES = [10, 15, 20, 30, 45, 55]
const LEVELS = ["Easy", "Medium", "Hard"]

/** The button of the navbar and the window it opens, on picks of its own: nothing is searched. */
export function SearchSpecimen() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [filtering, setFiltering] = useState(true)
  const [players, setPlayers] = useState<number | null>(4)
  const [minutes, setMinutes] = useState<number | null>(null)
  const [level, setLevel] = useState<string | null>(null)
  const picks = [players, minutes, level].filter((pick) => pick !== null).length
  const close = () => setOpen(false)
  return (
    <>
      <div data-slot="specimen-search">
        <NavbarSearch aria-label="Search" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          Search
        </NavbarSearch>
      </div>
      <AnimatePresence>{open && <SearchWindow
        key="search"
        onClose={close}
        from="[data-slot=specimen-search]"
        label="Search"
        field={
          <>
            <SearchField bare autoFocus aria-label="Search" placeholder="Search..." value={query} onValueChange={setQuery} onSearch={close} clearLabel="Clear the search" className="h-full" />
            <FilterButton aria-label="Filters" aria-expanded={filtering} onClick={() => setFiltering(!filtering)}>
              <FilterCount count={picks} />
            </FilterButton>
          </>
        }
        foot={
          filtering && (
            <SearchWindowFoot>
              <Button type="button" size="lg" className="ms-auto" onClick={close}>
                Show 12 games
              </Button>
            </SearchWindowFoot>
          )
        }
      >
        {filtering ? (
          <div className="flex flex-col gap-7 p-3">
            <FilterSection icon={UserMultipleIcon} label="Players">
              <FilterTiles
                label="Players"
                className="grid-cols-4 md:grid-cols-8"
                tiles={PLAYERS.map((count) => ({ value: count, figure: <SeatsFigure count={count} className="size-14" />, says: `${count} players` }))}
                picked={players === null ? [] : [players]}
                onToggle={(count) => setPlayers(count === players ? null : count)}
              />
            </FilterSection>
            <FilterSection icon={HourglassIcon} label="Duration">
              <FilterTiles label="Duration" className="grid-cols-6" tiles={MINUTES.map((value) => ({ value, label: `${value}′`, figure: <DialFigure minutes={value} className="size-8" /> }))} picked={minutes === null ? [] : [minutes]} onToggle={(value) => setMinutes(value === minutes ? null : value)} />
            </FilterSection>
            <FilterSection icon={Medal01Icon} label="Level">
              <FilterTiles inline label="Level" className="grid-cols-3" tiles={LEVELS.map((value) => ({ value, label: value }))} picked={level === null ? [] : [level]} onToggle={(value) => setLevel(value === level ? null : value)} />
            </FilterSection>
          </div>
        ) : (
          <SearchSuggestions aria-label="Suggestions">
            <SearchSuggestionGroup heading="Games" end={<SearchSuggestionsAll onClick={close}>Show 12 games</SearchSuggestionsAll>}>
              <SearchKindSuggestion href="#" icon={UserMultipleIcon} title="Two-player games" active onClick={(event) => { event.preventDefault(); close() }} />
            </SearchSuggestionGroup>
          </SearchSuggestions>
        )}
      </SearchWindow>}</AnimatePresence>
    </>
  )
}

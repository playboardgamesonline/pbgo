"use client"

import * as React from "react"
import { ArrowDown01Icon, InfinityIcon, LockIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { cn } from "../utils"
import { initials } from "../friends"
import { paceLabel, SPEEDS, type Pace } from "../tables"
import { slotColumns } from "../play-zone"
import { Badge } from "./badge"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible"
import { Label } from "./label"
import { RadioGroup, RadioGroupItem } from "./radio-group"
import { Switch } from "./switch"
import { ToggleGroup, ToggleGroupItem } from "./toggle-group"
import { useUiWords } from "./ui-words"

// The settings of a game's lobby, under the seats in its panel (`LobbyDetail`, and the space that opens one): how fast it is played, what it is played with and whether it has helpers. The speed of the game is a segmented toggle of four, in this order and in one container as wide as the settings: no timer (an icon alone, an
// infinity, narrower), then slow, normal and fast (`SPEEDS`) of the same width, the thumb behind the one that is picked gliding to the next when another is; then come the game's expansions, each a card with a small checkbox, its picture, in the shape of its source, and at the right of the picture its name, its description and what it changes about the game, and, for an expansion that has settings of its own, a button that unrolls them; and, last, the helpers, the aids that a player may have while they play: a title like the others and a row for each that the game offers, with what it is called, what it does and a switch. A visitor who sets them (`editable`: the lobby
// is theirs) picks a speed, ticks an expansion to choose it or to leave it and switches the helpers; one who reads a table of the list has the same slider, which cannot be pressed, and sees only what it is played with besides (a pace that is not on the slider, a table played a day a turn, is said in words). How many may play and who may join are not here: the number of players is above the seats
// (`LobbyPlayers`) and who may join is the button at the top right of the panel (`LobbyAccess`). Every table counts for the leaderboard and none can be looked on at, so neither is a setting. The panel keeps what it shows while it is open; `onChange` is how the page keeps it (the speed is a setting of the
// table, PLT-21; the expansions and the helpers are the engine's options, when the game has one of that name).

/** A setting that a switch has on or off, as a row: what it is called ("Show the score calculation"), in one line of text. Its `id` is the game's own, which the table will carry. */
type SettingOption = { id: string; label: string }

/** A helper of a game, an aid that a player may have while they play: a setting of the lobby with a row of its own. */
type HelperOption = SettingOption

/**
 * A mode of a game, a rule a table is played with or without (Trio's Spicy mode): drawn as the card of an expansion, with its name (`label`), what it changes (`description`, in the language it was found in) and its picture, the cards it is played with, in the
 * shape of its source (`coverUrl`, `coverRatio`; the initials of its name when it has none).
 */
type ModeOption = SettingOption & { description?: { text: string; language: string } | null; coverUrl?: string | null; coverRatio?: number | null; iconUrl?: string | null }

/** A figure that an expansion changes, with the icon that the head of the game's page gives that figure ("2–6 players", "Ages 10+"). */
type ExpansionFact = { icon: IconSvgElement; text: string }

/** A category that an expansion brings, as a tag with the icon of that category. */
type ExpansionTag = { label: string; icon: IconSvgElement }

/**
 * An expansion of a game that a table may be played with: what it is called, its pictures, its cover and the front of its box (the one that is drawn is the cover, else the box; a stand-in with its initials when it has neither), each with its shape, its width over its height, when the page knows it,
 * so that its card has the shape of its source before the picture has arrived; its description, in the language it was found in; the figures that it changes, only those that differ from its game's, each with its icon (`facts`: "2–6 players"); the categories
 * that it brings, each a tag with its icon (`tags`); and, for an expansion that has some, its own settings (`settings`), which its card shows under a button when it is chosen.
 */
type ExpansionOption = {
  id: string
  name: string
  description?: { text: string; language: string } | null
  facts?: readonly ExpansionFact[]
  tags?: readonly ExpansionTag[]
  settings?: readonly SettingOption[]
  coverUrl?: string | null
  coverRatio?: number | null
  boxUrl?: string | null
  boxRatio?: number | null
  /** A small mark drawn after its name, white like the name, from the shape of a picture (a mode's chilis): its alpha is the mark. */
  iconUrl?: string | null
  /** The visitor cannot choose it, and why: the card says the reason in a few words (`reason`) in place of letting its box be ticked, and a press on it is handed to the page (`onLockedPick`, with `kind`, the page's own word for the reason). Leaving it off, once it is chosen, is never locked. */
  locked?: ExpansionLock
}

/** Why an expansion cannot be chosen: what the card says (`reason`) and the page's own word for it (`kind`), which `onLockedPick` hands back. */
type ExpansionLock = { reason: string; kind?: string }

/** What the settings of a lobby say: the ids of the expansions it is played with, its pace, the ids of the helpers it has on, and for each expansion the ids of its settings that are on. */
type LobbySettingsValue = { expansions: string[]; pace: Pace; helpers: string[]; expansionSettings: Record<string, string[]> }

type LobbySettingsProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  /** The expansions the game has. A game that has none has no group for them. */
  expansions?: readonly ExpansionOption[]
  /** The ones the table is played with, by id. */
  chosen?: readonly string[]
  /** How fast the table is played. */
  pace: Pace
  /** The helpers the game offers, the aids a player may have while they play: a row each, for a lobby that is opened or set (a table of the list says none). A game that offers none has no group for them. */
  helpers?: readonly HelperOption[]
  /** The helpers the lobby has on, by id: every one the game offers when it is not said. */
  chosenHelpers?: readonly string[]
  /**
   * The modes of the game, one choice among them (Trio: Simple or Spicy): a card each, like an expansion's, with a radio for a lobby that is set, and the card of the one picked for a table that is read. The first is the game as it comes and is picked by default; any
   * other is picked when its id is in `chosen`, and picking it puts it in `expansions` of the value (and takes the others out), since a table keeps both as its engine's options. A game that has none has no group for them.
   */
  modes?: readonly ModeOption[]
  /** Whether the visitor sets them (the lobby is theirs) or reads them (a table of the list). */
  editable?: boolean
  /** Whether the speed is set here (it is, unless the page says it is not): the settings of a ranked search leave the slider out, since a ranked table is played at the usual speed. */
  speed?: boolean
  /** What the page puts above the speed, as a block of the settings: the play zone of the signed-in home has the most players a search accepts there (`LobbyPlayerCount`), since the tables a search sits the visitor at are of any size unless it says. */
  beforeSpeed?: React.ReactNode
  /** What the page puts between the speed and the expansions, as a block of the settings: the play zone of the signed-in home has the number of players there (`LobbyPlayerCount`) for the table it opens, since it sets them before the lobby has seats. */
  afterSpeed?: React.ReactNode
  onChange?: (value: LobbySettingsValue) => void
  /** A press on the box of an expansion the visitor cannot choose (`ExpansionOption.locked`): the expansion is not chosen, and the page decides what to do (tell why, ask for what is missing). */
  onLockedPick?: (id: string, locked: ExpansionLock) => void
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

/**
 * The picture of an expansion, in the shape of its source: its cover, else the front of its box, drawn whole at the left of its card, centred in a slot of one width (6rem, 8rem from `@md`) so that the texts of every card start at one line, and no taller than a box of 6rem (8rem when the settings are 28rem wide, `@container`) that its shape fits in: a portrait is 6rem
 * tall and narrower, a banner is 6rem wide and lower, nothing is cut, and a picture cut out of its background (the cards themselves) has no fill behind it. Its shape (`coverRatio`, `boxRatio`) is the frame's before the picture is in, so that the card does not jump when it comes; a picture whose shape the page does not know is 6rem wide and has its own height once it is
 * in. With neither a cover nor a box there is no source to follow: the initials of its name, in a 3 × 2 frame on the `muted` fill. `className` is for what the card does to it (it dims and loses its colour when the expansion is not chosen).
 */
function ExpansionPicture({ expansion, className }: { expansion: ExpansionOption; className?: string }) {
  const { coverUrl, coverRatio, boxUrl, boxRatio } = expansion
  const source = coverUrl ? { url: coverUrl, ratio: coverRatio } : boxUrl ? { url: boxUrl, ratio: boxRatio } : null
  if (!source) {
    return (
      <span aria-hidden="true" className={cn("flex aspect-3/2 w-24 shrink-0 items-center justify-center rounded-lg bg-muted font-heading text-2xl text-muted-foreground @md:w-32", className)}>
        {initials(expansion.name)}
      </span>
    )
  }
  const { ratio } = source
  return (
    // The slot is as wide whatever the shape of the picture, so that the texts of the cards of one list start at one line
    <span className="flex w-24 shrink-0 justify-center @md:w-32">
      <span
        className={cn("block overflow-hidden rounded-lg", ratio ? "w-[min(6rem,calc(6rem*var(--ratio)))] @md:w-[min(8rem,calc(8rem*var(--ratio)))]" : "w-full", className)}
        style={ratio ? ({ "--ratio": ratio, aspectRatio: ratio } as React.CSSProperties) : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={source.url} alt="" loading="lazy" decoding="async" className={ratio ? "size-full object-contain" : "block h-auto w-full"} />
      </span>
    </span>
  )
}

/** The chips of the speed are taller than a chip's usual 2rem: the slider is the one control of the panel that is pressed to set something, and it is read first. */
const CHIP = "h-10"

/** A slider that is read (a table of the list, `disabled`) keeps the speed that it says as strong as when it is set, and dims the others: a value to read is not a control that is off. */
const READ = "data-[state=on]:disabled:opacity-100"

/**
 * The card of an expansion: a small checkbox at its left, then its picture and, at the right of the picture, its name, under it its description (whole: the rules of an expansion are a few short lines, never cut), then what it changes about the game, the figures that differ from its game's, each
 * with its icon as the head of the page has them (`facts`), and the categories that it brings, as tags with their icons (`tags`). The box says whether the table is played with it, and so does the picture, which is in its colours when the expansion is chosen and dimmed and grey when it is not, and the card, which has a fill a step lighter than the panel's when it is chosen and a half of it under the pointer. The card's corners are `rounded-xl`, one step over the picture's (`rounded-lg`): a tile, not a pill; it has 12px of room round its content (`p-3`) and reaches 12px out of the column (`-mx-3`) so that what is in it stands where the titles of the groups do. A visitor who sets the lobby ticks the box, or presses anywhere on the card (it is the box's label), to choose the expansion or to leave it (`onChosenChange`); an expansion that has settings of its own (`settings`) has a button at the right
 * that unrolls them under the card, as rows with a switch, once it is chosen. One who reads a table sees only the cards of the ones it is played with, with no box and no button. The box is named by the title and described by the rest. The name wraps and is never cut (an expansion's name
 * often starts with its game's, and says nothing before its end). An expansion that the visitor cannot choose (`locked`, for its age) keeps its box unticked and says why under what it changes, with a lock; a press on it is handed to the page (`onLockedPick`),
 * and one that is chosen already can always be left.
 */
const CARD = "-mx-3 flex flex-col rounded-xl p-3 transition-colors duration-fast"

/**
 * The room that a line leaves above its capitals and under its baseline, taken off (`1lh` is the line, `1cap` the height of a capital: half of what is left of the line goes at each end), so that what is round a text is its margins and the gaps alone and the distances in a card are the ones that are seen:
 * the picture is 12px from the card's top, the capitals of the name start 6px under the top of the picture (`pt-1.5` of the text column), and the bottom of the card is 12px from the lowest of the picture and the last row.
 */
const TRIM = "my-[calc((1cap_-_1lh)/2)]"

function ExpansionCard({
  expansion,
  chosen,
  onChosenChange,
  onLockedPick,
  settingsOn = [],
  onSettingChange,
  radio = false,
}: {
  expansion: ExpansionOption
  chosen: boolean
  /** One choice among several (a mode of the game): a radio of the `RadioGroup` round the cards, whose value is the id, in place of the box. */
  radio?: boolean
  onChosenChange?: (chosen: boolean) => void
  /** A press on the box of an expansion that is locked and not chosen. */
  onLockedPick?: () => void
  settingsOn?: readonly string[]
  onSettingChange?: (setting: string, on: boolean) => void
}) {
  const id = React.useId()
  const { settingsOf } = useUiWords().settings
  const [open, setOpen] = React.useState(false)
  const { name, description, facts = [], tags = [], settings = [], locked } = expansion
  const editable = onChosenChange !== undefined
  // A lock is about choosing: an expansion that is chosen already can always be left
  const shut = editable && locked !== undefined && !chosen
  const described = [description ? `${id}-description` : null, facts.length > 0 ? `${id}-facts` : null, tags.length > 0 ? `${id}-tags` : null, shut ? `${id}-locked` : null].filter((part) => part !== null).join(" ")
  const body = (
    <>
      <ExpansionPicture expansion={expansion} className={cn("transition-[opacity,filter] duration-fast", !chosen && "opacity-50 grayscale")} />
      <span className="flex min-w-0 flex-1 flex-col gap-3 pt-1.5">
        <span id={`${id}-name`} className={cn("text-base leading-snug", TRIM)}>
          {name}
          {expansion.iconUrl && (
            // The mark of the rulebook is black: made white like the name, which the platform's dark panel always is (a mask would need the CDN to allow this origin)
            // eslint-disable-next-line @next/next/no-img-element
            <img src={expansion.iconUrl} alt="" aria-hidden="true" loading="lazy" decoding="async" className="ml-2 inline-block h-[1em] w-auto align-[-0.1em] brightness-0 invert" />
          )}
        </span>
        {description && (
          <span id={`${id}-description`} lang={description.language} className={cn("text-sm text-muted-foreground", TRIM)}>
            {description.text}
          </span>
        )}
        {(facts.length > 0 || tags.length > 0) && (
          // What the expansion changes stands apart from what it says: 16px under the description (12px of the column's gap and 4px of its own), where the name has 12px above it; the figures and the tags are 8px apart
          <span className="mt-1 flex flex-col gap-2">
            {facts.length > 0 && (
              <span id={`${id}-facts`} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {facts.map(({ icon, text }) => (
                  <span key={text} className="inline-flex items-center gap-1.5">
                    <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4" aria-hidden="true" />
                    <span className={TRIM}>{text}</span>
                  </span>
                ))}
              </span>
            )}
            {tags.length > 0 && (
              <span id={`${id}-tags`} className="flex flex-wrap gap-1.5">
                {tags.map(({ label, icon }) => (
                  <Badge key={label} variant="secondary" className="h-6 gap-1.5 bg-foreground/10 px-2 text-xs [&>svg]:size-3.5!">
                    <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden="true" />
                    {label}
                  </Badge>
                ))}
              </span>
            )}
          </span>
        )}
        {shut && (
          // Why the box cannot be ticked, in the muted text of the figures: a press on the card hands it to the page
          <span id={`${id}-locked`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <HugeiconsIcon icon={LockIcon} strokeWidth={2} className="size-4" aria-hidden="true" />
            <span className={TRIM}>{locked.reason}</span>
          </span>
        )}
      </span>
    </>
  )
  const hasSettings = editable && settings.length > 0
  return (
    <Collapsible
      open={hasSettings && chosen && open}
      onOpenChange={setOpen}
      data-slot="lobby-expansion"
      data-chosen={chosen ? "" : undefined}
      className={cn(CARD, editable && (chosen ? "bg-muted" : "hover:bg-muted/50"))}
    >
      <div className="flex items-start gap-3">
        {editable ? (
          <>
            {radio ? (
              <RadioGroupItem id={`${id}-choice`} value={expansion.id} aria-labelledby={`${id}-name`} aria-describedby={described || undefined} className="mt-1 shrink-0" />
            ) : (
              <Checkbox
                id={`${id}-choice`}
                checked={chosen}
                onCheckedChange={(next) => (shut && next === true ? onLockedPick?.() : onChosenChange(next === true))}
                aria-labelledby={`${id}-name`}
                aria-describedby={described || undefined}
                className="mt-1 shrink-0"
              />
            )}
            <label htmlFor={`${id}-choice`} className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
              {body}
            </label>
          </>
        ) : (
          <div className="flex min-w-0 flex-1 items-start gap-3">{body}</div>
        )}
        {hasSettings && (
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs" disabled={!chosen} aria-label={settingsOf(name)} className="shrink-0 data-[state=open]:[&_svg]:rotate-180">
              <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} className="size-4 transition-transform duration-fast" aria-hidden="true" />
            </Button>
          </CollapsibleTrigger>
        )}
      </div>
      {hasSettings && (
        <CollapsibleContent>
          <ul className="mt-3 flex flex-col gap-4 border-t pt-4 pb-1">
            {settings.map((setting) => (
              <SwitchRow key={setting.id} option={setting} on={settingsOn.includes(setting.id)} onChange={(on) => onSettingChange?.(setting.id, on)} />
            ))}
          </ul>
        </CollapsibleContent>
      )}
    </Collapsible>
  )
}

/** A mode as the card of an expansion draws it. */
const modeCard = ({ id, label, description, coverUrl, coverRatio, iconUrl }: ModeOption): ExpansionOption => ({ id, name: label, description: description ?? null, coverUrl: coverUrl ?? null, coverRatio: coverRatio ?? null, iconUrl: iconUrl ?? null })

/** A setting as a row, small: its name, in one line of text, and at the right the switch that has it on or off. A helper of the game is one, and so is a setting of an expansion. */
function SwitchRow({ option, on, onChange }: { option: SettingOption; on: boolean; onChange: (on: boolean) => void }) {
  const id = React.useId()
  return (
    <li data-slot="lobby-switch" className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="min-w-0 text-sm leading-snug">
        {option.label}
      </Label>
      <Switch id={id} size="sm" checked={on} onCheckedChange={onChange} />
    </li>
  )
}

/**
 * The settings of a lobby: the speed, then the expansions of the game as cards (a visitor who sets the lobby ticks one to choose it; one who reads a table sees only the ones it is played with), then, for a visitor who sets the lobby, the helpers that the game
 * offers, a small row and a switch each. Each group has its small title. The container decides the width of the picture of an expansion and whether the names of the speeds fit (`@container`).
 */
function LobbySettings({ expansions = [], chosen = [], pace, helpers = [], chosenHelpers, modes = [], editable = false, speed = true, beforeSpeed, afterSpeed, onChange, onLockedPick, className, ...props }: LobbySettingsProps) {
  const words = useUiWords()
  const [set, setSet] = React.useState<LobbySettingsValue>({ expansions: [...chosen], pace, helpers: chosenHelpers ? [...chosenHelpers] : helpers.map((helper) => helper.id), expansionSettings: {} })
  // What is read comes from the table that is given, so that the panel follows the row that is picked; what is set is the visitor's own
  const value = editable ? set : { expansions: [...chosen], pace, helpers: [], expansionSettings: {} }
  const change = (next: LobbySettingsValue) => {
    setSet(next)
    onChange?.(next)
  }
  const shown = editable ? expansions : expansions.filter((expansion) => value.expansions.includes(expansion.id))
  // The modes are one choice: the first is the game as it comes, which no option of the engine says, and any other is on when its id is among the options of the table
  const mode = modes.find((option) => value.expansions.includes(option.id)) ?? modes[0]
  const modeIds = modes.map((option) => option.id)
  const pickMode = (id: string) => change({ ...set, expansions: [...set.expansions.filter((chosenId) => !modeIds.includes(chosenId)), ...(id === modes[0]?.id ? [] : [id])] })
  return (
    <div data-slot="lobby-settings" data-editable={editable ? "" : undefined} className={cn("@container flex flex-col gap-5", className)} {...props}>
      {beforeSpeed}
      {speed && (
        <Group title={words.settings.speed}>
          {editable || SPEEDS.includes(value.pace) ? (
            // Every table has the slider: the visitor who sets the lobby moves it, the one who reads a table of the list sees where it stands and cannot press it
            <ToggleGroup
              type="single"
              variant="segmented"
              value={value.pace}
              disabled={!editable}
              onValueChange={(next) => next && change({ ...set, pace: next as Pace })}
              aria-label={words.settings.speedLabel}
              // It reaches 12px out of the column on each side, as the cards of the expansions do, so that the two blocks have the same edges
              className="-mx-3 w-auto"
            >
              {SPEEDS.map((choice) =>
                choice === "none" ? (
                  // No timer is an infinity and nothing else, narrower than the others, which share the rest of the width alike: its name is for a screen reader and for the pointer
                  <ToggleGroupItem key={choice} value={choice} fit aria-label={words.paces.none} title={words.paces.none} className={cn("w-12 px-0", CHIP, READ)}>
                    <HugeiconsIcon icon={InfinityIcon} strokeWidth={2} className="size-4" aria-hidden="true" />
                  </ToggleGroupItem>
                ) : (
                  <ToggleGroupItem key={choice} value={choice} className={cn(CHIP, READ)}>
                    {words.paces[choice]}
                  </ToggleGroupItem>
                )
              )}
            </ToggleGroup>
          ) : (
            <p>{paceLabel(value.pace, words)}</p>
          )}
        </Group>
      )}
      {afterSpeed}
      {shown.length > 0 && (
        <Group title={editable ? words.settings.expansions : words.settings.playedWith}>
          <ul className="flex flex-col gap-2">
            {shown.map((expansion) => {
              const on = value.expansions.includes(expansion.id)
              return (
                <li key={expansion.id}>
                  <ExpansionCard
                    expansion={expansion}
                    chosen={on}
                    onChosenChange={editable ? (next) => change({ ...set, expansions: next ? [...set.expansions, expansion.id] : set.expansions.filter((id) => id !== expansion.id) }) : undefined}
                    onLockedPick={expansion.locked && onLockedPick ? () => onLockedPick(expansion.id, expansion.locked!) : undefined}
                    settingsOn={set.expansionSettings[expansion.id]}
                    onSettingChange={(setting, enabled) => {
                      const current = set.expansionSettings[expansion.id] ?? []
                      change({ ...set, expansionSettings: { ...set.expansionSettings, [expansion.id]: enabled ? [...current, setting] : current.filter((id) => id !== setting) } })
                    }}
                  />
                </li>
              )
            })}
          </ul>
        </Group>
      )}
      {modes.length > 0 && (
        <Group title={words.settings.modes}>
          {editable ? (
            <RadioGroup value={mode?.id ?? ""} onValueChange={pickMode} className="flex flex-col gap-2">
              {modes.map((option) => (
                <ExpansionCard key={option.id} expansion={modeCard(option)} chosen={option.id === mode?.id} onChosenChange={(on) => on && pickMode(option.id)} radio />
              ))}
            </RadioGroup>
          ) : (
            mode && <ExpansionCard expansion={modeCard(mode)} chosen />
          )}
        </Group>
      )}
      {editable && helpers.length > 0 && (
        <Group title={words.settings.helpers}>
          <ul className="flex flex-col gap-4">
            {helpers.map((helper) => (
              <SwitchRow
                key={helper.id}
                option={helper}
                on={set.helpers.includes(helper.id)}
                onChange={(on) => change({ ...set, helpers: on ? [...set.helpers, helper.id] : set.helpers.filter((id) => id !== helper.id) })}
              />
            ))}
          </ul>
        </Group>
      )}
    </div>
  )
}

type LobbyPlayerCountProps = {
  /** How many players the game takes, from its least to its most. */
  range: { min: number; max: number }
  /** How many players the table is set for. */
  count: number
  onCountChange: (count: number) => void
  disabled?: boolean
  /** What the block is called: "Players" unless the page says more ("Max players" for the most that a search accepts at a table). */
  title?: string
  /** What the slider is called for a screen reader. */
  label?: string
}

/** The most chips of the number of players on one line: more are lines of the same length (`slotColumns`), two of six for a game of 1 to 12 players. */
const COUNT_LINE = 8

/** The columns of the chips when they take more than one line, written out so that each is in the stylesheet (the index is the count less one). */
const COUNT_COLUMNS = ["grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-4", "grid-cols-5", "grid-cols-6", "grid-cols-7", "grid-cols-8"] as const

/**
 * How many players a table is set for, as a block of the settings ("Players"): a segmented toggle with a chip for each count from the game's least to its most, the same slider as the speed, on one line up to eight chips and in lines of the same length beyond (2 to 12 players: two lines of six, the thumb travelling between them). It is for the play zone's Custom table that is about to be opened, whose row of places
 * (`PlayerSlots`) shows as many places as the count says, under the speed; a lobby that exists has its number above its seats (`LobbyPlayers`). It is also "Max players", above the speed, for a search of the play zone: the most seats of the tables it sits the visitor at, the game's most
 * being the one that asks nothing.
 */
function LobbyPlayerCount({ range, count, onCountChange, disabled = false, title: titled, label: labelled }: LobbyPlayerCountProps) {
  const words = useUiWords().settings
  const title = titled ?? words.players
  const label = labelled ?? words.numberOfPlayers
  const numbers = Array.from({ length: Math.max(0, range.max - range.min + 1) }, (_, index) => range.min + index)
  return (
    <Group title={title}>
      <ToggleGroup
        type="single"
        variant="segmented"
        value={String(count)}
        disabled={disabled}
        onValueChange={(next) => next && onCountChange(Number(next))}
        aria-label={label}
        className={cn("-mx-3 w-auto", numbers.length > COUNT_LINE && cn("grid", COUNT_COLUMNS[slotColumns(numbers.length, COUNT_LINE) - 1]))}
      >
        {numbers.map((number) => (
          <ToggleGroupItem key={number} value={String(number)} className={cn(CHIP, READ)}>
            {number}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Group>
  )
}

export { Group as SettingsGroup, LobbyPlayerCount, LobbySettings }
export type { ExpansionFact, ExpansionLock, ExpansionOption, ExpansionTag, HelperOption, LobbyPlayerCountProps, LobbySettingsProps, LobbySettingsValue, ModeOption, SettingOption }

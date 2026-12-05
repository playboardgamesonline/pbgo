import { FlagIcon, HourglassIcon, LayersIcon, RefreshCwIcon, type LucideIcon } from "lucide-react"
import { Fragment } from "react"

/** The pictograms of the reference row, one for each thing the games say there: the round, what ends the game, the turns left, a deal of cards */
export const TURN_INFO_ICONS = { round: RefreshCwIcon, goal: FlagIcon, turns: HourglassIcon, cards: LayersIcon } satisfies Record<string, LucideIcon>

export type TurnInfoIcon = keyof typeof TURN_INFO_ICONS

/** A value of a sentence: a number or a word, or a node of the game's own (a row of dots) */
type Value = React.ReactNode

/** The words of a game's sentence (`Round {number}`, `First to {points}`) cut at its values, so that the words are drawn quiet and each value strong */
export function partsOf(text: string, values: Record<string, Value>): { key: number; value: boolean; node: Value }[] {
  return text
    .split(/\{(\w+)\}/)
    .map((part, i) => (i % 2 === 1 ? { key: i, value: true, node: values[part] ?? "" } : { key: i, value: false, node: part.trim() }))
    .filter((part) => part.value || part.node !== "")
}

/**
 * The reference row of the information of the turn, under the main line of the ticker (`Ticker`'s `status`): a pictogram, quiet words, and the value in semibold, which is what the eye looks for. It says what holds for everybody this turn or this round and
 * that the table does not show: the round, what ends the game.
 *
 * The words are the game's, from its Sanity project. Either `label` and `value`, or the game's sentence with its values (`text="Round {number}" values={{ number: 3 }}`): the sentence is cut at its values, so that a language that puts the value first
 * reads right. A game's own component stands beside the rows and keeps their scale (`TurnInfoLabel` for its quiet words).
 */
export function TurnInfo({ icon, label, value, text, values = {} }: { icon?: TurnInfoIcon; label?: React.ReactNode; value?: Value; text?: string; values?: Record<string, Value> }) {
  const Icon = icon ? TURN_INFO_ICONS[icon] : null
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {Icon && <Icon aria-hidden className="size-3.5 shrink-0 opacity-60" strokeWidth={2} />}
      {text !== undefined ? (
        partsOf(text, values).map((part) => <Fragment key={part.key}>{part.value ? <TurnInfoValue>{part.node}</TurnInfoValue> : <TurnInfoLabel>{part.node}</TurnInfoLabel>}</Fragment>)
      ) : (
        <>
          {label !== undefined && <TurnInfoLabel>{label}</TurnInfoLabel>}
          {value !== undefined && <TurnInfoValue>{value}</TurnInfoValue>}
        </>
      )}
    </span>
  )
}

/** The quiet words of a row, for a game's own component beside the reference rows */
export function TurnInfoLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-foreground/60">{children}</span>
}

/** The strong value of a row */
export function TurnInfoValue({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">{children}</span>
}

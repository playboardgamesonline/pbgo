import { Fragment } from "react"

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
 * The reference row of the information of the turn, under the main line of the ticker (`Ticker`'s `status`): a picture of the game's own (the back of its cards, a token), quiet words, and the value in the game's accent, which is what the eye looks for. It says what holds for everybody this turn or this round and
 * that the table does not show: the round, what ends the game.
 *
 * The rows of a game stand on one line, so it says little there: what counts in that game and no more, and one `picture` at its head, never a pictogram of the platform's. A picture the Studio does not have is left out.
 *
 * The words are the game's, from its Sanity project. Either `label` and `value`, or the game's sentence with its values (`text="Round {number}" values={{ number: 3 }}`): the sentence is cut at its values, so that a language that puts the value first
 * reads right. A game's own component stands beside the rows and keeps their scale (`TurnInfoLabel` for its quiet words).
 */
export function TurnInfo({ picture, label, value, text, values = {} }: { picture?: string | null; label?: React.ReactNode; value?: Value; text?: string; values?: Record<string, Value> }) {
  return (
    <span className="inline-flex items-center gap-[0.35em] whitespace-nowrap">
      {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the board, already loaded by it and served as it is */}
      {picture && <img src={picture} alt="" className="mr-[0.2em] h-[1.7em] w-auto shrink-0 rounded-[0.18em]" />}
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
  return <span className="text-foreground/70">{children}</span>
}

/** The strong value of a row */
export function TurnInfoValue({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 font-semibold text-[color-mix(in_oklab,var(--accent-game)_75%,var(--foreground))] tabular-nums">{children}</span>
}

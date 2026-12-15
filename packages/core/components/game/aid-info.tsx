"use client"

import { BarChart3Icon, FlagIcon, LayersIcon, PercentIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { AID_OF_INFO, type AidCards, useAidInfoShown } from "../../lib/aid-info"
import { AIDS, isAidOn } from "../../lib/aids"
import { useAidsOff } from "../../lib/aids-store"
import { useText } from "../skin-provider"
import { TurnInfoLabel, TurnInfoValue, partsOf } from "./turn-info"
import { useGameAids } from "./aids"

const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 })

/**
 * The aids that are figures, as rows of the ticker beside the information of the turn (`Ticker`), in the game's look: what the board tells (`useAidInfo`), for each aid this game has and its player did not switch off. The discard and
 * the cards left are a row that opens the list in a window. Nothing when the board tells nothing (docs/engine/02-components/37-aids.md).
 */
export function AidInfoRows() {
  const t = useText()
  const info = useAidInfoShown()
  const aids = useGameAids()
  const off = useAidsOff()
  const [open, setOpen] = useState<"discard" | "left" | null>(null)
  const on = (field: keyof typeof AID_OF_INFO) => info[field] !== undefined && aids.includes(AID_OF_INFO[field]) && isAidOn(off, AID_OF_INFO[field])
  const sentence = (text: string, values: Record<string, React.ReactNode>) => <Sentence text={text} values={values} />
  const list = open ? info[open] : undefined
  return (
    <>
      {on("score") && (
        <Row icon={BarChart3Icon}>{sentence(t("aidRowScore"), { points: info.score })}</Row>
      )}
      {on("goal") && (
        <Row icon={FlagIcon}>{sentence(t("aidRowGoal"), { done: info.goal!.done, goal: info.goal!.goal })}</Row>
      )}
      {on("risk") && (
        <Row icon={PercentIcon}>{sentence(t("aidRowRisk"), { percent: percent.format(info.risk!) })}</Row>
      )}
      {on("discard") && (
        <ListButton icon={Trash2Icon} label={t("aidRowDiscard")} count={info.discard!.reduce((n, card) => n + card.count, 0)} onClick={() => setOpen("discard")} />
      )}
      {on("left") && (
        <ListButton icon={LayersIcon} label={t("aidRowLeft")} count={info.left!.reduce((n, card) => n + card.count, 0)} onClick={() => setOpen("left")} />
      )}
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-sm">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl leading-tight">{t(AIDS[AID_OF_INFO[open]].labelKey)}</DialogTitle>
                <DialogDescription>{t(AIDS[AID_OF_INFO[open]].helpKey)}</DialogDescription>
              </DialogHeader>
              <CardList cards={list ?? []} empty={t("aidListEmpty")} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** A sentence of the game's words cut at its values, like a row of `TurnInfo` */
function Sentence({ text, values }: { text: string; values: Record<string, React.ReactNode> }) {
  return (
    <>
      {partsOf(text, values).map((part) => (part.value ? <TurnInfoValue key={part.key}>{part.node}</TurnInfoValue> : <TurnInfoLabel key={part.key}>{part.node}</TurnInfoLabel>))}
    </>
  )
}

function Row({ icon: Icon, children }: { icon: typeof FlagIcon; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Icon aria-hidden className="size-3.5 shrink-0 opacity-60" strokeWidth={2} />
      {children}
    </span>
  )
}

/** A row that opens a list: the only part of the ticker's information that takes the pointer */
function ListButton({ icon: Icon, label, count, onClick }: { icon: typeof FlagIcon; label: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-sm whitespace-nowrap underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <Icon aria-hidden className="size-3.5 shrink-0 opacity-60" strokeWidth={2} />
      <TurnInfoLabel>{label}</TurnInfoLabel>
      <TurnInfoValue>{count}</TurnInfoValue>
    </button>
  )
}

/** The cards of a list aid, one line each: the dot of its colour, its name, and how many (of how many) */
function CardList({ cards, empty }: { cards: AidCards; empty: string }) {
  if (cards.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="divide-y">
      {cards.map((card) => (
        <li key={card.label} className="flex items-center gap-3 py-2 text-sm">
          {card.color && <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: card.color }} />}
          <span className="min-w-0 flex-1">{card.label}</span>
          <span className="font-semibold tabular-nums">
            {card.count}
            {card.of !== undefined && <span className="font-normal text-muted-foreground"> / {card.of}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

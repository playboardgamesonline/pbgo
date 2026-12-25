import { Fragment } from "react"
import { TitleHat } from "@pbgo/ui/platform/title-hat"
import { TitleCards, TitlePiece } from "@pbgo/ui/platform/title-piece"
import { isHatSeason } from "@/lib/hat-season"

const PIECE = /\{(coin|suits|die|cards)\}/g
const CYRILLIC = /[\u0400-\u04ff]/

/**
 * The title of the front page, in two lines of the same size, in sentence case (`display-title`), written in the page's language (`HUB_TEXTS[locale].home.title`): some of its letters are pieces of a game
 * table that move now and then, a coin, the suits of a deck and a die each standing for an "o" (`{coin}`…), and two cards before a word (`{cards}`). A line says where its pieces go, so each language
 * puts them on its own "o" (Cyrillic "о" included), and a script with none keeps the cards alone. Around Christmas the letter at the right end of the first line wears
 * a hat (`TitleHat`).
 */
export function HomeTitle({ lines }: { lines: readonly [string, string] }) {
  const hat = isHatSeason(new Date())
  return (
    <h1 className="display-title">
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <span className="relative block text-display">
            {line.split(PIECE).map((part, at) =>
              at % 2 === 0 ? (
                part
              ) : part === "cards" ? (
                <TitleCards key={at} />
              ) : (
                <TitlePiece key={at} kind={part as "coin" | "suits" | "die"}>
                  {/* The letter the piece stands for, which a screen reader and a search engine read */}
                  {CYRILLIC.test(line) ? "о" : "o"}
                </TitlePiece>
              ),
            )}
            {hat && index === 0 && <TitleHat />}
          </span>
        </Fragment>
      ))}
    </h1>
  )
}

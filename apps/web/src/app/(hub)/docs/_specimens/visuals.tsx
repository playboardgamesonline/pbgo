// The specimens of the page on the 3D pictures (`docs/design/02-foundations/11-3d-visuals.md`): two pictures made with the kit of `scripts/visuals/`, and the pieces of the home's title.

import type { Specimens } from "@pbgo/docs/markdown"
import { TitleCards, TitlePiece } from "@pbgo/ui/platform/title-piece"
import Image, { type StaticImageData } from "next/image"
import { Frame } from "./text"
import christmas from "./visuals/christmas.webp"
import table from "./visuals/table.webp"

function Picture({ src, alt }: { src: StaticImageData; alt: string }) {
  return <Image src={src} alt={alt} sizes="(min-width: 64rem) 60rem, 100vw" className="h-auto w-full rounded-3xl" />
}

function Christmas() {
  return <Picture src={christmas} alt="A snowy fir decorated with dice at night, with cards, pawns, tokens and a velvet bag at its foot, and the logo standing in the snow" />
}

function TablePicture() {
  return <Picture src={table} alt="Three dice, four cards, pawns, tokens, two coins and a velvet bag on a dark ground at night" />
}

function TitlePieces() {
  return (
    <Frame className="flex flex-wrap items-center justify-center gap-10 display-title text-8xl">
      <TitlePiece kind="coin">o</TitlePiece>
      <TitlePiece kind="suits">o</TitlePiece>
      <TitlePiece kind="die">o</TitlePiece>
      <TitleCards />
    </Frame>
  )
}

export const visualsSpecimens: Specimens = {
  "visual-christmas": Christmas,
  "visual-table": TablePicture,
  "visual-title-pieces": TitlePieces,
}

"use client"

import { mediaUrl } from "@pbgo/core/lib/settings"
import { type CardSize, FELT_MAT, gameCloth, type MatLayer, paintFace, type SurfaceProps, useMatPicture } from "@pbgo/table"
import { useEffect, useMemo, useState } from "react"
import { Color, type Texture } from "three"

// Five live games for the transitions lab, each with its own table (the surface its board lays: same colours, same motifs, from `games/<slug>/src/components/board/scene.tsx`) and its own cards (the faces and the back of its Sanity project, read from the
// public API at run time). The docs never import a game's package, so the tables are written again here: when a game's table changes, this one follows by hand.

export type LabGame = "flip7" | "odin" | "skull" | "love" | "hanabi"

type Source = {
  project: string
  /** A GROQ query that answers `{ b: the back's asset ref, f: faces' asset refs, m?: the motif's asset ref }` */
  query: string
  /** Width over height of a card */
  aspect: number
  surface: (motif: HTMLImageElement | null) => SurfaceProps
  /** Where the game lays its middle: the draw pile, the cards of the middle (and how many lie there mid-round), the mat (its middle and size, and the colour of its back), the row of tokens */
  layout: GameLayout
}

type Spot = { x: number; z: number }
export type GameLayout = {
  deck: Spot
  middle: Spot
  middleCards: number
  mat?: { at: Spot; width: number; depth: number; roll: string; turned: boolean }
  tokens?: { at: Spot; count: number; size: number; gap: number }
}

/** The lab's usual middle: a row of two cards in the middle, the draw pile at the right, toward the viewer */
const PLAIN: GameLayout = { deck: { x: 3.4, z: 0.9 }, middle: { x: 0, z: -2.6 }, middleCards: 2 }

const mixed = (from: string, to: string, share: number) => `#${new Color(from).lerp(new Color(to), share).getHexString()}`

/** Love Letter's mat (`matOf` of its board) in the colours of its skin */
function loveLetterMat(): SurfaceProps {
  const surface = "#5f112d"
  const surfaceDark = "#370918"
  const accent = "#d9b377"
  const layers: MatLayer[] = [
    { kind: "velvet", strength: 0.55 },
    { kind: "felt", strength: 0.35, fibre: 9, density: 1.4 },
    { kind: "lattice", line: mixed(surface, "#ffffff", 0.18), diamonds: 12, width: 2, opacity: 0.16 },
    { kind: "lattice", line: accent, diamonds: 6, width: 2, opacity: 0.2 },
  ]
  return { ...FELT_MAT, color: mixed(surfaceDark, "#000000", 0.3), layers, resolution: 2048, tile: 8.8, light: { center: mixed(surface, "#000000", 0.1), radius: 15 } }
}

const SOURCES: Record<LabGame, Source> = {
  flip7: {
    project: "ky3exlhe",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="numberCard"] | order(key asc).image.asset._ref}`,
    aspect: 1.2 / 1.88,
    surface: () => ({
      color: "#063a44",
      layers: [
        { kind: "felt", strength: 0.22, fibre: 18 },
        { kind: "fans", line: "#0d5462", across: 10, opacity: 0.24 },
        { kind: "wear", strength: 0.6 },
      ],
      resolution: 2048,
      tile: 10,
    }),
    // as in the game: the draw pile in the middle of the table, the players round it
    layout: { deck: { x: 0, z: -2.6 }, middle: { x: 0, z: -2.6 }, middleCards: 0 },
  },
  odin: {
    project: "xkfqz8gl",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="card"][0...20].image.asset._ref}`,
    aspect: 338 / 676,
    surface: () => gameCloth("#3c98ab", { kind: "rings", line: "#7cd2e3", across: 10, width: 5, opacity: 0.13 }),
    layout: PLAIN,
  },
  skull: {
    project: "k6kmi323",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":[...*[_type=="suitedCard" && number in [2,5,9,13]].image.asset._ref, ...*[_type=="specialCard"].image.asset._ref],"m":*[_type=="suitedCard" && suit=="map" && number==1][0].image.asset._ref}`,
    aspect: 500 / 700,
    surface: (chart) =>
      gameCloth("#2a1307", [
        { kind: "grid", line: "#5e3d2c", cells: 6, dashes: 10, width: 1.5, opacity: 0.13 },
        chart && { kind: "motif", picture: chart, line: "#5e3d2c", ink: "dark", levels: [95, 150], crop: [294 / 500, 430 / 700, 92 / 500, 92 / 700], across: 6, rows: 6, drop: 0, scale: 0.3, opacity: 0.15 },
      ]),
    layout: PLAIN,
  },
  love: {
    project: "8h6tuu2t",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="character"].image.asset._ref}`,
    aspect: 760 / 1060,
    surface: () => loveLetterMat(),
    layout: PLAIN,
  },
  hanabi: {
    project: "ho5ap9a6",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="card" && suit in ["white","red","blue","yellow","green"]] | order(rank asc).card.asset._ref,"m":*[_type=="suit" && key=="red"][0].firework.asset._ref,"p":*[_id=="game"][0].matFireworks.asset._ref,"t":*[_id=="game"][0].clueToken.asset._ref}`,
    aspect: 350 / 1000,
    surface: (burst) => gameCloth("#0a1838", burst && { kind: "motif", picture: burst, line: "#5f8fe0", ink: "light", levels: [10, 200], across: 5, scale: 0.7, opacity: 0.14, scatter: { jitter: 0.5, sizes: [0.4, 1], gaps: 0.35 } }),
    // as in the game: the box's board in the middle (its picture of fireworks, laid across), the piles on its left, the fireworks along its top, the eight blue tokens in a row under them
    layout: {
      deck: { x: -2.1, z: -3.1 },
      middle: { x: 0.9, z: -3.1 },
      middleCards: 2,
      mat: { at: { x: 0, z: -2.3 }, width: 5.9, depth: 4.15, roll: "#241a3a", turned: true },
      tokens: { at: { x: 0, z: -1.05 }, count: 8, size: 0.46, gap: 0.1 },
    },
  },
}

/** The address of a picture of a Sanity project from its asset ref, as a PNG of `width` pixels, through the site's media proxy */
const pictureUrl = (project: string, ref: string, width: number) => {
  const [, id, dims, ext] = /^image-([a-f0-9]+)-(\d+x\d+)-(\w+)$/.exec(ref) ?? []
  return id ? mediaUrl(`https://cdn.sanity.io/images/${project}/production/${id}-${dims}.${ext}?w=${width}&fm=png`) : null
}

async function decode(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null
  try {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = url
    await image.decode()
    return image
  } catch {
    return null
  }
}

export type GameArt = { size: CardSize; surface: SurfaceProps; faces: Texture[]; back: Texture | null; layout: GameLayout; mat: HTMLImageElement | null; token: Texture | null }

const HEIGHT = 1.9

/** A game's table and cards for the lab: the surface at once, the pictures as they come in (none while they load, or when the project cannot be read: the lab's own cards stand in) */
export function useGameArt(game: LabGame): GameArt {
  const source = SOURCES[game]
  const size = useMemo<CardSize>(() => ({ width: HEIGHT * source.aspect, height: HEIGHT }), [source])
  type Refs = { b?: string; f?: (string | null)[]; m?: string; p?: string; t?: string }
  const [refs, setRefs] = useState<({ game: LabGame } & Refs) | null>(null)
  const [pictures, setPictures] = useState<{ game: LabGame; faces: Texture[]; back: Texture | null; mat: HTMLImageElement | null; token: Texture | null } | null>(null)
  useEffect(() => {
    let live = true
    const url = `https://${source.project}.apicdn.sanity.io/v2023-10-01/data/query/production?query=${encodeURIComponent(source.query)}`
    fetch(url)
      .then((answer) => answer.json())
      .then((body: { result?: Refs }) => live && setRefs({ game, ...body.result }))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [game, source])
  useEffect(() => {
    if (!refs || refs.game !== game) return
    let live = true
    const across = 400
    Promise.all([
      Promise.all((refs.f ?? []).filter((ref): ref is string => !!ref).map((ref) => decode(pictureUrl(source.project, ref, across)).then((image) => (image ? paintFace(`lab:${ref}`, size, (g, w, h) => g.drawImage(image, 0, 0, w, h), across) : null)))),
      decode(refs.b ? pictureUrl(source.project, refs.b, across) : null).then((image) => (image ? paintFace(`lab:${refs.b}`, size, (g, w, h) => g.drawImage(image, 0, 0, w, h), across) : null)),
      decode(refs.p ? pictureUrl(source.project, refs.p, 1400) : null),
      decode(refs.t ? pictureUrl(source.project, refs.t, 256) : null).then((image) => (image ? paintFace(`lab:${refs.t}`, { width: 1, height: 1 }, (g, w, h) => g.drawImage(image, 0, 0, w, h), 256) : null)),
    ]).then(([faces, back, mat, token]) => live && setPictures({ game, faces: faces.filter((face) => face !== null), back, mat, token }))
    return () => {
      live = false
    }
  }, [refs, game, source, size])
  const motif = useMatPicture(refs?.game === game && refs.m ? pictureUrl(source.project, refs.m, 500) : null)
  const surface = useMemo(() => source.surface(motif), [source, motif])
  const mine = pictures?.game === game ? pictures : null
  return { size, surface, faces: mine?.faces ?? [], back: mine?.back ?? null, layout: source.layout, mat: mine?.mat ?? null, token: mine?.token ?? null }
}

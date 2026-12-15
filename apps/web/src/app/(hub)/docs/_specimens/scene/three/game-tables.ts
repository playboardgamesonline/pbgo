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
}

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
  },
  odin: {
    project: "xkfqz8gl",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="card"][0...20].image.asset._ref}`,
    aspect: 338 / 676,
    surface: () => gameCloth("#3c98ab", { kind: "rings", line: "#7cd2e3", across: 10, width: 5, opacity: 0.13 }),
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
  },
  love: {
    project: "8h6tuu2t",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="character"].image.asset._ref}`,
    aspect: 760 / 1060,
    surface: () => loveLetterMat(),
  },
  hanabi: {
    project: "ho5ap9a6",
    query: `{"b":*[_id=="game"][0].cardBack.asset._ref,"f":*[_type=="card" && suit in ["white","red","blue","yellow","green"]] | order(rank asc).card.asset._ref,"m":*[_type=="suit" && key=="red"][0].firework.asset._ref}`,
    aspect: 350 / 1000,
    surface: (burst) => gameCloth("#0a1838", burst && { kind: "motif", picture: burst, line: "#5f8fe0", ink: "light", levels: [10, 200], across: 5, scale: 0.7, opacity: 0.14, scatter: { jitter: 0.5, sizes: [0.4, 1], gaps: 0.35 } }),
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

export type GameArt = { size: CardSize; surface: SurfaceProps; faces: Texture[]; back: Texture | null }

const HEIGHT = 1.9

/** A game's table and cards for the lab: the surface at once, the pictures as they come in (none while they load, or when the project cannot be read: the lab's own cards stand in) */
export function useGameArt(game: LabGame): GameArt {
  const source = SOURCES[game]
  const size = useMemo<CardSize>(() => ({ width: HEIGHT * source.aspect, height: HEIGHT }), [source])
  const [refs, setRefs] = useState<{ game: LabGame; b?: string; f?: (string | null)[]; m?: string } | null>(null)
  const [pictures, setPictures] = useState<{ game: LabGame; faces: Texture[]; back: Texture | null } | null>(null)
  useEffect(() => {
    let live = true
    const url = `https://${source.project}.apicdn.sanity.io/v2023-10-01/data/query/production?query=${encodeURIComponent(source.query)}`
    fetch(url)
      .then((answer) => answer.json())
      .then((body: { result?: { b?: string; f?: (string | null)[]; m?: string } }) => live && setRefs({ game, ...body.result }))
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
    ]).then(([faces, back]) => live && setPictures({ game, faces: faces.filter((face) => face !== null), back }))
    return () => {
      live = false
    }
  }, [refs, game, source, size])
  const motif = useMatPicture(refs?.game === game && refs.m ? pictureUrl(source.project, refs.m, 500) : null)
  const surface = useMemo(() => source.surface(motif), [source, motif])
  const mine = pictures?.game === game ? pictures : null
  return { size, surface, faces: mine?.faces ?? [], back: mine?.back ?? null }
}

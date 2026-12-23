"use client"

import { useThree } from "@react-three/fiber"
import { useCallback, useEffect, useMemo } from "react"
import { AdditiveBlending, CanvasTexture, type Material, type PerspectiveCamera, RepeatWrapping, SRGBColorSpace, Vector2 } from "three"
import { FLOOR_OVERRIDE, MATCAP_OVERRIDE } from "../debug/overrides"
import { useSettingsVersion } from "../debug/settings"
import { setTableCloth } from "@pbgo/core/lib/photo"
import { bakeMat, MAT_SIZE, type MatLayer, matKey } from "./mat"
import { lightBetween, poolPixels } from "./mat-field"
import { type Vignette, vignetteTable } from "./table-vignette"
import { MATCAP_DEFAULTS, matcapTexture, reliefTexture, type SurfaceMatcap } from "./matcap"
import { PLANKS } from "./hard-field"
import { litRelief, reliefHeights } from "./matcap-field"
import { hexChannels } from "./grain-field"

/** A faint wheel of colours that turns through a pool of light, as a conic gradient does: the card back of a game that is a rainbow lights its table so */

/** The layers of a table that are its texture (the rest is its motif), and the size of the end screen's cloth in pixels */
const CLOTH_LEAVES_OUT = new Set<MatLayer["kind"]>(["felt", "wear", "grain", "velvet", "weave", "wood"])
const CLOTH_SIZE = 1024

/**
 * The cloth that the end screen lays on its card, from a table's colour and layers: its motif alone and, under it, the table's own texture (its felt, grain, wear, velvet or weave on its colour), as the game has them, or the relief of its lit material (`matcap`) lit flat (`fabricPicture`). Null when
 * a picture cannot be read.
 */
export function clothPictures(color: string, layers: readonly MatLayer[], matcap?: SurfaceMatcap): { motif: string; texture: string } | null {
  const motif = pictureOf(bakeMat(color, layers.filter((layer) => !CLOTH_LEAVES_OUT.has(layer.kind)), CLOTH_SIZE))
  // A table whose fabric is a lit material with no texture among its layers (`TABLE_FABRICS`: felt, velvet, glass) has its relief, lit flat, as the texture; a varnished wood keeps its baked boards
  const own = layers.filter((layer) => CLOTH_LEAVES_OUT.has(layer.kind))
  const texture = matcap && own.length === 0 ? fabricPicture(color, matcap, CLOTH_SIZE) : pictureOf(bakeMat(color, own, CLOTH_SIZE))
  return motif && texture ? { motif, texture } : null
}

/** A baked picture as a data URL, the texture let go */
function pictureOf(baked: ReturnType<typeof bakeMat>): string | null {
  const canvas = baked.image as HTMLCanvasElement | undefined
  const url = canvas?.toDataURL ? canvas.toDataURL("image/png") : null
  baked.dispose()
  return url
}

export type PoolGlow = {
  /** The colours of the wheel, going round once: give the first again at the end, so that the circle closes with no seam */
  colors: readonly string[]
  /** How strong it is where it is brightest, 0 to 1 (default 0.14): low, so that the cards stay the brightest colours of the table */
  strength?: number
}

/** A pool of light on the middle of the table, as a vignette is: the table is lit there and falls away to its own colour toward its far parts */
export type SurfaceLight = {
  /** `#rrggbb`: the light added to the table at the middle of the pool. Dark: a light that is seen is a spotlight and no vignette (a mat of `#0d0d10` lit with `#2a2b30` reads as dark grey in the middle and black at the edges). Give this or `center` */
  color?: string
  /** `#rrggbb`: the colour the table has at the middle of the pool, which is what a game's settings say (`surface`, in the middle, over `surfaceDark`, beyond). The light is what it has more than the table's own colour, channel by channel. Instead of `color` */
  center?: string
  /** How far the pool reaches, in world units (default `LIGHT_RADIUS`) */
  radius?: number
  /** How much wider than deep the pool is (default 1, a circle): above 1 an ellipse across the table, as wide windows see it */
  stretch?: number
  /** Where its middle lies on the table (default the middle of the table) */
  at?: { x: number; z: number }
  /** A faint wheel of colours turning through the pool */
  glow?: PoolGlow
}

export type SurfaceProps = {
  /** The colour of the table, and of everything beyond it: a picture fades into it with distance, so the table has no edge and no horizon. It is the bottom of the mat: the layers are laid over it */
  color: string
  /** What lies on the table, from the bottom up, each layer laid over what is below it: a lattice, a mosaic, a grain, a picture of the game's own (wood, stone, leather, cloth) with the blend that suits it, a flat colour. They are baked once into one seamless picture that repeats over the whole table (`MatLayer`) */
  layers?: readonly MatLayer[]
  /** Pixels across the baked picture of the layers, a power of two (default `MAT_SIZE`): more for a picture with detail that is seen up close */
  resolution?: number
  /** How many world units one repeat of the picture covers (default `SURFACE_TILE`) */
  tile?: number
  /** A pool of light on the table: lit at its middle and darker toward the edges, drawn on the table and under everything, so the cards and the plates are not darkened by it. It is added to the colour and the picture, so the picture shows through everywhere alike */
  light?: SurfaceLight
  /** The table drawn as a material lit in a matcap, with the relief of a cloth: it catches the light where it faces it and darkens where it turns away, the same on every board and with no light in the scene. The layers, if any, are laid over the material and darken it (`SurfaceMatcap`) */
  matcap?: SurfaceMatcap
}

/** How far a pool of light reaches unless told otherwise: a little past the far seats of a table of eight */
export const LIGHT_RADIUS = 20

/**
 * The cloth of a game's table, the same recipe for every game (the owner's, 2026-12-13): a flat colour of the game's own hue, the fabric of the game's world (`fabric`, one of `TABLE_FABRICS`: a fine weave by default) and a motif of the game's own laid
 * tone on tone (`motif`, one `MatLayer` or several, a motif left out while its picture loads); no wear and no pool of light. Give the `Table` its vignette (`TABLE_VIGNETTE`), which darkens the table itself
 */
export function gameCloth(color: string, motif?: MatLayer | readonly (MatLayer | null | false)[] | null | false, fabric: TableFabric = "weave"): SurfaceProps {
  const motifs = (Array.isArray(motif) ? motif : [motif]).filter((layer): layer is MatLayer => Boolean(layer))
  const { layers = [], matcap }: Fabric = TABLE_FABRICS[fabric]
  return { color, layers: [...layers, ...motifs], ...(matcap && { matcap }), resolution: 2048, tile: 10 }
}

/**
 * The fabric of every game's table: a fine, even weave of the cloth's own colour, seen from where the players sit (the owner, 2026-12-15: no fingerprints, scuffs, rings or hairs on a table, the felt and the wear made it look dirty). `gameCloth` lays it
 * under the motif; a board that builds its own cloth lays it too
 */
export const TABLE_WEAVE: MatLayer = { kind: "weave", strength: 0.22, threads: 300 }

/** A table of clean wooden boards in the cloth's own colour (the owner, 2026-12-15: wood for Skull King): seven planks across a repeat, two boards to a plank, their joints staggered, no knot, stain or scratch */
export const TABLE_WOOD: MatLayer = { kind: "wood", strength: 0.7, planks: 7, boards: 2, rings: 7 }

/** A fabric of a table: layers baked under the motif (a pattern of the cloth, seen up close), or a material lit as the cloth is (a `neutral` matcap with its relief as a normal map, which lights the baked colour and motif without tinting them) */
export type Fabric = { layers?: readonly MatLayer[]; matcap?: SurfaceMatcap }

/**
 * The fabrics a game's table can be made of, picked for the game's world and each clean: no fingerprints, scuffs, rings or long hairs (the owner, 2026-12-15). `weave` a fine linen baked under the motif (`TABLE_WEAVE`, the owner's pick for Flip 7);
 * `felt` a new wool felt, a fine relief matted tight; `velvet` a smooth pile with a broad, soft sheen that moves as the eye does; `glass` a smooth, glossy surface with no relief and a tight sheen, as glass or ice; `metal` a dark brushed plate with a few shallow dents; `planks` the thick, worn boards of an old table; `wood` clean boards baked
 * under the motif (`TABLE_WOOD`) under a soft varnish
 */
export const TABLE_FABRICS = {
  weave: { layers: [TABLE_WEAVE] },
  felt: { matcap: { neutral: true, cloth: "grain", weave: 0.6, relief: 0.45, soft: 0, shade: 0.3, sheen: 0.02, tightness: 3 } },
  velvet: { matcap: { neutral: true, cloth: "grain", weave: 2, relief: 0.6, soft: 3, shade: 0.55, sheen: 0.12, tightness: 1.2 } },
  glass: { matcap: { neutral: true, relief: 0, shade: 0.25, sheen: 0.16, tightness: 14 } },
  metal: { matcap: { neutral: false, cloth: "metal", weave: 16, relief: 1, shade: 0.85, sheen: 0.16, tightness: 9 } },
  planks: { layers: [{ kind: "wood", strength: 0.95, ...PLANKS }], matcap: { neutral: true, cloth: "planks", weave: 10, relief: 1, shade: 0.55, sheen: 0.05, tightness: 5 } },
  wood: { layers: [TABLE_WOOD], matcap: { neutral: true, relief: 0, shade: 0.2, sheen: 0.06, tightness: 6 } },
} as const satisfies Record<string, Fabric>

export type TableFabric = keyof typeof TABLE_FABRICS

/** Where the light of a flat fabric comes from: the far left of the table, low */
const FLAT_LIGHT = { x: -0.6, y: -0.8, z: 0.8 }

/** How far a flat fabric moves the colour at most, a share of it */
const FLAT_STRENGTH = 0.35

/**
 * A table's fabric as a flat picture of `size` pixels square, for a surface that cannot be lit (the end screen's card): the relief of `fabric` (a name of `TABLE_FABRICS`, or a surface's own `matcap`) lit from one side over `color`, as many repeats across as the table has across one tile of its
 * mat (`tile` world units, 10 for `gameCloth`), so that it lies at the scale of the motif baked at the same size. A data URL, or null where there is no canvas
 */
export function fabricPicture(color: string, fabric: TableFabric | SurfaceMatcap = "weave", size = 1024, tile = 10): string | null {
  if (typeof document === "undefined") return null
  const own: Fabric = typeof fabric === "string" ? TABLE_FABRICS[fabric] : { matcap: fabric }
  if (own.layers?.length || !own.matcap) {
    const baked = bakeMat(color, own.layers ?? [], size)
    const url = (baked.image as HTMLCanvasElement | undefined)?.toDataURL?.("image/png") ?? null
    baked.dispose()
    return url
  }
  const { weave, soft, seed, cloth, threads, relief } = { ...MATCAP_DEFAULTS, ...own.matcap }
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const [r, g, b] = hexChannels(color)
  if (relief <= 0) {
    canvas.width = canvas.height = size
    ctx.fillStyle = color
    ctx.fillRect(0, 0, size, size)
    return canvas.toDataURL("image/png")
  }
  const repeats = Math.max(1, Math.round(tile / weave))
  const per = Math.max(8, Math.round(size / repeats))
  const gains = litRelief(reliefHeights(per, seed, soft, cloth, threads), per, 3 * relief, FLAT_LIGHT, FLAT_STRENGTH)
  canvas.width = canvas.height = per * repeats
  const image = ctx.createImageData(per, per)
  for (let i = 0; i < per * per; i++) {
    const gain = gains[i]!
    image.data.set([r * gain, g * gain, b * gain, 255], i * 4)
  }
  ctx.putImageData(image, 0, 0)
  for (let y = 0; y < repeats; y++) for (let x = 0; x < repeats; x++) if (x || y) ctx.drawImage(canvas, 0, 0, per, per, x * per, y * per, per, per)
  return canvas.toDataURL("image/png")
}

/** World units one repeat of the picture covers unless told otherwise */
export const SURFACE_TILE = 2

/** How many times the camera's `far` the table is wide, so that wherever the camera stands, the edge of the table lies past where the fog has hidden it */
const REACH = 3

/** Where the fog starts, as a share of the camera's `far`: the cards and the seats lie nearer, so only the picture of the table fades */
const FOG_START = 0.5

/** How far the table is pushed back in the depth buffer, in the units of `polygonOffset`: the surface is one plane a thousand units wide, whose depth is not exact over such a size, so what lies a hair above it (the plates of a board, the line of a zone) would sink into it where the camera looks from far away */
const POLYGON_OFFSET = 4

/** Keeps the picture sharp where the table runs off toward the horizon */
const ANISOTROPY = 8

/** How high above the table the pool of light lies: a hair, over the surface and under everything that stands on it */
const LIGHT_Y = 0.002

/** Pixels across the picture of a pool of light: a gradient, so a few hundred are plenty */
const POOL_SIZE = 512

/** The default strength of the wheel of colours of a pool */
const GLOW_STRENGTH = 0.14

/** The picture of a pool of light for a colour: black at its edge, the colour of the light at its middle, each level dithered so that it does not band, and the wheel of colours of the glow added over it. It is added to the table */
function poolTexture(color: string, glow?: PoolGlow): CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = POOL_SIZE
  const ctx = canvas.getContext("2d")!
  const image = ctx.createImageData(POOL_SIZE, POOL_SIZE)
  image.data.set(poolPixels(color, POOL_SIZE))
  ctx.putImageData(image, 0, 0)
  if (glow && glow.colors.length > 0) {
    const strength = glow.strength ?? GLOW_STRENGTH
    // The wheel, kept to the middle by a radial mask, then added over the pool
    const wheel = document.createElement("canvas")
    wheel.width = wheel.height = POOL_SIZE
    const g = wheel.getContext("2d")!
    const cone = g.createConicGradient(-Math.PI / 2, POOL_SIZE / 2, POOL_SIZE / 2)
    glow.colors.forEach((colour, i) => cone.addColorStop(i / Math.max(1, glow.colors.length - 1), colour))
    g.fillStyle = cone
    g.fillRect(0, 0, POOL_SIZE, POOL_SIZE)
    g.globalCompositeOperation = "destination-in"
    const mask = g.createRadialGradient(POOL_SIZE / 2, POOL_SIZE / 2, 0, POOL_SIZE / 2, POOL_SIZE / 2, POOL_SIZE / 2)
    mask.addColorStop(0, `rgba(0,0,0,${strength})`)
    mask.addColorStop(0.45, `rgba(0,0,0,${strength * 0.7})`)
    mask.addColorStop(1, "rgba(0,0,0,0)")
    g.fillStyle = mask
    g.fillRect(0, 0, POOL_SIZE, POOL_SIZE)
    ctx.globalCompositeOperation = "lighter"
    ctx.drawImage(wheel, 0, 0)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function Pool({ light, table }: { light: SurfaceLight; table: string }) {
  const { radius = LIGHT_RADIUS, stretch = 1, at, glow } = light
  // The light added to the table: the one asked for, or what the middle of the pool has more than the table
  const color = light.center ? lightBetween(light.center, table) : (light.color ?? "#000000")
  const wheel = glow ? JSON.stringify(glow) : ""
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `wheel` is `glow` as text: a game may make its glow again on every render, and the picture is painted again only when it changed
  const map = useMemo(() => poolTexture(color, glow), [color, wheel])
  useEffect(() => () => map.dispose(), [map])
  return (
    <mesh position={[at?.x ?? 0, LIGHT_Y, at?.z ?? 0]} rotation-x={-Math.PI / 2} renderOrder={-1} raycast={() => null}>
      <planeGeometry args={[radius * 2 * stretch, radius * 2]} />
      {/* Added to the table, not laid over it; and not fogged, which would add the table's colour to the far side of the pool */}
      <meshBasicMaterial map={map} blending={AdditiveBlending} transparent depthWrite={false} fog={false} toneMapped={false} polygonOffset polygonOffsetFactor={POLYGON_OFFSET - 2} polygonOffsetUnits={POLYGON_OFFSET - 2} />
    </mesh>
  )
}

/** The table the cards lie on, endless: its colour is the one the canvas is cleared to, so it reaches every way the camera can look, and a picture repeats over a plane far wider than the camera sees and fades into that colour. It takes no clicks. What the Floor folder of the debug panel changed lies over the props */
export function Surface({ vignette, ...props }: SurfaceProps & { vignette?: Vignette }) {
  useSettingsVersion()
  // The vignette is laid on the material of the table when it is made: a new one for a new vignette
  const vignetteKey = vignette ? JSON.stringify(vignette) : ""
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `vignetteKey` is `vignette` as text: a board may make it again on every render
  const withVignette = useCallback((material: Material | null) => void (material && vignette && vignetteTable(material, vignette)), [vignetteKey])
  const { color, layers, resolution = MAT_SIZE, tile = SURFACE_TILE, light, matcap } = { ...props, ...FLOOR_OVERRIDE }
  const matcapKey = matcap ? JSON.stringify({ ...matcap, picture: undefined }) : ""
  const far = useThree((s) => (s.camera as PerspectiveCamera).far)
  const width = far * REACH
  const repeat = width / tile
  // The layers baked into one picture, once for each mat: a game may make them again on every render, and the key is the same while they are
  const key = layers && layers.length > 0 ? matKey(color, layers, resolution) : ""
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` says whether the colour, the layers or the resolution changed, and the layers are read from here only to bake them
  const baked = useMemo(() => (key ? bakeMat(color, layers ?? [], resolution) : null), [key])
  useEffect(() => () => baked?.dispose(), [baked])
  // The picture of the cloth, for the end screen to lay on its card
  useEffect(() => {
    if (!key) return
    // The end screen lays the cloth's motif alone: no grain (felt, velvet, weave) and no wear (the scuffs and rings that make a table lived-in read as dirt once the motif is lifted)
    const pictures = clothPictures(color, layers ?? [], matcap)
    if (pictures) return setTableCloth(pictures)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- baked again only when the mat or its material changes, which its key and the material's text say
  }, [key, matcapKey])
  const source = baked
  // The table's own copy of the baked picture, which wraps and repeats over the plane
  const picture = useMemo(() => {
    if (!source) return null
    const copy = source.clone()
    copy.wrapS = copy.wrapT = RepeatWrapping
    copy.repeat.set(repeat, repeat)
    copy.anisotropy = Math.max(copy.anisotropy, ANISOTROPY)
    copy.needsUpdate = true
    return copy
  }, [source, repeat])
  useEffect(() => () => picture?.dispose(), [picture])

  return (
    <>
      <color attach="background" args={[color]} />
      {light && <Pool light={light} table={color} />}
      {(picture || matcap) && <fog attach="fog" args={[color, far * FOG_START, far]} />}
      {matcap ? (
        <MatcapPlane color={color} matcap={matcap} picture={picture} width={width} vignette={withVignette} vignetteKey={vignetteKey} />
      ) : (
        picture && (
          <mesh rotation-x={-Math.PI / 2} renderOrder={-1} raycast={() => null}>
            <planeGeometry args={[width, width]} />
            <meshBasicMaterial key={vignetteKey} ref={withVignette} map={picture} toneMapped={false} polygonOffset polygonOffsetFactor={POLYGON_OFFSET} polygonOffsetUnits={POLYGON_OFFSET} />
          </mesh>
        )
      )}
    </>
  )
}

/** The sphere of a `neutral` matcap: white, so that it lights the colour of the baked layers without tinting it */
const NEUTRAL = "#ffffff"

/** The plane of the table in a matcap: the lit sphere painted from the table's colour (or the game's own), the relief of the cloth repeating every `weave` world units, and the baked layers over it */
function MatcapPlane({ color, matcap, picture, width, vignette, vignetteKey }: { color: string; matcap: SurfaceMatcap; picture: CanvasTexture | null; width: number; vignette: (material: Material | null) => void; vignetteKey: string }) {
  const { picture: own, shade, sheen, tightness, light, relief, weave, soft, seed, cloth: kind, threads, neutral } = { ...MATCAP_DEFAULTS, ...matcap, ...MATCAP_OVERRIDE }
  const lit = neutral && picture ? NEUTRAL : color
  const lightKey = `${light.x},${light.y},${light.z}`
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `lightKey` is `light` as text: a game may make its matcap again on every render, and the sphere is painted again only when it changed
  const sphere = useMemo(() => matcapTexture(own, { color: lit, shade, sheen, tightness, light }), [own, lit, shade, sheen, tightness, lightKey])
  useEffect(() => () => sphere.dispose(), [sphere])
  const repeats = width / weave
  // Baked again when the cloth changes, not when its depth does: the depth is the material's `normalScale`
  const raised = relief > 0
  const cloth = useMemo(() => (raised ? reliefTexture(seed, soft, repeats, kind, threads) : null), [raised, seed, soft, repeats, kind, threads])
  useEffect(() => () => cloth?.dispose(), [cloth])
  const scale = useMemo(() => new Vector2(relief, relief), [relief])
  return (
    <mesh rotation-x={-Math.PI / 2} renderOrder={-1} raycast={() => null}>
      <planeGeometry args={[width, width]} />
      <meshMatcapMaterial
        key={`${cloth ? "relief" : "flat"}-${picture ? "picture" : "bare"}-${vignetteKey}`}
        ref={vignette}
        matcap={sphere}
        map={picture}
        normalMap={cloth}
        normalScale={scale}
        toneMapped={false}
        polygonOffset
        polygonOffsetFactor={POLYGON_OFFSET}
        polygonOffsetUnits={POLYGON_OFFSET}
      />
    </mesh>
  )
}

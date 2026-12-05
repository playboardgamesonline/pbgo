// The live specimens of the in-game pages of the design docs (`docs/design`): one component for each piece the markdown shows, registered by name below. The words around them are the page's.

import "@fontsource-variable/alegreya"
import { cache } from "react"
import type { Specimens } from "@pbgo/docs/markdown"
import { PlayersStripView, type StripData } from "@pbgo/core/components/game/players-strip-view"
import { SeatLabel, type SeatSize } from "@pbgo/core/components/game/seat-label"
import { pendingSeats } from "@pbgo/core/lib/pending-seats"
import { defaultSettings, defaultTheme, themeStyle, UPLOADED_ACCENT_FONT } from "@pbgo/core/lib/settings"
import { baseSkin, fill } from "@pbgo/core/lib/skin"
import { seatTheme } from "@pbgo/core/lib/ui-theme"
import { getGame } from "@pbgo/games"
import { AnnouncementSpecimen } from "./announcement-specimen"
import { GameOverSpecimen } from "./game-over-specimen"
import { Crown, GameScope, TABLE_BACKDROP, type GameLook } from "./game-scope"
import { Frame, Snippet } from "./text"

/** The two games drawn side by side: the live one and the template, whose look is the most different from it */
const SLUGS = ["courtisans", "template"] as const

/**
 * The font stacks of each game, written out. The hub loads neither a game's stylesheet nor its font files, so a family this page
 * cannot load falls to the next one of the stack (Georgia, a serif). Mirrors `games/<slug>/src/styles.css`; a game's accent font is
 * the file uploaded in its Gamemaster › Visual, whose family is `UPLOADED_ACCENT_FONT`.
 */
const FONTS: Record<string, GameLook["fonts"]> = {
  courtisans: { body: '"Alegreya Variable", Georgia, serif', title: '"Alegreya Variable", Georgia, serif', accent: `"${UPLOADED_ACCENT_FONT}", Georgia, serif` },
  template: {
    body: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
    title: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
    accent: null,
  },
}

/** `--font-body` of `game.css`, for a game that sets none */
const CORE_FONT = 'ui-rounded, "Avenir Next", "Nunito", system-ui, -apple-system, sans-serif'

async function lookOf(slug: string): Promise<GameLook | null> {
  const game = await getGame(slug)
  if (!game) return null
  const { binding } = game
  const skin = baseSkin(binding, "en")
  const { texts } = skin
  const fonts = FONTS[slug] ?? { body: CORE_FONT, title: CORE_FONT, accent: null }
  return {
    slug,
    name: game.name,
    tokens: themeStyle(defaultSettings(binding)),
    colors: defaultTheme(binding),
    fonts,
    ui: binding.UI_THEME,
    playerColors: skin.playerColors,
    labels: {
      scoreboard: texts.scoreboard,
      winnerTitle: texts.winnerTitle,
      defeatTitle: texts.defeatTitle,
      shareResult: texts.shareResult,
      pointsShort: texts.pointsShort,
      players: texts.players,
      playersReady: texts.playersReady,
      seatDone: texts.seatDone,
      seatWaiting: texts.seatWaiting,
      seatAway: texts.seatAway,
      you: texts.you,
    },
  }
}

/** The looks of the two games, read once for the page however many specimens draw them */
const looksOf = cache(async (): Promise<GameLook[]> => (await Promise.all(SLUGS.map(lookOf))).filter((look): look is GameLook => look !== null))

const TABLE = "rounded-lg p-6 ring-1 ring-foreground/10"

/** One game per column, two columns from `lg` up */
const COLUMNS = "grid grid-cols-1 gap-6 lg:grid-cols-2"

function Caption({ look }: { look: GameLook }) {
  return (
    <p className="text-sm text-muted-foreground">
      {look.name} · {look.ui?.motion ?? "calm"} motion
    </p>
  )
}

/** An account picture, as the seat label will get one from PLT-13: a stand-in drawn here */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#cfd8dc"/><circle cx="50" cy="40" r="18" fill="#607d8b"/><path d="M14 100c4-26 20-34 36-34s32 8 36 34z" fill="#607d8b"/></svg>',
)}`

const SIZES: readonly SeatSize[] = ["xs", "sm", "md", "lg", "xl"]

function SeatSpecimen({ look }: { look: GameLook }) {
  const theme = seatTheme(look.ui?.seat)
  const [a, b, c] = look.playerColors
  return (
    <div className="flex flex-col gap-2">
      <Caption look={look} />
      <GameScope look={look}>
        <div className={`${TABLE} flex flex-col gap-6 text-foreground`} style={{ background: TABLE_BACKDROP }}>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            {SIZES.map((size) => (
              <SeatLabel key={size} nickname="Ana" color={a} theme={theme} size={size} className="font-display" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <SeatLabel nickname="Ben" color={b} theme={theme} name="seat" className="font-display" />
            <SeatLabel nickname="Ben" color={b} theme={theme} name="ink" className="font-display" />
            <SeatLabel nickname="Chloé" color={c} theme={theme} imageUrl={PICTURE} className="font-display" />
            <SeatLabel nickname="Ana" color={a} theme={theme} className="font-display" corner={<Crown className="size-3.5 text-accent-game" />}>
              <span className="text-xs opacity-60">{look.labels.you}</span>
            </SeatLabel>
          </div>
        </div>
      </GameScope>
    </div>
  )
}

/** Four seats of a table where the game waits for two of them, then ten where the strip collapses */
function stripOf(look: GameLook, count: number, waiting: readonly string[], away: readonly string[]): StripData {
  const names = ["Ana", "Ben", "Chloé", "Dario", "Eva", "Farid", "Gaia", "Hugo", "Inès", "Jules"]
  const players = names.slice(0, count).map((nickname, i) => ({ id: `p${i}`, nickname }))
  const seats = pendingSeats({ players, waitingFor: waiting, present: players.map((p) => p.id).filter((id) => !away.includes(id)), meId: "p0" })
  if (!seats) throw new Error("A strip needs at least two players the game waits for")
  return { ...seats, seats: seats.seats.map((seat, i) => ({ ...seat, color: look.playerColors[i % look.playerColors.length] })) }
}

function StripSpecimen({ look }: { look: GameLook }) {
  const theme = seatTheme(look.ui?.seat)
  const labels = {
    players: look.labels.players,
    done: look.labels.seatDone,
    waiting: look.labels.seatWaiting,
    away: look.labels.seatAway,
    you: look.labels.you,
  }
  const rows = [
    { strip: stripOf(look, 4, ["p1", "p2"], ["p2"]), title: "Waiting for 2 players" },
    { strip: stripOf(look, 10, ["p1", "p2", "p5", "p7"], ["p5"]), title: "Waiting for 4 players" },
  ]
  return (
    <div className="flex flex-col gap-2">
      <Caption look={look} />
      <GameScope look={look}>
        <div className={`${TABLE} flex flex-col gap-8`} style={{ background: TABLE_BACKDROP }}>
          {rows.map(({ strip, title }, i) => (
            // the ticker's frame: the main line, then the strip under it
            <div key={title} className="flex flex-col items-end text-right text-foreground [text-shadow:0_1px_4px_rgb(0_0_0/60%)]">
              <p className="inline-flex items-center gap-1.5 font-display text-lg tracking-[0.14em] uppercase">{title}</p>
              <PlayersStripView
                className="mt-2"
                strip={strip}
                theme={theme}
                defaultOpen={i === 1}
                labels={{ ...labels, ready: fill(look.labels.playersReady, { ready: strip.ready, total: strip.total }) }}
              />
            </div>
          ))}
        </div>
      </GameScope>
    </div>
  )
}

async function GameThemes() {
  const looks = await looksOf()
  return (
    <>
      <div className={COLUMNS}>
        {looks.map((look) => (
          <div key={look.slug} className="flex flex-col gap-3">
            <GameScope look={look}>
              <div className="flex flex-col gap-4 rounded-lg bg-background p-6 text-foreground ring-1 ring-foreground/10">
                <p className="font-display text-3xl">{look.name}</p>
                <p>Body text in the game&apos;s body font, with a line to read.</p>
                {look.fonts.accent && <p className="text-2xl" style={{ fontFamily: "var(--font-accent)" }}>Accent font</p>}
                <div className="flex flex-wrap gap-2">
                  {(["background", "foreground", "accent", "surface", "surfaceDark"] as const).map((token) => (
                    <span key={token} className="flex flex-col gap-1 text-xs">
                      <span className="h-10 w-16 rounded-md ring-1 ring-foreground/20" style={{ background: look.colors[token] }} />
                      <span className="opacity-70">{token}</span>
                    </span>
                  ))}
                </div>
              </div>
            </GameScope>
            <Snippet>{`UI_THEME = ${JSON.stringify(look.ui ?? {}, null, 2)}`}</Snippet>
          </div>
        ))}
      </div>
    </>
  )
}

async function SeatLabels() {
  const looks = await looksOf()
  return (
    <Frame>
      <div className={COLUMNS}>
        {looks.map((look) => (
          <SeatSpecimen key={look.slug} look={look} />
        ))}
      </div>
    </Frame>
  )
}

async function PlayersStrips() {
  const looks = await looksOf()
  return (
    <Frame>
      <div className={COLUMNS}>
        {looks.map((look) => (
          <StripSpecimen key={look.slug} look={look} />
        ))}
      </div>
    </Frame>
  )
}

async function AnnouncementsStage() {
  const looks = await looksOf()
  return (
    <Frame>
      <AnnouncementSpecimen looks={looks} />
    </Frame>
  )
}

async function GameOverScreens() {
  const looks = await looksOf()
  return (
    <Frame>
      <GameOverSpecimen looks={looks} />
    </Frame>
  )
}

/** A player's picture in the banner's specimen: a round stand-in in the player's colour */
function Face({ color, name, className }: { color: string | undefined; name: string; className: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-black/70 ${className}`} style={{ background: color }}>
      {name[0]}
    </span>
  )
}

/** The pictograms of the reference rows, drawn here: a round, a goal */
const INFO_ICONS = {
  round: "M12 3a9 9 0 1 0 9 9M12 7v5l3 2M17 3h4v4M21 3l-5 5",
  goal: "M5 21V4M5 4h11l-2 4 2 4H5",
} as const

/** The reference row: a pictogram, a label, then the value, which is what the eye looks for */
function InfoRow({ icon, label, value }: { icon: keyof typeof INFO_ICONS; label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5 opacity-60">
        <path d={INFO_ICONS[icon]} />
      </svg>
      <span className="text-foreground/60">{label}</span>
      <span className="font-semibold text-foreground tabular-nums">{value}</span>
    </span>
  )
}

/**
 * The banner with made-up lines. Its head is one block: the picture of the player whose turn it is, ringed in their colour, with the turn line and the information of the turn (two reference rows and a component of the game's own) beside it. The log
 * follows close under it.
 */
function Banner({ look }: { look: GameLook }) {
  const [a, b, c] = look.playerColors
  const name = (label: string, color: string | undefined) => (
    <span className="font-semibold brightness-150" style={{ color }}>
      {label}
    </span>
  )
  return (
    <div className="flex max-w-lg flex-col gap-4 text-foreground">
      <div className="flex items-center gap-2.5">
        <span className="rounded-full p-0.5 ring-2" style={{ "--tw-ring-color": b } as React.CSSProperties}>
          <Face color={b} name="Ben" className="size-8 text-sm" />
        </span>
        <div className="flex flex-col gap-1.5">
          <p className="font-display text-xl leading-none font-semibold tracking-[-0.01em]">{name("Ben", b)}&apos;s turn</p>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm leading-none">
            <InfoRow icon="round" label="Round" value="3" />
            <InfoRow icon="goal" label="First to" value="200" />
            {/* a game's own component, beside the reference rows: the colours out of the deal */}
            <span className="inline-flex items-center gap-1.5">
              <span className="text-foreground/60">Out</span>
              {[a, c].map((color, i) => (
                <span key={i} className="size-2.5 rounded-full ring-1 ring-foreground/30" style={{ background: color }} />
              ))}
            </span>
          </div>
        </div>
      </div>
      <ol className="flex flex-col items-start gap-2.5 pl-[0.5625rem] text-sm leading-snug text-foreground/75">
        {/* a turn of several moves: the player once, then their moves in the order they were played, hung on a thread that runs down from their picture */}
        <li className="flex gap-2">
          <span className="flex flex-col items-center">
            <Face color={b} name="Ben" className="size-[1.125rem] text-[0.5625rem]" />
            <span aria-hidden className="mt-1 w-px flex-1 rounded-full bg-foreground/25" />
          </span>
          <span className="flex flex-col gap-1">
            {name("Ben", b)}
            <span>draws a 7</span>
            <span>draws a 3</span>
            <span>plays Second Chance</span>
          </span>
        </li>
        {/* a turn of one move: one line */}
        <li className="flex items-center gap-2">
          <Face color={a} name="Ana" className="size-[1.125rem] text-[0.5625rem]" />
          <span>{name("Ana", a)} stays and banks 18</span>
        </li>
        <li className="flex gap-2 opacity-60">
          <span className="flex flex-col items-center">
            <Face color={c} name="Chloé" className="size-[1.125rem] text-[0.5625rem]" />
            <span aria-hidden className="mt-1 w-px flex-1 rounded-full bg-foreground/25" />
          </span>
          <span className="flex flex-col gap-1">
            {name("Chloé", c)}
            <span>draws a 12</span>
            <span>draws a 12 and busts</span>
          </span>
        </li>
      </ol>
    </div>
  )
}

/** The games the banner is drawn for: one with a font of its own, one with the font every game starts from */
const BANNER_SLUGS = ["courtisans", "flip-7"] as const

async function TurnBanners() {
  const looks = (await Promise.all(BANNER_SLUGS.map(lookOf))).filter((look): look is GameLook => look !== null)
  return (
    <Frame>
      <div className={COLUMNS}>
        {looks.map((look) => (
          <div key={look.slug} className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">{look.name}</p>
            <GameScope look={look}>
              <div className="rounded-lg p-8 ring-1 ring-foreground/10" style={{ background: TABLE_BACKDROP }}>
                <Banner look={look} />
              </div>
            </GameScope>
          </div>
        ))}
      </div>
    </Frame>
  )
}

export const inGameSpecimens: Specimens = {
  "game-themes": GameThemes,
  "seat-label": SeatLabels,
  "players-strip": PlayersStrips,
  "announcements": AnnouncementsStage,
  "game-over": GameOverScreens,
  "turn-banner": TurnBanners,
}

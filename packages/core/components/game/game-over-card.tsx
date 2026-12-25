"use client";

import { SCROLL_EDGES, useScrollEdges } from "./scroll-edges";
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  Award01Icon,
  RepeatIcon,
  Share01Icon,
  SparklesIcon,
  Tick02Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { AnimatePresence, animate, motion as animated } from "motion/react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { rankLabel, type Rank } from "@pbgo/ui/ranks";
import { pointsLabel, pointsTone } from "@pbgo/ui/results";
import { cn } from "@pbgo/ui/utils";
import {
  resultLine,
  rewardsMotion,
  scoreText,
  sectionMotion,
  winnersLine,
  winningMargin,
  type Summary,
} from "../../lib/game-over";
import { EASE_STANDARD, fade, travel, type Motion } from "../../lib/motion-preference";
import type { RankChange } from "../../lib/rank-change";
import { rematchLine, type Rematch } from "../../lib/rematch";
import {
  gameOverStyle,
  type GameOverTheme,
  type SeatTheme,
} from "../../lib/ui-theme";
import { PrimaryButton } from "../home/screen";
import {
  HistoryPanel,
  ScoresPanel,
  panelId,
  tabId,
  ViewDots,
  ViewPanel,
  type GameOverView,
} from "./game-over-panels";
import {
  ACCENT,
  Crowned,
  PODIUM_COLOURS,
  Faces,
  namesOf,
  type CrownMark,
  type PodiumPlace,
  type ResultDetailRenderer,
} from "./game-over-parts";
import type { HistoryTurn } from "./ticker";
import { useText, useWords } from "../skin-provider";

export type { GameOverView } from "./game-over-panels";
export type { PodiumPlace, ResultDetailRenderer } from "./game-over-parts";

// The end screen, in the platform's hand and the game's colours: its type and its corners are the platform's (`brand-type`: Geist, one weight, smoothed corners), its background, ink and accent the game's. A card centered on the screen, over a light veil (`GameOverVeil`), which the visitor closes to look at the table and opens again (`ResultsButton`). It wears what a game gives its screens: the surface and ink
// of `UI_THEME.gameOver`, the ring and the name colours of `UI_THEME.seat` (the pictures are always round), the game's art at its head, and its crown. From the top: the winner on the game's art, how the game ended for the visitor and who
// won; a switch to the scores and the history; the other places in rows and what the game gave the visitor, counting up; for a guest, the invitation to make an account; on the foot, half on and half off, the share, "Rematch" and "Continue". Pure presentation,
// no game context: the connected `GameOver` feeds it from the game, the design docs with samples. The names and the score lines are what the players and the game wrote; every other word is the platform's, in the visitor's language (`useText`, `useWords`).

/** The small mark after the visitor's name. */
function You() {
  const t = useText();
  return (
    <span className="ml-1.5 inline-block rounded-full bg-current/15 px-1.5 py-0.5 align-middle font-sans text-[0.6875rem] leading-none font-semibold">
      {t("youName")}
    </span>
  );
}

/** A place after the winner's, as a row under the head: its rank, its players and, for a game that counts points, its score. */
/** The colours of a change of rank points, the same in every game: green for a gain, red for a loss, the ink for none. */
const POINTS_TINTS = { success: "#6fd39a", destructive: "#f2837b" } as const;

/** The rank points a ranked game gave or took a player, in a small badge: "+18" in green, "−11" in red. */
export function PointsBadge({
  points,
  className,
}: {
  points: number;
  className?: string;
}) {
  const t = useText();
  const tone = pointsTone(points);
  const tint =
    tone === "success" || tone === "destructive"
      ? POINTS_TINTS[tone]
      : undefined;
  return (
    <span
      aria-label={t("rankPointsOf", { points: pointsLabel(points) })}
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-md px-1.5 font-display text-xs font-semibold tabular-nums",
        !tint && "bg-current/10 opacity-70",
        className,
      )}
      style={
        tint
          ? {
              color: tint,
              background: `color-mix(in oklab, ${tint} 16%, transparent)`,
            }
          : undefined
      }
    >
      {pointsLabel(points)}
    </span>
  );
}

/** The rank points of the only player of a place, when the game counted for the rank and the server said them. */
const placePoints = (
  place: PodiumPlace,
  pointsOf?: Readonly<Record<string, number>>,
) =>
  pointsOf && place.entries.length === 1
    ? pointsOf[place.entries[0]!.result.playerId]
    : undefined;

function Row({
  place,
  meId,
  scored,
  seat,
  pointsOf,
  crown,
}: {
  place: PodiumPlace;
  meId: string | null;
  /** The mark of a winner, drawn in place of the rank when this row is the winners' (the visitor lost and stands at the head) */
  crown?: CrownMark;
  scored: boolean;
  seat: SeatTheme;
  pointsOf?: Readonly<Record<string, number>>;
}) {
  const words = useWords();
  const points = placePoints(place, pointsOf);
  const { entries } = place;
  // The second and the third places keep their medal: silver and bronze, the same in every game
  const medal =
    place.rank === 2 || place.rank === 3
      ? PODIUM_COLOURS[place.rank - 1]
      : undefined;
  const mine = entries.some((entry) => entry.result.playerId === meId);
  return (
    <li
      className={cn(
        "flex h-11 items-center gap-2 rounded-xl px-3.5",
        mine ? "bg-current/[0.13]" : "bg-current/[0.06]",
      )}
    >
      <span
        className={cn(
          "min-w-3 shrink-0 text-center font-display text-sm font-semibold tabular-nums",
          !medal && !crown && "opacity-50",
        )}
        style={medal ? { color: medal } : undefined}
      >
        {crown ? (
          <span style={ACCENT}>
            <Crowned crown={crown} size="size-4" />
          </span>
        ) : (
          place.rank
        )}
      </span>
      <Faces entries={entries} seat={seat} className="size-7 text-xs" />
      <span className="ph-mask min-w-0 flex-1 truncate text-sm font-semibold">
        {place.label ?? namesOf(entries, null, words)}
        {mine && <You />}
      </span>
      {points !== undefined && <PointsBadge points={points} />}
      {scored && entries[0] && (
        <span className="shrink-0 font-display text-base font-semibold tabular-nums">
          {scoreText(entries[0].result.total, words)}
        </span>
      )}
    </li>
  );
}

/**
 * A number that counts up from zero to its value when it is shown (+1, +2, … +18), in about a second, faster for a small one; under reduced motion it is written at once. The markup of the server and the first paint carry the value itself.
 */
export function CountUp({
  to,
  format,
  motion,
}: {
  to: number;
  format: (value: number) => string;
  motion: Motion;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || motion === "reduced" || to === 0) return;
    element.textContent = format(0);
    const controls = animate(0, to, {
      duration: Math.min(1.4, 0.5 + Math.abs(to) * 0.03),
      ease: [0.22, 1, 0.36, 1],
      delay: 0.35,
      onUpdate: (value) => (element.textContent = format(Math.round(value))),
    });
    return () => {
      controls.stop();
      element.textContent = format(to);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarting on each render would never let it end
  }, [to, motion]);
  return (
    <span ref={ref} className="tabular-nums">
      {format(to)}
    </span>
  );
}

/** One thing the game gave the visitor: its mark, its value, big, and, when the value does not say it, what it is. */
function Reward({
  icon,
  mark,
  value,
  label,
  accent,
  muted,
}: {
  icon: IconSvgElement;
  mark?: ReactNode;
  value: ReactNode;
  label?: string;
  accent?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-current/[0.07] px-3.5 py-2.5">
      {mark ?? (
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-current/10"
          style={accent ? ACCENT : undefined}
        >
          <HugeiconsIcon
            icon={icon}
            strokeWidth={2}
            className={cn("size-5", muted && "opacity-70")}
          />
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-1">
        <span
          className={cn(
            "font-display text-lg leading-none font-semibold tabular-nums",
            muted && "opacity-80",
          )}
          style={accent ? ACCENT : undefined}
        >
          {value}
        </span>
        {label && (
          <span className="truncate text-xs leading-none opacity-60">
            {label}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * What the game gave the visitor, under the places: the experience (whatever the mode) and the rank points of a game that counted for the rank, with the emblem and the name of the rank the member has now, each in its own box once it is known. Nothing for a guest, who has neither, and nothing while the game is
 * not written down. The row opens when there is something to say, so that the card grows without a jump.
 */
function Rewards({
  rank,
  emblem,
  motion,
}: {
  rank?: RankChange | null;
  emblem?: (rank: Rank) => ReactNode;
  motion: Motion;
}) {
  const t = useText();
  const ranked = !!rank?.ranked;
  const points = ranked && rank.points !== null ? rank.points : null;
  const xp = rank?.recorded && rank.xp && rank.xp > 0 ? rank.xp : null;
  const tone = pointsTone(points);
  return (
    <AnimatePresence initial={false}>
      {(ranked || xp !== null) && (
        <animated.div
          key="rewards"
          {...rewardsMotion(motion)}
          className="shrink-0 overflow-hidden"
        >
          {/* Apart from the places, under a thin line */}
          <div className="flex flex-col border-t border-current/10 pt-4">
            <div aria-label={t("rewards")} role="group" className="flex gap-3">
              {xp !== null && (
                <Reward
                  icon={SparklesIcon}
                  value={
                    <CountUp
                      to={xp}
                      format={(value) => `+${value} XP`}
                      motion={motion}
                    />
                  }
                  accent
                />
              )}
              {ranked && (
                <Reward
                  icon={
                    points === null
                      ? Award01Icon
                      : points < 0
                        ? ArrowDown01Icon
                        : ArrowUp01Icon
                  }
                  mark={rank.rank && emblem ? emblem(rank.rank) : undefined}
                  value={
                    points === null ? (
                      t("rankedTag")
                    ) : (
                      <CountUp
                        to={points}
                        format={(value) =>
                          value === 0 && points !== 0
                            ? points < 0
                              ? "−0"
                              : "+0"
                            : pointsLabel(value)
                        }
                        motion={motion}
                      />
                    )
                  }
                  label={
                    points === null
                      ? t("rankedGame")
                      : rank.rank
                        ? rankLabel(rank.rank)
                        : t("rankPoints")
                  }
                  accent={tone === "success"}
                  muted={tone === "destructive"}
                />
              )}
            </div>
          </div>
        </animated.div>
      )}
    </AnimatePresence>
  );
}

/** The veil between the board and the card: a light, flat shade, so the table as the game left it is still read; a press on it closes the card. No blur. */
export function GameOverVeil({
  onClose,
  motion,
  className,
}: {
  onClose?: () => void;
  motion: Motion;
  className?: string;
}) {
  return (
    <animated.div
      aria-hidden
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: fade(motion, 0.3), ease: EASE_STANDARD }}
      className={cn(
        "pointer-events-auto absolute inset-0 bg-black/35",
        className,
      )}
    />
  );
}

/** The button that opens the card again once it is closed, in the middle of the foot of the screen: the game's main button. */
export function ResultsButton({
  onOpen,
  className,
}: {
  onOpen?: () => void;
  className?: string;
}) {
  const t = useText();
  return (
    <span className="contents">
      <PrimaryButton
        onClick={onOpen}
        className={cn(
          "brand-type pointer-events-auto h-12 w-auto max-w-none rounded-xl px-6 text-base font-semibold tracking-[-0.01em]! normal-case! shadow-[0_4px_14px_rgb(0_0_0/30%)] hover:scale-100",
          className,
        )}
      >
        <span className="inline-flex items-center gap-2.5">
          <HugeiconsIcon
            icon={Award01Icon}
            strokeWidth={2}
            className="size-5"
          />
          {t("results")}
        </span>
      </PrimaryButton>
    </span>
  );
}

export type GameOverCardProps = {
  /** The game's look for the card (`UI_THEME.gameOver` over its defaults, `gameOverTheme`). */
  theme: GameOverTheme;
  /** The game's look for the pictures of its players (`UI_THEME.seat` over its defaults, `seatTheme`). */
  seat: SeatTheme;
  /** A picture of the table seen from above with nothing on it (`useTableCapture`): the background of the card, clear at the top and fading into its dark colour. Absent: the skin's pattern, faint, in its place. */
  table?: string | null;
  /** The skin's pattern, faint on the card. */
  pattern?: string | null;
  /** The mark of a winner (the skin's host icon or a crown), drawn at the size classes it is given; it takes the colour of the text it sits in, which the card sets to its accent. */
  crown: CrownMark;
  /** The name of the game, the small line over the title. Absent: no line. */
  game?: string;
  /** How the game ended for the visitor. */
  summary: Summary;
  /** The places from the first to the last: the players who share a rank share a place, and a table that plays together has a single one. */
  places: PodiumPlace[];
  /** The ids of the winners: nobody for a table that lost together. */
  winners: readonly string[];
  /** The table plays together and won or lost as one: everybody stands at the head, and there are no rows. */
  together?: "won" | "lost";
  /** The visitor's player id. */
  meId: string | null;
  /** What the game gave the visitor: its rank points when it counted for the rank, and the experience ("+N XP", whatever the mode). Absent for a guest, and while it is not known. */
  rank?: RankChange | null;
  /** The rank points a ranked game gave or took each player, by player id: written beside each of them. Absent for a normal game and while it is not known. */
  pointsOf?: Readonly<Record<string, number>>;
  /** The history of the game as the board gives its ticker (`groupTurns`: the newest turn first, each move rendered by the game). With it the card has its History view. */
  history?: readonly HistoryTurn[];
  /** The lines of the history say who did what themselves (the ticker's `sentences`: `Ben plays Duke`), so the history shows the player's picture before a line and no name. */
  sentences?: boolean;
  /** The view that is open to begin with: the result. */
  defaultView?: GameOverView;
  /** Where the vote for another game stands. */
  rematch: Rematch;
  /** The vote of the visitor is being sent. */
  voting?: boolean;
  /** Asks the table for another game. Absent: the button is off. */
  onRematch?: () => void;
  /** Leaves the finished game for the platform. Absent: the button is off. */
  onContinue?: () => void;
  /** Where a guest signs in (`/login?next=…`): with it, the card invites the visitor to sign in, between the result and the buttons. Absent for a member. */
  signInHref?: string;
  /** The share picture of the result (the table and the places), shown small in the corner of the head. Absent while it is being drawn. */
  shareImage?: string | null;
  /** The page that shares the result (`SharePanel`): it takes the place of everything the card says, the buttons of the foot included, until it goes back. */
  sharing?: ReactNode;
  /** Opens the page that shares the result. Absent while its picture is being drawn. */
  onShare?: () => void;
  /** The emblem of a rank, the platform's picture of its tier, 2.5rem wide: drawn beside the rank points. Absent: an arrow up or down. */
  emblem?: (rank: Rank) => ReactNode;
  /** Closes the card, to look at the table. Absent: the card has no close button. */
  onClose?: () => void;
  renderDetail?: ResultDetailRenderer;
  /** How much it moves: `useMotion()` in a game, picked by hand in a specimen. */
  motion: Motion;
  className?: string;
};

/** The type of the main button of the foot. */
const BUTTON =
  "h-12 max-w-none rounded-xl px-4 text-base font-semibold tracking-[-0.01em]! normal-case! hover:scale-100 active:scale-[0.99]";

/**
 * The invitation of a guest to sign in, at the end of the game they just played: a box of the card's ink with its icon, one line that says what it gives, and the link to the sign-in, which leads to the sign-up too. A plain link: the sign-in is the hub's,
 * another root layout.
 */
export function SignInInvite({ href }: { href: string }) {
  const t = useText();
  return (
    <div className="flex items-center gap-3 rounded-xl bg-current/[0.07] py-2.5 pr-2.5 pl-3.5">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full bg-current/10"
        style={ACCENT}
      >
        <HugeiconsIcon
          icon={UserAdd01Icon}
          strokeWidth={2}
          className="size-4"
        />
      </span>
      <span className="min-w-0 flex-1 text-sm leading-tight font-semibold text-balance">
        {t("signInToSave")}
      </span>
      <a
        href={href}
        className="inline-flex h-9 shrink-0 items-center rounded-xl bg-current/15 px-3 text-sm font-semibold transition-colors hover:bg-current/25 motion-reduce:transition-none"
      >
        {t("signIn")}
      </a>
    </div>
  );
}

/** A round button of the card's corner or foot, with an icon alone. */
const ICON_BUTTON =
  "grid shrink-0 cursor-pointer place-items-center bg-current/10 transition-colors hover:bg-current/20 disabled:cursor-wait disabled:opacity-40 motion-reduce:transition-none";

/**
 * The winner, at the head of the card: the crown and their picture, big; the line under the title names them and says their score. Several pictures side by side for a tie or a team, with the names of a team's players under them, and the rank points
 * of a lone winner of a ranked game under the picture.
 */
function Champion({
  place,
  crowned,
  meId,
  seat,
  crown,
  pointsOf,
  own = false,
  alone = false,
}: {
  place: PodiumPlace;
  /** Nobody comes after them (a table that plays together, a game of one player): the head has the whole page, bigger, with the names of its players */
  alone?: boolean;
  /** What the head is: the winners (default), or the visitor's own place when they did not win */
  own?: boolean;
  crowned: boolean;
  meId: string | null;
  seat: SeatTheme;
  crown: CrownMark;
  pointsOf?: Readonly<Record<string, number>>;
}) {
  const t = useText();
  const words = useWords();
  const { entries } = place;
  const points = placePoints(place, pointsOf);
  return (
    <div
      role="group"
      aria-label={own ? t("yourPlace") : t("firstPlace")}
      className={cn("flex flex-col items-center gap-1.5", alone && "gap-4 short:gap-1.5")}
    >
      <div className="flex flex-col items-center gap-1" style={ACCENT}>
        {crowned ? (
          <Crowned crown={crown} size={alone ? "size-12 short:size-7" : "size-7"} />
        ) : !own ? (
          <span aria-hidden className="h-7" />
        ) : null}
        <Faces
          entries={entries}
          seat={seat}
          className={
            alone
              ? entries.length > 6
                ? "size-12 text-lg"
                : entries.length > 3
                  ? "size-18 text-2xl short:size-12 short:text-lg"
                  : "size-24 text-3xl short:size-16 short:text-xl"
              : entries.length > 3
              ? "size-12 text-lg"
              : entries.length > 1
                ? "size-16 text-xl"
                : "size-20 text-3xl"
          }
        />
      </div>
      {(place.label || alone) && (
        <p className="ph-mask line-clamp-2 text-center text-sm leading-snug font-semibold text-balance opacity-80">
          {namesOf(entries, meId, words)}
        </p>
      )}
      {points !== undefined && <PointsBadge points={points} />}
    </div>
  );
}

/** The places after the winner's, one row each: the rank, the pictures, the name, the rank points of a ranked game and, for a game that counts points, the score. */
function Standings({
  places,
  meId,
  scored,
  seat,
  pointsOf,
  crown,
  winners = [],
}: {
  places: PodiumPlace[];
  meId: string | null;
  scored: boolean;
  seat: SeatTheme;
  pointsOf?: Readonly<Record<string, number>>;
  /** Given when the winners are among the rows: their row wears the crown */
  crown?: CrownMark;
  winners?: readonly string[];
}) {
  const t = useText();
  if (places.length === 0) return null;
  return (
    <ol aria-label={t("otherPlaces")} className="flex flex-col gap-1.5">
      {places.map((place) => (
        <Row
          key={place.rank}
          place={place}
          meId={meId}
          scored={scored}
          seat={seat}
          pointsOf={pointsOf}
          crown={
            crown &&
            place.entries.some((entry) =>
              winners.includes(entry.result.playerId),
            )
              ? crown
              : undefined
          }
        />
      ))}
    </ol>
  );
}

/**
 * The head of a view that is not the result: each view says who won again, in its own words, so that the whole card changes with the view and not the list alone. The winners' pictures, smaller than the result's, under the crown; the title of the
 * view, in the type of the result's; and one line under it.
 */
function ViewHead({
  entries,
  crowned,
  crown,
  seat,
  title,
  accent,
  line,
  label,
}: {
  entries: PodiumPlace["entries"];
  crowned: boolean;
  crown: CrownMark;
  seat: SeatTheme;
  title: string;
  accent?: boolean;
  line: string | null;
  label: string;
}) {
  return (
    <header
      role="group"
      aria-label={label}
      className="flex shrink-0 flex-col items-center gap-2 text-center"
    >
      <div className="flex flex-col items-center gap-1" style={ACCENT}>
        {crowned && <Crowned crown={crown} size="size-6" />}
        <Faces
          entries={entries}
          seat={seat}
          className={entries.length > 3 ? "size-10 text-base" : "size-12 text-lg"}
        />
      </div>
      <h2
        className="mt-1 font-display text-4xl leading-none font-strong tracking-(--tracking-display) text-balance short:text-3xl"
        style={accent ? ACCENT : undefined}
      >
        {title}
      </h2>
      {line && (
        <p className="ph-mask -mt-0.5 text-base leading-snug text-balance opacity-75">
          {line}
        </p>
      )}
    </header>
  );
}

/** The picture to share itself, small, in the corner of the head, with the share mark over it: a press opens the page that shares it. A dashed frame while the picture is being drawn. */
function SharePicture({
  src,
  onShare,
}: {
  src?: string | null;
  onShare?: () => void;
}) {
  const t = useText();
  return (
    <button
      type="button"
      aria-label={t("shareResult")}
      title={t("shareResult")}
      disabled={!onShare}
      onClick={onShare}
      className="group absolute top-4 left-4 z-10 h-[4.5rem] w-24 -rotate-3 cursor-pointer overflow-hidden rounded-lg border-2 border-white/80 bg-black/30 shadow-[0_4px_12px_rgb(0_0_0/40%)] transition-transform hover:rotate-0 disabled:cursor-wait motion-reduce:transition-none"
    >
      {src && (
        <span
          aria-hidden
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${src})` }}
        />
      )}
      <span
        aria-hidden
        className="absolute inset-0 grid place-items-center bg-black/35 text-white transition-colors group-hover:bg-black/20"
      >
        <HugeiconsIcon
          icon={Share01Icon}
          strokeWidth={2.2}
          className="size-5"
        />
      </span>
    </button>
  );
}

/** How the picture of the table goes down into the card's own dark colour: clear at the top, gone at the foot, on an eased curve so that no edge shows */
const TABLE_FADE = "[mask-image:linear-gradient(to_bottom,black,rgb(0_0_0/0.92)_20%,rgb(0_0_0/0.68)_42%,rgb(0_0_0/0.34)_66%,rgb(0_0_0/0.1)_86%,transparent)]";

/** The round button that sits on the foot of the card, half on it and half off. */
const ROUND =
  "grid shrink-0 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none";

/**
 * The end screen. Behind the whole card, a picture of the table itself with nothing on it. At the head the winner's crown and picture, how the game ended for the visitor and who won. Under it the
 * other places, with dots that open the scores and the history in their room; then, apart under a label, what the game gave the visitor, counting up. A guest is invited to sign up. On the foot of the card, half on it and half off, Rematch (wide, the
 * quiet button) and Continue (round, the game's main button, with a big arrow). The table's picture in the corner of the head shares the result. The score of a game that counts no points is not written. `Rematch` says how many of the players still
 * at the table agreed, and a line over the foot says who asked, whom the table waits for and who left (`rematchLine`).
 */
export function GameOverCard({
  theme,
  seat,
  game,
  table,
  pattern,
  crown,
  summary,
  places,
  winners,
  together,
  meId,
  rank,
  pointsOf,
  history,
  sentences,
  defaultView = "result",
  rematch,
  voting = false,
  onRematch,
  onContinue,
  signInHref,
  shareImage,
  sharing,
  onShare,
  onClose,
  emblem,
  renderDetail,
  motion,
  className,
}: GameOverCardProps) {
  const base = useId();
  // The places under the result scroll when they do not all fit (a phone): their edges fade where there is more
  const placesList = useRef<HTMLDivElement>(null);
  useScrollEdges(placesList);
  const t = useText();
  const words = useWords();
  const [chosen, setChosen] = useState<GameOverView>(defaultView);
  const scored = summary.points !== null;
  const line = rematchLine(rematch, words);
  const here = rematch.agreed.length + rematch.waiting.length;
  // The count of the players who agreed means something while another game can still be played
  const asked = rematch.agreed.length > 0 && rematch.enough;
  const entries = places.flatMap((place) => place.entries);
  // The scores line by line are for a game that counts points, the history for a game that gives it: a game with neither has the result alone, and no dots
  const views: GameOverView[] = [
    "result",
    ...(scored && !together ? (["scores"] as const) : []),
    ...(history && history.length > 0 ? (["history"] as const) : []),
  ];
  const view = views.includes(chosen) ? chosen : "result";
  // A picture of a player is always round, whatever shape the game gives the seats on its table, and its initial is in the card's type; the ring and the colour of the names stay the theme's
  const faces: SeatTheme = { ...seat, shape: "disc", font: "var(--font-title)" };
  const won = summary.outcome === "win";
  const sub = resultLine(summary, places, winners, meId, words);
  // The card speaks of the visitor first: one who did not win stands at the head with their place, and the winners lead the rows under it with their crown
  const mine = (place: PodiumPlace) =>
    place.entries.some((entry) => entry.result.playerId === meId);
  const isWinner = (place: PodiumPlace) =>
    place.entries.some((entry) => winners.includes(entry.result.playerId));
  const myPlace =
    !together && winners.length > 0
      ? places.find((place) => mine(place) && !isWinner(place))
      : undefined;
  const head = myPlace ?? places[0];
  const crowned = together
    ? together === "won"
    : !myPlace && !!head && isWinner(head);
  const others = together
    ? []
    : myPlace
      ? places.filter((place) => place !== myPlace)
      : places.slice(1);
  const result =
    others.length > 0 ? (
      <Standings
        places={others}
        meId={meId}
        scored={scored}
        seat={faces}
        pointsOf={pointsOf}
        crown={myPlace ? crown : undefined}
        winners={winners}
      />
    ) : null;
  // Each view has its own head, which tells who won in its words: the result speaks of the visitor, the scores of the winning score and its margin, the history of how long the game was
  const winning = places.filter(isWinner);
  const lead = together
    ? entries
    : (winning.length > 0 ? winning : places.slice(0, 1)).flatMap((place) =>
        place.entries,
      );
  const leadCrowned = together ? together === "won" : winning.length > 0;
  const margin = winningMargin(places, winners);
  const turns = history?.length ?? 0;
  const other =
    view === "history" && history ? (
      <>
        <ViewHead
          label={t("howItWent")}
          entries={lead}
          crowned={leadCrowned}
          crown={crown}
          seat={faces}
          title={t(turns === 1 ? "turnsOne" : "turnsMany", { count: turns })}
          line={winnersLine(places, winners, meId, "past", together, words)}
        />
        <div className="min-h-0 flex-1">
          <HistoryPanel
            history={history}
            entries={entries}
            meId={meId}
            seat={faces}
            sentences={sentences}
          />
        </div>
      </>
    ) : view === "scores" ? (
      <>
        <ViewHead
          label={t("winningScore")}
          entries={lead}
          crowned={leadCrowned}
          crown={crown}
          seat={faces}
          title={lead[0] ? scoreText(lead[0].result.total, words) : ""}
          accent={leadCrowned}
          line={(() => {
            const who = winnersLine(places, winners, meId, "present", together, words);
            return margin ? t("byMargin", { line: who, score: scoreText(margin, words) }) : who;
          })()}
        />
        <div className="min-h-0 flex-1">
          <ScoresPanel
            places={places}
            winners={winners}
            meId={meId}
            scored={scored}
            together={together}
            seat={faces}
            crown={crown}
            renderDetail={renderDetail}
          />
        </div>
      </>
    ) : null;
  const paged = views.length > 1;
  const open = view === "result";
  // The buttons straddle the card's foot (half of their 3.5rem row hangs under it): the card keeps that half free under itself (`mb-7`) so that the card and its buttons, together, stand in the middle of the screen
  return (
    <animated.section
      aria-label={t("resultAlt")}
      {...sectionMotion(motion)}
      className={cn(
        "pointer-events-auto relative brand-type mb-7 flex max-h-[calc(100%-1.75rem)] w-full max-w-md flex-col rounded-[2rem] border shadow-[0_10px_30px_rgb(0_0_0/35%)]",
        sharing && "mb-0 max-h-full short:max-w-2xl",
        className,
      )}
      style={
        {
          ...gameOverStyle(theme),
          // A light edge, a touch of white over the card's own colour, never the theme's bright line
          borderColor: "rgb(255 255 255 / 0.1)",
          "--go-surface": theme.surface,
        } as CSSProperties
      }
    >
      {(table || pattern) && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          {/* The background of the card is a picture of the table itself, seen from above: its motif, its fabric and its light */}
          {table ? (
            <div
              className={cn("absolute inset-0 bg-cover bg-top", TABLE_FADE)}
              style={{ backgroundImage: `url(${table})` }}
            />
          ) : (
            <div
              className="absolute inset-0 bg-[length:128px_128px] opacity-[0.12]"
              style={{ backgroundImage: `url(${pattern})` }}
            />
          )}
        </div>
      )}

      {!sharing && <SharePicture src={shareImage} onShare={onShare} />}
      {onClose && (
        <button
          type="button"
          aria-label={t("closeResult")}
          title={t("close")}
          onClick={onClose}
          className={cn(
            ICON_BUTTON,
            "absolute top-4 right-4 z-10 size-9 rounded-full bg-black/35 text-white hover:bg-black/50",
          )}
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={2}
            className="size-4"
          />
        </button>
      )}

      {sharing && (
        <animated.div
          initial={{ opacity: 0, y: travel(motion, 6) }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: fade(motion, 0.2), ease: EASE_STANDARD }}
          className="relative flex min-h-0 flex-1 flex-col p-4"
        >
          {sharing}
        </animated.div>
      )}

      <div className={cn("relative flex min-h-0 flex-1 flex-col gap-5 px-6 pt-5 pb-16 short:gap-2 short:px-4 short:pt-3 short:pb-10", sharing && "hidden")}>
        {game && (
          <p className="ph-mask shrink-0 self-center rounded-full bg-black/35 px-3 py-1 text-xs leading-none font-semibold text-white short:hidden">
            {game}
          </p>
        )}

        {/* The pages of the card: the result, then the scores and the history, each with its own head. The result gives the card its height and stays in place, unseen, while another page fills its room and scrolls inside it, so that the card never changes size */}
        <div
          className={cn(
            "relative -mt-2.5 flex min-h-0 flex-1 flex-col",
            paged && "min-h-[19rem] short:min-h-[11rem]",
          )}
        >
          <animated.div
            {...(paged && open
              ? {
                  role: "tabpanel",
                  id: panelId(base),
                  "aria-labelledby": tabId(base, "result"),
                }
              : {})}
            aria-hidden={open ? undefined : true}
            inert={!open}
            initial={false}
            animate={{ opacity: open ? 1 : 0, y: open ? 0 : travel(motion, 6) }}
            transition={{ duration: fade(motion, 0.2), ease: EASE_STANDARD }}
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-5 short:gap-2",
              !open && "invisible",
            )}
          >
            <header className={cn("flex shrink-0 flex-col items-center gap-2.5 text-center short:gap-1.5", !result && "flex-1 justify-center pt-2")}>
              {head && (
                <Champion
                  place={head}
                  crowned={crowned}
                  meId={meId}
                  seat={faces}
                  crown={crown}
                  pointsOf={pointsOf}
                  own={!!myPlace}
                  alone={!result}
                />
              )}
              <h2
                className={cn("mt-1 font-display text-4xl leading-none font-strong tracking-(--tracking-display) text-balance short:mt-0 short:text-2xl", !result && "text-6xl")}
                style={won ? ACCENT : undefined}
              >
                {summary.title}
              </h2>
              {sub && (
                <p className={cn("ph-mask -mt-1 text-base leading-snug text-balance opacity-75 short:text-sm", !result && "mt-0 text-xl font-semibold")}>
                  {sub}
                </p>
              )}
            </header>
            {result && (
              <div ref={placesList} className={cn("relative flex min-h-16 flex-1 flex-col overflow-y-auto [scrollbar-width:none]", SCROLL_EDGES)}>
                {result}
              </div>
            )}
            <Rewards rank={rank} emblem={emblem} motion={motion} />
          </animated.div>
          {other && (
            <ViewPanel
              base={base}
              view={view}
              motion={motion}
              className="absolute inset-0 gap-4"
            >
              {other}
            </ViewPanel>
          )}
        </div>

        {paged && (
          <ViewDots
            views={views}
            value={view}
            onChange={setChosen}
            base={base}
            labels={{
              result: t("viewResult"),
              scores: t("viewScores"),
              history: t("history"),
            }}
            motion={motion}
            className="-mt-2"
          />
        )}

        {(signInHref || line) && (
          <div className="flex shrink-0 flex-col gap-3">
            {signInHref && <SignInInvite href={signInHref} />}
            {line && (
              <p
                role="status"
                className="ph-mask text-center text-sm opacity-70"
              >
                {line}
              </p>
            )}
          </div>
        )}
      </div>

      {/* The foot: on the edge of the card, half on it and half off. Rematch is the quiet button; Continue is the round main one with the arrow */}
      <div className={cn("absolute inset-x-0 bottom-0 z-10 flex translate-y-1/2 items-center justify-center gap-3 px-6", sharing && "hidden")}>
        <PrimaryButton
          onClick={onRematch}
          busy={voting}
          waiting={rematch.mine}
          disabled={!onRematch || !rematch.enough}
          className={cn(
            BUTTON,
            // The button wraps its content in a span, whose line would set the trimmed word on the font's baseline, not in the middle: a flex span has no line
            "h-14 w-auto min-w-56 justify-center rounded-full [&>span]:flex border-2 border-current/30 bg-[var(--go-surface)] px-8 text-lg text-inherit shadow-[0_6px_18px_rgb(0_0_0/35%)] hover:bg-[color-mix(in_oklab,var(--go-surface),currentColor_10%)] disabled:bg-[var(--go-surface)]",
          )}
        >
          <span className="inline-flex items-center justify-center gap-2">
            <HugeiconsIcon
              icon={rematch.mine ? Tick02Icon : RepeatIcon}
              strokeWidth={2}
              className="size-5"
            />
            {/* Trimmed to its capitals, so that the word sits in the middle of the button whatever the metrics of the game's font */}
            <span className="[text-box:trim-both_cap_alphabetic]">{t("rematch")}</span>
            {asked && (
              <span className="tabular-nums opacity-60 [text-box:trim-both_cap_alphabetic]">
                {rematch.agreed.length}/{here}
              </span>
            )}
          </span>
        </PrimaryButton>
        <PrimaryButton
          onClick={onContinue}
          disabled={!onContinue}
          className={cn(
            ROUND,
            "size-14 max-w-none p-0 shadow-[0_6px_18px_rgb(0_0_0/35%)] hover:scale-100",
          )}
        >
          <span
            aria-label={t("continue")}
            title={t("continue")}
            className="grid place-items-center"
          >
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              strokeWidth={2.4}
              className="size-8"
            />
          </span>
        </PrimaryButton>
      </div>
    </animated.section>
  );
}

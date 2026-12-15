"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@pbgo/ui/utils";
import type { LogLine } from "../../lib/game-types";
import {
  enqueue,
  freshMoments,
  INFO_MOMENT,
  splitPlayer,
  type InfoMoment,
  type Waiting,
} from "../../lib/info-moment";
import { isMissing } from "../../lib/missing";
import { fade, travel, type Motion } from "../../lib/motion-preference";
import { useOptionalBinding } from "../../lib/binding-context";
import { gameOverTheme, type GameOverTheme } from "../../lib/ui-theme";
import { useMotion } from "../../lib/use-motion";
import { useGame } from "./context";
import { PlayerAvatar } from "./player-seat";
import { PlayerName } from "./ticker";

export type { InfoMoment };

/** What a moment is about, at the right of its sentence: a card's picture, a colour, or a figure */
function Subject({ moment }: { moment: InfoMoment }) {
  if (moment.picture)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a card of the game's Sanity project, already sized by its CDN
      <img
        src={moment.picture}
        alt=""
        aria-hidden
        className="h-14 w-auto shrink-0 rounded-[0.3rem] object-contain short:h-10"
      />
    );
  if (moment.swatch)
    return (
      <span
        aria-hidden
        className="size-8 shrink-0 rounded-full ring-2 ring-white/70 short:size-6"
        style={{ background: moment.swatch }}
      />
    );
  if (moment.figure !== undefined && moment.figure !== null)
    return (
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-current/15 font-display text-xl leading-none font-semibold tabular-nums short:size-7 short:text-base"
      >
        {moment.figure}
      </span>
    );
  return null;
}

/** The sentence, the name of who did it (`name`, in their colour) where `{player}` stands */
function Sentence({ moment, name }: { moment: InfoMoment; name?: ReactNode }) {
  const { before, after, named } = splitPlayer(moment.text);
  return (
    <span className="min-w-0 text-balance">
      {before}
      {named && name}
      {after}
    </span>
  );
}

/**
 * One moment, drawn: a small card in the game's own surface, ink and corners (its `UI_THEME.gameOver`), with a light white edge, the picture of who did it, the sentence and what it is about. Pure: no queue and no clock, so that the docs draw the same thing.
 */
export function InfoMomentView({
  moment,
  avatar,
  name,
  theme,
  motion: mode,
  className,
}: {
  moment: InfoMoment;
  /** The picture of who did it, and their name: `PlayerAvatar` and `PlayerName` in a game */
  avatar?: ReactNode;
  name?: ReactNode;
  theme: GameOverTheme;
  motion: Motion;
  className?: string;
}) {
  const [x1, y1, x2, y2] = INFO_MOMENT.curve;
  const ease = [x1, y1, x2, y2] as [number, number, number, number];
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: travel(mode, INFO_MOMENT.rise),
        scale: mode === "reduced" ? 1 : INFO_MOMENT.scale,
      }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: fade(mode, INFO_MOMENT.enter), ease },
      }}
      exit={{
        opacity: 0,
        y: -travel(mode, INFO_MOMENT.rise / 2),
        transition: { duration: fade(mode, INFO_MOMENT.leave), ease },
      }}
      className={cn(
        "flex max-w-[min(32rem,calc(100vw-2rem))] items-center gap-3 border px-4 py-3 font-sans text-base leading-snug font-medium shadow-[0_10px_30px_rgb(0_0_0/35%)] short:gap-2 short:px-3 short:py-2 short:text-sm",
        className,
      )}
      style={
        {
          background: theme.surface,
          color: theme.ink,
          borderRadius: theme.radius,
          borderColor: "rgb(255 255 255 / 0.1)",
        } as CSSProperties
      }
    >
      {avatar}
      <Sentence moment={moment} name={name} />
      <Subject moment={moment} />
    </motion.div>
  );
}

/**
 * The moments of information of a board (`lib/info-moment.ts`): what another player did to the viewer, said on the viewer's screen alone, one at a time, each for `INFO_MOMENT.hold`. The board gives its log and `momentOf`, the moment of an event for this
 * viewer (null for most): the lines that come after the board opened are read as they come, a table opened or reloaded says nothing. A moment whose sentence Sanity does not have yet is not shown (no `[missing]` marker on a player's screen).
 *
 * `held`: the start screen is up, nothing is read yet. `paused`: something else holds the middle of the screen (a drawn announcement): the moment waits, and one that waits longer than `INFO_MOMENT.stale` is dropped.
 *
 * ```tsx
 * const moments = useInfoMoments({ log, held, paused: !!current, momentOf: (event) => event.kind === "play" && event.target === meId && event.by !== meId ? { by: event.by, text: words.momentPlay } : null })
 * …
 * <GameHud …>{announcement}{moments}</GameHud>
 * ```
 */
export function useInfoMoments<E>({
  log,
  held = false,
  paused = false,
  momentOf,
}: {
  log: readonly LogLine<E>[];
  held?: boolean;
  paused?: boolean;
  momentOf: (event: E, line: LogLine<E>) => Omit<InfoMoment, "key"> | null;
}) {
  const mode = useMotion();
  const { game } = useGame();
  const UI_THEME = useOptionalBinding()?.UI_THEME;
  const theme = useMemo(
    () => gameOverTheme(UI_THEME?.gameOver),
    [UI_THEME?.gameOver],
  );
  const [queue, setQueue] = useState<Waiting[]>([]);
  const seen = useRef<number | null>(null);
  const latest = useRef(momentOf);
  useEffect(() => {
    latest.current = momentOf;
  });

  useEffect(() => {
    const top = log.at(-1)?.v ?? 0;
    const before = seen.current;
    // the first reading is the history (a late join, a reload), and so is all that comes behind the start screen
    seen.current = top;
    if (held) return;
    const fresh = freshMoments(log, before, (event, line) => {
      const moment = latest.current(event, line);
      return moment &&
        !isMissing(moment.text) &&
        (!moment.by || moment.by !== game.meId)
        ? moment
        : null;
    });
    if (fresh.length) setQueue((q) => enqueue(q, fresh, performance.now()));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it reads what came since the last time: on a new log and when the start screen goes
  }, [log, held]);

  const current = paused ? null : (queue[0]?.moment ?? null);
  const done = useCallback(
    (key: string) =>
      setQueue((q) => (q[0]?.moment.key === key ? q.slice(1) : q)),
    [],
  );
  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(
      () => done(current.key),
      (fade(mode, INFO_MOMENT.enter) + INFO_MOMENT.hold) * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [current, done, mode]);

  // read out once, for a visitor who does not see the screen
  const spoken = current ? splitPlayer(current.text) : null;
  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4"
        style={{
          top: `${INFO_MOMENT.top * 100}%`,
          transform: "translateY(-50%)",
        }}
      >
        <AnimatePresence mode="wait">
          {current && (
            <InfoMomentView
              key={current.key}
              moment={current}
              avatar={
                current.by ? (
                  <PlayerAvatar playerId={current.by} size="md" />
                ) : undefined
              }
              name={current.by ? <PlayerName id={current.by} /> : undefined}
              theme={theme}
              motion={mode}
              className="ph-mask"
            />
          )}
        </AnimatePresence>
      </div>
      <div role="status" aria-live="polite" className="ph-mask sr-only">
        {spoken && current && (
          <>
            {spoken.before}
            {spoken.named && current.by && <PlayerName id={current.by} />}
            {spoken.after}
          </>
        )}
      </div>
    </>
  );
}

"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@pbgo/ui/utils";
import type { LogLine } from "../../lib/game-types";
import {
  enqueue,
  freshMoments,
  INFO_MOMENT,
  placeTop,
  splitPlayer,
  type InfoMoment,
  type Waiting,
} from "../../lib/info-moment";
import { isMissing } from "../../lib/missing";
import { UPLOADED_TITLE_FONT } from "../../lib/settings";
import { fade, travel, type Motion } from "../../lib/motion-preference";
import { useMotion } from "../../lib/use-motion";
import { useGame } from "./context";
import { PlayerAvatar } from "./player-seat";
import { NoticeShade } from "./notice-shade";
import { PlayerName } from "./ticker";

export type { InfoMoment };

/** The font of a figure: the display font the game uploaded to its Sanity project, the one its table writes its values in (`useLettering` of the table), else the display font of the screen */
const FIGURE_FONT = `"${UPLOADED_TITLE_FONT}", var(--font-display)`;

/** What a moment is about, at the right of its sentence: how many ("×4", in the platform's plain font), then a card's picture, a mark of the game in its colour, or a figure in the game's display font */
function Subject({ moment }: { moment: InfoMoment }) {
  const { picture, mark, figure, count } = moment;
  const hasFigure = figure !== undefined && figure !== null;
  if (!picture && !mark && !hasFigure) return null;
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-2">
      {count !== undefined && count !== null && (
        <span className="font-sans font-semibold tabular-nums">
          ×{count}
        </span>
      )}
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- a card of the game's Sanity project, already sized by its CDN
        <img
          src={picture}
          alt=""
          className="h-14 w-auto rounded-[0.25rem] object-contain short:h-11"
        />
      ) : mark ? (
        <MarkOf mark={mark} />
      ) : (
        <span
          className="text-3xl leading-none font-bold tabular-nums short:text-2xl"
          style={{ fontFamily: FIGURE_FONT }}
        >
          {figure}
        </span>
      )}
    </span>
  );
}

/** A mark of the game in a colour: its pictogram, whose shape is filled with the colour, or a round swatch of the colour while the game has no pictogram */
function MarkOf({ mark }: { mark: NonNullable<InfoMoment["mark"]> }) {
  const color = mark.color ?? "currentColor";
  if (!mark.src)
    return (
      <span
        className="size-6 rounded-full short:size-5"
        style={{ background: color }}
      />
    );
  const shape = `url("${mark.src}") center / contain no-repeat`;
  return (
    <span
      className="size-8 short:size-7"
      style={{ background: color, mask: shape, WebkitMask: shape }}
    />
  );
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
 * One moment, drawn: one line laid straight on the table, with no card or pill behind it (the owner's call, 2026-12-16), in the game's display font and ink with the halo of the text of the table (`table-ink`), on the shade of the announcements (`NoticeShade`, drawn by who shows it: the owner, 2026-12-23; the camera keeps the band of the notices clear of the cards, `NOTICE_ROOM`). It is small, a line and not a title, and what it is about is barely taller than the line: the picture of who did it, the sentence and what
 * it is about. Pure: no queue and no clock, so that the docs draw the same thing.
 */
export function InfoMomentView({
  moment,
  avatar,
  name,
  motion: mode,
  className,
}: {
  moment: InfoMoment;
  /** The picture of who did it, and their name: `PlayerAvatar` and `PlayerName` in a game */
  avatar?: ReactNode;
  name?: ReactNode;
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
        "relative isolate flex max-w-[min(40rem,calc(100vw-2rem))] items-center gap-3 font-display text-lg leading-tight font-semibold text-foreground table-ink short:gap-2 short:text-base",
        className,
      )}
    >
      {avatar}
      <Sentence moment={moment} name={name} />
      <Subject moment={moment} />
    </motion.div>
  );
}

/** Whether the lines that come after version `seen` say something to the viewer of the board that is drawn: null while no board is. The made-up table reads it to find a move to show (`SandboxClient`) */
export const momentProbe: { says: ((log: readonly LogLine[], seen: number) => boolean) | null } = { says: null };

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
  const [queue, setQueue] = useState<Waiting[]>([]);
  const seen = useRef<number | null>(null);
  const latest = useRef(momentOf);
  useEffect(() => {
    latest.current = momentOf;
  });
  // what this board would show of a log: a sentence that is published, of what somebody else did
  const read = useRef((lines: readonly LogLine<E>[], since: number | null, meId: string | null) =>
    freshMoments(lines, since, (event, line) => {
      const moment = latest.current(event, line);
      return moment && !isMissing(moment.text) && (!moment.by || moment.by !== meId) ? moment : null;
    }),
  );
  useEffect(() => {
    const says = (lines: readonly LogLine[], since: number) =>
      read.current(lines as readonly LogLine<E>[], since, game.meId).length > 0;
    momentProbe.says = says;
    return () => {
      if (momentProbe.says === says) momentProbe.says = null;
    };
  }, [game.meId]);

  useEffect(() => {
    const top = log.at(-1)?.v ?? 0;
    const before = seen.current;
    // the first reading is the history (a late join, a reload), and so is all that comes behind the start screen
    seen.current = top;
    if (held) return;
    const fresh = read.current(log, before, game.meId);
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
      <NoticeShade
        // a board that draws a picture of its own under the line (a share of the height) darkens the table itself
        show={!!current && typeof current.place !== "number"}
        middle={current?.place === "middle" ? INFO_MOMENT.middle : undefined}
      />
      <div
        className="pointer-events-none absolute right-(--rail,0px) left-(--rail-mirror,0px) z-20 flex justify-center px-4"
        style={{
          top: `${placeTop(current?.place) * 100}%`,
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

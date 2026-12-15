import type { LogLine } from "./game-types";

/**
 * The moments of information of a game: what another player did to the viewer, which the table shows but does not say (a Guard that asks the viewer for a King, an Assassin that takes a card of the viewer's domain, a clue that points at the viewer's
 * cards). They are no transition: one short card, on the viewer's screen alone, in the middle of its width and in the upper part of its height, above the cards the screen shows the viewer alone, over the table and never over the whole screen: who did it, one fixed sentence of the game's words, and what
 * it is about when the table no longer shows it (a card that left, a colour). The owner's rules (2026-12-14): never full screen, no instruction, one short fixed sentence, never one picked from several.
 */
export type InfoMoment = {
  /** Stable across renders and devices for one moment: the version of the log line and its place in it */
  key: string;
  /** The player who did it: their picture heads the card, and `{player}` in `text` is their name, in their colour */
  by: string | null;
  /** One fixed sentence of the game's words, in the visitor's language: `{player}` is replaced by the name of `by` */
  text: string;
  /** What it is about, when the table no longer shows it: the picture of a card (its URL), drawn small at the right */
  picture?: string | null;
  /** What it is about when it is a colour (a Hanabi clue of a colour): a round swatch at the right, in that CSS colour */
  swatch?: string | null;
  /** What it is about when it is a figure (a Hanabi clue of a value): a round token at the right, with that figure */
  figure?: string | number | null;
};

/**
 * The timings and the place of a moment, the same for every game: Supple, the motion language of the kit (`docs/engine/02-components/36-motion.md`): it rises a little into place on the kit's travel curve, stays to be read, and leaves fading upward.
 * `top` is the middle of the card, as a share of the screen's height from its top: above the middle, where the screen's own reveals (a card shown to the viewer alone) sit, and under the banner of the turn.
 */
export const INFO_MOMENT = {
  /** How long it stays once in, in seconds */
  hold: 2.6,
  /** In and out, in seconds */
  enter: 0.42,
  leave: 0.32,
  /** How far it rises into place and on leaving (px) */
  rise: 14,
  /** How small it starts */
  scale: 0.96,
  /** Its middle, a share of the screen's height from the top: above the cards a screen shows the viewer alone (`screenMiddleLayout`, from 26 % down), so that it heads them */
  top: 0.18,
  /** The kit's travel curve (`CURVES.travel` of `@pbgo/table`) */
  curve: [0.32, 0.72, 0, 1] as const,
  /** The most that wait their turn: an older one goes first, a moment waiting longer than `stale` seconds is no longer news and is dropped */
  queue: 3,
  stale: 6,
} as const;

/**
 * The moments of the lines that came since the board last read the log (`seen`, the greatest version it read): the first reading (`seen` null) is the history of a game joined late or reloaded, and says nothing. `momentOf` is the game's: the moment of an
 * event for this viewer, or null (most events are none).
 */
export function freshMoments<E>(
  lines: readonly LogLine<E>[],
  seen: number | null,
  momentOf: (event: E, line: LogLine<E>) => Omit<InfoMoment, "key"> | null,
): InfoMoment[] {
  if (seen === null) return [];
  return lines.flatMap((line, i) => {
    if (line.v <= seen) return [];
    const moment = momentOf(line.event, line);
    return moment ? [{ ...moment, key: `${line.v}-${i}` }] : [];
  });
}

/** A moment waiting its turn, with when it came (ms, the page's clock) */
export type Waiting = { moment: InfoMoment; at: number };

/** The queue once `incoming` joins it at `now`: what is stale goes, a key already there is not added twice, and only the `INFO_MOMENT.queue` newest stay */
export function enqueue(
  queue: readonly Waiting[],
  incoming: readonly InfoMoment[],
  now: number,
): Waiting[] {
  const keys = new Set(queue.map((w) => w.moment.key));
  const joined = [
    ...queue.filter((w) => now - w.at <= INFO_MOMENT.stale * 1000),
    ...incoming
      .filter((m) => !keys.has(m.key))
      .map((moment) => ({ moment, at: now })),
  ];
  return joined.slice(-INFO_MOMENT.queue);
}

/** The sentence cut around `{player}`: what comes before the name, and after it (a sentence without the placeholder is all `before`) */
export function splitPlayer(text: string): {
  before: string;
  after: string;
  named: boolean;
} {
  const at = text.indexOf("{player}");
  if (at < 0) return { before: text, after: "", named: false };
  return {
    before: text.slice(0, at),
    after: text.slice(at + "{player}".length),
    named: true,
  };
}

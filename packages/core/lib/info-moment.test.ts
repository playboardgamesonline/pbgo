import { describe, expect, it } from "vitest";
import {
  enqueue,
  freshMoments,
  INFO_MOMENT,
  placeTop,
  splitPlayer,
  type InfoMoment,
} from "./info-moment";

type E = { kind: string; by?: string; target?: string };
const lines = [
  { v: 3, event: { kind: "play", by: "ana", target: "me" } },
  { v: 4, event: { kind: "draw", by: "me" } },
  { v: 5, event: { kind: "play", by: "bob", target: "me" } },
];
const momentOf = (e: E) =>
  e.kind === "play" && e.target === "me" && e.by !== "me"
    ? { by: e.by!, text: "{player} plays on you" }
    : null;

describe("freshMoments", () => {
  it("says nothing on the first reading: the history of a table joined late or reloaded", () => {
    expect(freshMoments(lines, null, momentOf)).toEqual([]);
  });
  it("gives the moments of the lines after the last version read, keyed by version and place", () => {
    expect(freshMoments(lines, 3, momentOf)).toEqual([
      { by: "bob", text: "{player} plays on you", key: "5-2" },
    ]);
    expect(freshMoments(lines, 2, momentOf).map((m) => m.by)).toEqual([
      "ana",
      "bob",
    ]);
    expect(freshMoments(lines, 5, momentOf)).toEqual([]);
  });
});

const m = (key: string): InfoMoment => ({ key, by: null, text: key });

describe("enqueue", () => {
  it("adds in order and never twice the same key", () => {
    const q = enqueue([], [m("a"), m("b")], 0);
    expect(enqueue(q, [m("b"), m("c")], 10).map((w) => w.moment.key)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
  it("drops what waited longer than it is news", () => {
    const q = enqueue([], [m("a")], 0);
    expect(
      enqueue(q, [m("b")], INFO_MOMENT.stale * 1000 + 1).map(
        (w) => w.moment.key,
      ),
    ).toEqual(["b"]);
  });
  it("keeps only the newest few", () => {
    const q = enqueue([], ["a", "b", "c", "d", "e"].map(m), 0);
    expect(q.map((w) => w.moment.key)).toEqual(
      ["c", "d", "e"].slice(-INFO_MOMENT.queue),
    );
  });
});

describe("splitPlayer", () => {
  it("cuts the sentence around the name", () => {
    expect(splitPlayer("{player} te demande : Roi ?")).toEqual({
      before: "",
      after: " te demande : Roi ?",
      named: true,
    });
    expect(splitPlayer("Ta carte est assassinée")).toEqual({
      before: "Ta carte est assassinée",
      after: "",
      named: false,
    });
  });
});

describe("placeTop", () => {
  it("puts a moment under the top edge by default, in the middle when asked, and where a board says", () => {
    expect(placeTop(undefined)).toBe(INFO_MOMENT.top);
    expect(placeTop("top")).toBe(INFO_MOMENT.top);
    expect(placeTop("middle")).toBe(0.5);
    expect(placeTop(0.38)).toBe(0.38);
    expect(placeTop(2)).toBe(1);
  });
});

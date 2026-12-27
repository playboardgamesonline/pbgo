/**
 * Whether a paused game can go on, by how many of its players are back at the table. `all`: everybody is there. `most`: somebody is missing and more than half are there, who may go on without waiting (the absent player is then played for by a
 * vote, as in any game). `waiting`: too few, so that nobody plays a game of two alone. Pure: the paused screen says it and the server decides by it.
 */
export type ResumeState = "all" | "most" | "waiting"

export function resumeState(seated: number, present: number): ResumeState {
  if (present <= 0) return "waiting"
  if (present >= seated) return "all"
  return present * 2 > seated ? "most" : "waiting"
}

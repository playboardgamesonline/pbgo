/** The six sets of the box in the order of the seats, each with a flower of its own, and the colour of the edge of its mat. Plain data: the board, the Studio's list and the seed read it. Append only, never rename */
export const SETS = [
  { key: "rose", title: "Rose", color: "#f26a21" },
  { key: "orchid", title: "Orchid", color: "#7f62b8" },
  { key: "torch-ginger", title: "Torch ginger", color: "#a75c33" },
  { key: "lotus", title: "Lotus", color: "#b51219" },
  { key: "plumeria", title: "Plumeria", color: "#2b9fbd" },
  { key: "thistle", title: "Thistle", color: "#55c272" },
] as const

export type SetKey = (typeof SETS)[number]["key"]
export const SET_KEYS: readonly SetKey[] = SETS.map(({ key }) => key)

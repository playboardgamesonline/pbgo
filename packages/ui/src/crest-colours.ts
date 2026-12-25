// The colours of the rank crests (`platform/rank-crests.tsx`), exactly the owner's file: for each tier the top and the foot of its fill (Legend's five stops from its top left to its foot), and the white and the grey of the light in the star that every crest has.
// The platform's stylesheet names them as tokens (`styles/platform.css`, which `crest-colours.test.ts` holds to these values) and the crests wear the tokens. A game's screen does not load that stylesheet, so where a crest is drawn there (the end of a game) these values are given to it as the
// style of its emblem: one picture of a rank on every screen.

export const CREST_COLOURS = {
  "--crest-apprentice-top": "#525252",
  "--crest-apprentice-bottom": "#292929",
  "--crest-bronze-top": "#d1a66e",
  "--crest-bronze-bottom": "#8c4500",
  "--crest-silver-top": "#dce5e8",
  "--crest-silver-bottom": "#8aa8b5",
  "--crest-gold-top": "#f7f4cf",
  "--crest-gold-bottom": "#f07e00",
  "--crest-platinum-top": "#5aeded",
  "--crest-platinum-bottom": "#109393",
  "--crest-diamond-top": "#c9dbff",
  "--crest-diamond-bottom": "#286efa",
  "--crest-master-top": "#ff99ff",
  "--crest-master-bottom": "#ff14ff",
  "--crest-grandmaster-top": "#aa80ff",
  "--crest-grandmaster-bottom": "#6214ff",
  "--crest-legend-1": "#fdce71",
  "--crest-legend-2": "#b1feb1",
  "--crest-legend-3": "#64e9f5",
  "--crest-legend-4": "#f0fef1",
  "--crest-legend-5": "#ee5c9d",
  "--crest-star-light": "#ffffff",
  "--crest-star-shade": "#e0e0e0",
} as const

export type CrestColour = keyof typeof CREST_COLOURS

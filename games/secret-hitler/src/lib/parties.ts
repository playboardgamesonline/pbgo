import type { Party, RoleKey } from "@secret-hitler/engine"

/**
 * The stand-in colours of the cards and the tracks while the game's Sanity project has no picture (`textures.ts` paints a stand-in that names the missing slot in them), taken by eye from the
 * photos of the table study (`table.md`: the Liberal board and tiles in blue, the Fascist in red-orange, the roles in grey, the ballots and backs on cream paper). They are no measured pixel of a
 * publisher's file, since the owner has not chosen the art yet: once it is in Sanity the pictures replace them and only the tracks' plates keep a colour.
 */
export const PARTY_COLORS: Record<Party, { plate: string; card: string; ink: string }> = {
  liberal: { plate: "#2f5f7a", card: "#5f9cc4", ink: "#0f2a3a" },
  fascist: { plate: "#7a2a1e", card: "#d9573a", ink: "#3a0f08" },
}

export const ROLE_COLORS: Record<RoleKey, string> = { liberal: "#9fc3dc", fascist: "#e39a86", hitler: "#c95a43" }

/** The paper of the ballots, the backs and the piles' cards */
export const PAPER = { cream: "#efe2c2", back: "#5a4636", ja: "#e8dcb8", nein: "#3b3029", ink: "#2b211a", inkLight: "#efe2c2" }

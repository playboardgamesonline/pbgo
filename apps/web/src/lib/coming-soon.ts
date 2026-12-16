/**
 * What the platform says where a list has nothing to show yet: the page of the tab, the section of the home and the home's search when it
 * looks through tables or tournaments. One place, so the three say the same. The tables open to everyone are listed once their hosts make them public (PLT-21); the tournaments are PLT-31, the release notes PLT-20. What's New is the changelog's (`/changelog`) once it has an entry, and this empty state is for a changelog with none. Pricing is not here any more: it shows its three plans (`lib/plans.ts`).
 */
export const COMING_SOON = {
  tables: {
    heading: "No table to join yet",
    description: "The tables that their hosts open to everyone are listed here while they wait for players. Open one from a game, make it public or share its link.",
  },
  tournaments: {
    heading: "No tournament yet",
    description: "Brackets between friends, and public ones, are on their way. The tournaments in progress will be listed here.",
  },
  whatsNew: {
    heading: "Nothing to read yet",
    description: "The new games and the notes of each release will be posted here.",
  },
} as const

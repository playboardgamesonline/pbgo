import { UserIcon } from "@sanity/icons/User"
import { defineField, defineType } from "sanity"
import { FACE_NUMBERS, TEAMS, titleOf } from "./constants"

// One document per role card: eight faces, five of the Sherlock team and three of the Moriarty team, one card each, so no quantity. A role card is told apart by its team and the number of its face, and has no name: the rulebook
// names none of the characters, and the team carries the translated name. Drop the face on the "Visual" field, or let the seed place the art files (docs/content-pipeline.md).
// The form follows the rules every game's cards follow (the skill `game-sanity-create`): no Effect or Rule field (what a team wants is the engine's, and the rules are the publisher's PDF), no description under a field, the
// identity first (the team, then the face) and the visual last.
export const roleCard = defineType({
  name: "roleCard",
  title: "Role card",
  type: "document",
  icon: UserIcon,
  fields: [
    defineField({ name: "team", title: "Team", type: "string", options: { list: TEAMS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({
      name: "face",
      title: "Face",
      type: "number",
      options: { list: FACE_NUMBERS.map((face) => ({ title: String(face), value: face })) },
      validation: (r) => r.required().integer().min(1).max(FACE_NUMBERS.length),
    }),
    defineField({ name: "image", title: "Visual", type: "image" }),
  ],
  // The Sherlock team first, as the rulebook lists the teams: its key sorts after the Moriarty team's
  orderings: [
    {
      name: "teamFace",
      title: "Team, then face",
      by: [
        { field: "team", direction: "desc" },
        { field: "face", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: { team: "team", face: "face", media: "image" },
    prepare: ({ team, face, media }) => ({ title: `${titleOf(TEAMS, team) ?? team ?? "?"} ${face ?? "?"}`, media }),
  },
})

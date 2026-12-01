import { UsersIcon } from "@sanity/icons/Users"
import { defineField, defineType } from "sanity"
import { FACES_PER_TEAM, TEAMS, titleOf } from "./constants"

// The two teams, the category of the role cards: a role card picks its team by key (a dropdown), never by reference, since a draft cannot be published before what it points at.
// The form follows the rules of every game's forms (the skill `game-sanity-create`): the English game key first, then the name, translated because a team is named by words that the players read. No description under a field.
export const team = defineType({
  name: "team",
  title: "Team",
  type: "document",
  icon: UsersIcon,
  fields: [
    defineField({ name: "key", title: "Game key", type: "string", options: { list: TEAMS, layout: "dropdown" }, validation: (r) => r.required() }),
    defineField({ name: "name", title: "Name", type: "localeString" }),
  ],
  preview: {
    select: { key: "key" },
    prepare: ({ key }) => {
      const cards = FACES_PER_TEAM[key as keyof typeof FACES_PER_TEAM]
      return { title: titleOf(TEAMS, key) ?? key, subtitle: cards ? `× ${cards} role cards` : undefined }
    },
  },
})

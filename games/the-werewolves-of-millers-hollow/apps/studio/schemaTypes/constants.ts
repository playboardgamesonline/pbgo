// Plain data, no Sanity import: read by the schema, by the seed (games/the-werewolves-of-millers-hollow/content) and by their tests.

/**
 * The characters, by the engine's keys (`ROLE_KEYS` of the engine, in its order): one document each in the Studio (`role`), whose picture is the face of every copy. Append only, never rename: the engine, the seed and the
 * board read these keys.
 */
export const ROLES: { title: string; value: string }[] = [
  { title: "Werewolf", value: "werewolf" },
  { title: "Simple Villager", value: "villager" },
  { title: "Seer", value: "seer" },
  { title: "Hunter", value: "hunter" },
  { title: "Witch", value: "witch" },
  { title: "Cupid", value: "cupid" },
  { title: "Little Girl", value: "littleGirl" },
  { title: "Thief", value: "thief" },
  { title: "Village Idiot", value: "villageIdiot" },
  { title: "Elder", value: "elder" },
  { title: "Scapegoat", value: "scapegoat" },
  { title: "Defender", value: "defender" },
  { title: "Piper", value: "piper" },
  { title: "Trusted Villager", value: "trustedVillager" },
  { title: "Sister", value: "sister" },
  { title: "Brother", value: "brother" },
  { title: "Angel", value: "angel" },
  { title: "Stuttering Judge", value: "judge" },
  { title: "Knight with the Rusty Sword", value: "knight" },
  { title: "Actor", value: "actor" },
  { title: "Devoted Servant", value: "servant" },
  { title: "Fox", value: "fox" },
  { title: "Bear Tamer", value: "bearTamer" },
  { title: "Prejudiced Manipulator", value: "manipulator" },
  { title: "Wild Child", value: "wildChild" },
  { title: "Wolf-Hound", value: "wolfHound" },
  { title: "White Werewolf", value: "whiteWerewolf" },
  { title: "Big Bad Wolf", value: "bigBadWolf" },
  { title: "Accursed Wolf-Father", value: "cursedWolfFather" },
  { title: "Pyromaniac", value: "pyromaniac" },
  { title: "Raven", value: "raven" },
]

/** The buildings of The Village, by the engine's keys (`BUILDINGS`, in its order): one document each (`building`). */
export const BUILDINGS: { title: string; value: string }[] = [
  { title: "Farm", value: "farm" },
  { title: "Church", value: "church" },
  { title: "Hovel", value: "hovel" },
  { title: "School", value: "school" },
  { title: "Barber's", value: "barber" },
  { title: "Tavern", value: "tavern" },
  { title: "Bailiff's", value: "bailiff" },
  { title: "Manor", value: "manor" },
]

export const titleOf = (choices: { title: string; value: string }[], value: unknown) => choices.find((choice) => choice.value === value)?.title

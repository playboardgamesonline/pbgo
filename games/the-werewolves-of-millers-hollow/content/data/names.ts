import type { SeedDoc } from "@pbgo/content-kit"
import { BUILDINGS, ROLES } from "../../apps/studio/schemaTypes/constants.ts"

/** A name with the languages that have a source: English and French, from the publisher's rulebooks of each box (base game, New Moon, Characters, The Village). Spanish and German stay empty: no source. */
type Said = { fr: string; en: string }

/** The characters' names. English: the rulebooks of the English editions; French: the French rulebooks (Le Corbeau, Le Juge bègue…). */
const ROLE_NAMES: Record<string, Said> = {
  werewolf: { en: "Werewolf", fr: "Loup-Garou" },
  villager: { en: "Simple Villager", fr: "Simple Villageois" },
  seer: { en: "Seer", fr: "Voyante" },
  hunter: { en: "Hunter", fr: "Chasseur" },
  witch: { en: "Witch", fr: "Sorcière" },
  cupid: { en: "Cupid", fr: "Cupidon" },
  littleGirl: { en: "Little Girl", fr: "Petite Fille" },
  thief: { en: "Thief", fr: "Voleur" },
  villageIdiot: { en: "Village Idiot", fr: "Idiot du village" },
  elder: { en: "Elder", fr: "Ancien" },
  scapegoat: { en: "Scapegoat", fr: "Bouc émissaire" },
  defender: { en: "Defender", fr: "Salvateur" },
  piper: { en: "Piper", fr: "Joueur de flûte" },
  trustedVillager: { en: "Villager-Villager", fr: "Villageois-Villageois" },
  sister: { en: "Two Sisters", fr: "Deux Sœurs" },
  brother: { en: "Three Brothers", fr: "Trois Frères" },
  angel: { en: "Angel", fr: "Ange" },
  judge: { en: "Stuttering Judge", fr: "Juge bègue" },
  knight: { en: "Knight with the Rusty Sword", fr: "Chevalier à l'épée rouillée" },
  actor: { en: "Actor", fr: "Comédien" },
  servant: { en: "Devoted Servant", fr: "Servante dévouée" },
  fox: { en: "Fox", fr: "Renard" },
  bearTamer: { en: "Bear Tamer", fr: "Montreur d'ours" },
  manipulator: { en: "Prejudiced Manipulator", fr: "Abominable sectaire" },
  wildChild: { en: "Wild Child", fr: "Enfant sauvage" },
  wolfHound: { en: "Wolf-Hound", fr: "Chien-loup" },
  whiteWerewolf: { en: "White Werewolf", fr: "Loup-Garou blanc" },
  bigBadWolf: { en: "Big Bad Wolf", fr: "Grand Méchant Loup" },
  cursedWolfFather: { en: "Accursed Wolf-Father", fr: "Infect Père des loups" },
  pyromaniac: { en: "Pyromaniac", fr: "Pyromane" },
  raven: { en: "Raven", fr: "Corbeau" },
}

/** The buildings' names, The Village (English and French rulebooks). */
const BUILDING_NAMES: Record<string, Said> = {
  farm: { en: "Farm", fr: "Ferme" },
  church: { en: "Church", fr: "Église" },
  hovel: { en: "Hovel", fr: "Masure" },
  school: { en: "School", fr: "École" },
  barber: { en: "Barber's", fr: "Barbier" },
  tavern: { en: "Tavern", fr: "Taverne" },
  bailiff: { en: "Bailiff's", fr: "Bailli" },
  manor: { en: "Manor", fr: "Manoir" },
}

/** A `localeString` with the languages that have a source: the content kit's builder refuses an empty language, and Spanish and German stay empty on purpose. */
const localeStringOf = ({ fr, en }: Said) => ({ _type: "localeString" as const, fr, en })

export const roleId = (key: string) => `role-${key}`
export const buildingId = (key: string) => `building-${key}`

/** One `role` document per character, named in English and French; the effect and the visual are filled in the Studio or by the art step. */
export const buildRoles = (): SeedDoc[] => ROLES.map(({ value }) => ({ _id: roleId(value), _type: "role", key: value, name: localeStringOf(ROLE_NAMES[value]!) }))

/** One `building` document per building. */
export const buildBuildings = (): SeedDoc[] => BUILDINGS.map(({ value }) => ({ _id: buildingId(value), _type: "building", key: value, name: localeStringOf(BUILDING_NAMES[value]!) }))

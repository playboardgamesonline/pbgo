import type { SchemaTypeDefinition } from "sanity"
import { announcement } from "./announcement"
import { article, newsContact, newsGames, newsMedia, newsText } from "./article"
import { category } from "./category"
import { changelogEntry } from "./changelogEntry"
import { creator } from "./creator"
import { expansion } from "./expansion"
import { galleryClip } from "./galleryClip"
import { gameHelper } from "./gameHelper"
import { gameMode } from "./gameMode"
import { game } from "./game"
import { gameCreator } from "./gameCreator"
import { publisher } from "./publisher"

/** The catalog (games, their expansions and what they point to), then the editorial documents. There is nothing for the shop yet. */
export const schemaTypes: SchemaTypeDefinition[] = [game, expansion, gameCreator, galleryClip, gameHelper, gameMode, creator, publisher, category, article, newsText, newsMedia, newsGames, newsContact, changelogEntry, announcement]

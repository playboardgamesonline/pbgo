# Trio · Play Board Games Online

Trio, served by `apps/web` at `/trio`. Not playable yet: without an engine (`GAME`), its home page says "coming soon" and its table pages answer 404. Listed nowhere until `live` is set in the registry. 3 to 6 players, Cocktail Games' 2023 edition. The rules spec is `docs/games/trio/rules.md`.

## Structure
- `package.json` — `@pbgo-game/trio`, the binding package that `@pbgo/games` loads on demand
  - `src/lib/site.ts` — `SLUG`, name, keywords, genres, author, contact (no tagline, no description: a game's texts live in Sanity only)
  - `src/index.ts` — the binding shared by the server and the client: site constants and the default look (logo, icon, share image and colors), replaced by what is set in `/gamemaster/trio`
  - `src/ui.tsx` — `Logo` · `src/runtime.tsx` — client runtime (styles, `BindingProvider`) · `src/server.ts` — server side (`SEO`) · `src/sanity/types.ts` — the types of the Studio's schema (`pnpm --filter trio-studio typegen`)
- `packages/engine` — `@trio/engine`, the engine to write (pure TypeScript, Vitest)
- `apps/studio` — `trio-studio`, Sanity Studio of the project `pwo03jld` (https://trio-online.sanity.studio), built with `createStudioConfig` of `@pbgo/studio-kit` (shared singletons `settings`, `interface`, `audio`, `texts`, no rules document). Its own document types (`card`, the `game` pictures in tabs) are in `schemaTypes/`, the list it shares with the seed (the twelve numbers, the three copies) in `schemaTypes/constants.ts`. The forms follow the rules of the skill `game-sanity-create` (`.claude/skills/`), kept for the whole Studio by `studio-forms.test.ts` (`pnpm --filter trio-studio test`)
- `content/` — the Sanity content as versioned code (the game's data and config) and the seed script, run by the shared `@pbgo/content-kit` (see Content); `vitest.config.ts` runs its tests and those of `src`

## Content (Sanity)
14 documents, written as drafts (GAM-130): the owner publishes them in the Studio.
- 12 `card` documents, `card-1` to `card-12`: one for each number, the three copies of a number sharing one face. The fields, in the order of the Studio form: the number (`number`, a dropdown of 1 to 12, which sorts the list), the copies (`quantity`: 3 for every number, a trio, so the 36 cards of the box) and last the visual (`image`). The number is the identity of a card, the same in Sanity, in the art and in the engine to come
- A card has no name (it is named by its number, so nothing is translated), no key, no Effect or Rule field and no field for its colour or for the numbers it is connected to: the face prints both, and what the connections do in the Spicy mode is the engine's. No category: each colour belongs to one number
- `game`, pictures only, in two tabs: Board (the optional mat: the box has none) and Card backs (the back the 36 cards share). `settings`: the catalog's description word for word in the four languages, the credits (a game by Kaya Miyano, the same in every language, as the three rulebooks name her) and the publisher, Cocktail Games with https://www.cocktailgames.com/ (the platform catalog's address: the rulebooks print none); the draft that `pnpm game-rules` made, with the English, French and German rulebooks, only got its gaps filled. No illustrator line (`settings` has no field for one; the rulebooks name Laura Michaud)
- Nothing in `texts` or `audio` yet: the words of the engine (the Simple and Spicy modes, what a player reveals), the words of the board and the victory phrase come with the engine, the board and go-live, each a later pass of `game-sanity-create`
- `pnpm --filter @pbgo-game/trio content:seed --dry-run` shows what would change, `--apply` writes the drafts. Nothing is published from code. The token is `SANITY_API_WRITE_TOKEN_TRIO`. `pnpm --filter @pbgo-game/trio test` and `typecheck` cover `content/` (no network, nothing written): `content/data/data.test.ts` holds the 12 numbers and their copies to the rows of the rules spec, the 36 cards dealt at three to six players and the owner's file names
- To do with the engine: a `content/parity/engine.test.ts` (dnup's is the model) that holds the numbers and the copies equal to the engine's catalogue, and the `typecheck` script of `package.json` gains `tsc --noEmit -p content/parity`

## Pictures
The owner's art is in `~/Companies/PBGO/_ASSETS/catalog/games/trio/` and goes in with the seed's 16 slots at the next step (`game-assets`; the slots and their file names are in `docs/content-pipeline.md`, "Trio slots"). The names of the owner's files fill their slots as they are: `cards/` (the twelve faces of the publisher's press kit, ` cartes_TOP_trio_1.png` to ` cartes_TOP_trio_34.png`, each name starting with a space, and the back `cartes_verso.png`) and `brand/` (`LOGO_TRIO_WHITE.png`, the shared `settings.logo`, and `FAVICON_TRIO.png`, the avocado, the shared `settings.favicon`).
- The press kit names the faces one number in three: the face of the number n is ` cartes_TOP_trio_<3n − 2>.png` (`_1` the 1, `_4` the 2, `_19` the 7, `_34` the 12), as each face shows. A face and the back are 378 by 591, the black border of the card included, and a face prints its number, its colour and the numbers it is connected to, so the board draws none of them
- The logo is the white one: the start screen of a table is black and shows the logo as it is (the box prints the white wordmark on black); the black `LOGO_TRIO.png` fills no slot. `FAVICON.png` is the favicon at 1024 px and fills the same slot as `FAVICON_TRIO.png`: one of the two goes in the art folder
- Not in this Studio: the box, the cover and the backgrounds (the catalog entry's pictures, and the decor of the screens, the shared Visual page), the square pictures of `ressources/…/Cartes PNG arrondies` (a card on a white square, for social networks), the age, players and time picto, the press visuals and the photos

## Making it playable
Follow `template/CLAUDE.md` ("Adapting to a new game"): write the engine, export it as `GAME` from `src/index.ts`, add the board (`Game` in `src/ui.tsx`, loaded lazily as in the template), then set `live` (and `indexable` once it is ready for search engines) in `packages/games/src/registry.ts`.

## Commits
Gitmoji format: `<emoji>(trio): <description>`

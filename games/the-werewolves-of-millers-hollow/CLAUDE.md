# The Werewolves of Miller's Hollow · Play Board Games Online

The Werewolves of Miller's Hollow (Loup-Garou), served by `apps/web` at `/the-werewolves-of-millers-hollow` (not live: playable outside production only). Created from `template/` by `pnpm new-game`. Asmodee's 2020 edition, with New Moon, Characters and The Village. The rules spec is `docs/games/the-werewolves-of-millers-hollow/rules.md`, the expansions' `expansions.md` beside it.

## Status
- Rules spec: **draft**, 15 open points marked "to validate" (the owner's gate). The engine codes the reading the spec proposes for each one
- Engine (`engine-rules`): **written** for the base game (2026-12-17) and the expansions (2026-12-25): every character of the base box and the Sheriff, New Moon's (Village Idiot, Elder, Scapegoat, Defender, Piper), Characters' but the Gypsy and the Town Crier (Trusted Villager, Two Sisters, Three Brothers, Angel, Stuttering Judge, Knight, Actor, Devoted Servant, Fox, Bear Tamer, Prejudiced Manipulator, Wild Child, Wolf-Hound, White Werewolf, Big Bad Wolf, Accursed Wolf-Father) and The Village's buildings, Farmers' Captain, Pyromaniac and Raven, each switchable by the host (`options.ts`), and three of New Moon's variants: "It surely isn't him!" (`chain`), the Writing on the Wall (`wall`) and Lycanthropic Trance (`trance`). 95 tests, among them whole games with random mixes (`expansions.fuzz.test.ts`, `variants.test.ts`); conformance passes. Not coded: New Moon's events (no card texts), the Gypsy, the Town Crier, the Baker, and the variants Double You, Harvest Festival and Black Plague
- Binding: `GAME` and `ERROR_CODES` are wired; conformance, takeover and error codes pass
- Board (`engine-board`): **a stand-in** on the kit: a ring of plates, one round card per player (painted faces in the brand's colours, the role's name), the Thief's two cards in the middle, the clock, and a panel of buttons for every choice (`ActionPanel`). Pressing a card chooses its player. It is enough to play a table; the real look waits for the art
- Sanity: **no project yet** (`pnpm go-live` waits for the owner's ok on the rules). The board's words are in `src/lib/words.ts`, in English, until the Studio exists; they move there at `game-sanity-create`, and that file goes
- Players: 8 to 12. The rulebook says 8 to 18, the platform's seat cap is 12 (`MAX_SEATS`); raise `MAX_PLAYERS` with it

## What is left
1. The owner validates the open points of the spec (or changes them: each is one place in `machine.ts` / `actions.ts`)
2. `game-new` the rest of the way: Sanity project, Studio (`pnpm go-live`, on the owner's ok)
3. `game-sanity-create` + `game-assets`: the 8 characters and the back. The art in `_ASSETS/catalog/games/the-werewolves-of-millers-hollow/` is the rulebook's, 225 px: good for a stand-in, too small for the table. Better files are the first ask
4. The real board: the cards at the art's size, the night (dimmed table, only the actors see their step), the deaths revealed one by one, the votes shown on the table
5. **Core work** this game needs and no other has had: the chat muted at night and for the dead (the view's `canSpeak` says when a player may speak; core's chat does not read it yet), and a private channel for the Werewolves (core's chat is one public broadcast). Until then the table speaks by voice, as the rulebook's online variant allows
6. Later slices: New Moon's variants Double You and Harvest Festival, 13 to 18 players with the seat cap (the private rooms of the chat and the marks of the expansions on the seats are done)

## Structure
- `src/` — `@pbgo-game/the-werewolves-of-millers-hollow`: `lib/site.ts` (`ERROR_CODES`: `MUST_TAKE_WEREWOLF`, `POTION_USED`, `PARTNER_VOTE`, `SAME_PROTECTION`, `POWER_USED`, `CANNOT_VOTE`, `NOT_ASKED`), `lib/words.ts` (the stand-in words), `components/game/game.tsx` (ticker, announcements, `ActionPanel`, history, end screen), `components/board/` (`scene.tsx`, `layout.ts`, `textures.ts`, `camera.ts`), the three tests
- `packages/engine` — `@the-werewolves-of-millers-hollow/engine`: `roles.ts` (the characters, the Werewolves per player count, the deck), `options.ts` (a switch per special, the Sheriff, the debate's length), `types.ts`, `machine.ts` (the steps of the night and the day, the deaths and what follows them: the Hunter, the lovers' grief, the Sheriff's successor, the winner), `actions.ts` (one function per action, `step`), `view.ts` (who knows which card: `knows`, `seesMiddle`), `autoplay.ts`, `results.ts`, `setup.ts`, `debug.ts`, `game.ts`, a test file per layer

## Rules as coded (the spec's open points, as proposed)
- Every step has a clock (`machine.ts`); the night's steps of a dead or absent character last a random 5 to 12 s, so that nobody learns who is gone
- The Werewolves: the step ends when they all point at one player; at the clock, the most pointed-at (a tie: nobody); if no Werewolf pointed, a random victim (the rule for absent Werewolves)
- The Little Girl spies: she sees the targets without who, the Werewolves see that someone spies, and she is caught one time in four
- The Witch may use both potions the same night and sees the victim only while she has the healing one
- The lynch: the Sheriff's vote counts twice, a tie kills nobody, nobody votes for themselves or their lover
- A mixed couple wins alone; nobody left alive: nobody wins (the table lost together)
- Expansions: the wolf characters take the places of simple Werewolves; when the mix holds more characters than seats, the base game's give their places first; the Werewolves know who the others are, not their cards; the Farmers' Captain's vote counts double; the Innkeeper may be bitten once the last one left; once only Werewolves live they win, a White Werewolf among them included but not a winner; the Manipulator's groups are the two halves of the table

## Glossary (rulebook → code)
Loup-Garou → `werewolf` · Simple Villageois → `villager` · Voyante → `seer` · Chasseur → `hunter` · Sorcière → `witch` · Cupidon → `cupid` · Petite Fille → `littleGirl` · Voleur → `thief` · Capitaine → `sheriff` · amoureux → `lovers` · victime → `victim` · vote du village → `vote` (`lynch` in the log) · élection → `election` · successeur → `successor`

## Code conventions
English everywhere in code; a game's texts live in its Sanity project only (the stand-in `words.ts` is the one exception, until the project exists). The rest is the template's: `template/CLAUDE.md`, `template/docs/GAME_GUIDE.md`.

## Commits
Gitmoji `<emoji>(the-werewolves-of-millers-hollow): <description>`.

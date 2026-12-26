---
name: game-table-study
description: "[GAME agent] Study how a game looks while it is played, before its forms, its art and its board are made: find photos and videos of real games, look at them, write down the zones of the table, every element with the piece of the kit that draws it, and the list of the picture files the board needs (slot, count, shape, pixels, source), in table.md next to the scout file. Checks it with pnpm check:table, then stops at a gate. Use after game-rules-spec, or when the owner runs /game-table-study <scout file>."
---

# Study the table of a game

The rules say what is in the box; this step says what the game looks like in play. It comes before the Studio's forms and the art, so that the slots and the files are those of the board that will be drawn, and not found out once the board is being built. The job ends when the owner validates the study at the gate. It reads and looks; it writes one file, `table.md`, next to the scout file and outside the repo, since it holds links to other people's photos.

The argument is the path of the game's scout file, or its slug (its file is `<assets>/<slug>/scout.json`: `<assets>` is `~/Companies/PBGO/assets` on the owner's Mac, `/mnt/project-files/pipeline-assets` in a cloud session, and the brief of `/add-game` gives the whole path). The page is in English; the reply at the gate is in the owner's language. Its shape is `packages/games/src/table-study.ts`.

## 1. Read before looking

The rules spec, `docs/games/<slug>/rules.md`: its components are the elements, by the same names. Then [Before the board](../../../docs/engine/04-build-a-game/04-before-the-board.md), which says what an element, a zone and the table are, and [Components](../../../docs/engine/02-components/index.md), which lists the pieces of the kit.

## 2. Look at real games

- Find **three views at least of the game being played**, from different tables: one of the whole table, one from above of the middle, one of a player's own area with a hand held. Reviews with photos and the publisher's page first, then BoardGameGeek's gallery and videos.
- **Open each picture and look at it.** A search result or an article's words is not a view. Copies to look at go in your temp folder and are deleted at the end: a photo is never an asset.
- Check that it is the edition of the scout file, without expansions; say which expansion is in the frame when there is one.
- A **digital version** (Board Game Arena, Tabletop Simulator, the publisher's app) is looked at when there is one: what it keeps in sight, what it folds away, how a move is made. Look at a public page or a table a person opened. **Nothing is taken from it**: no file, no sprite sheet, no capture used as art. Its files are licensed to that site by the publisher and its terms forbid copying them. When the owner asks for them, say so, and give the sources of section 5 instead.

## 3. Describe the table

- **The table in play**: what lies in the middle, what a player has in front of them, what they hold, what moves the most, what players look at the most. Say what comes from which photo.
- **Zones**: one row for each place where things lie: whose it is, what it holds, the most it ever holds (from the rules, not from the photo), and where it is. The most is what sizes the board.
- A **map** is described as data: its places with their kind and the roads between them, read from a photo from above, then checked with a count (places, roads, regions closed by roads: roads − places + 1 for a map in one piece with no crossing). A place or a road that is not plain on the photo is an open point.

## 4. The elements

One row for each component of the rules spec, by its name, and for what is not a component but lies on the table (a pile, a discard, a score). `Drawn with` names the piece of the kit; what no piece draws goes to "Gaps of the kit". A component that never reaches the screen has the zone `off the table`.

## 5. The assets

One row for each **slot**: a picture the board needs, named like a file (`card-fox-<key>` for a family), with how many files, their shape, the pixels they need and where they come from. Aim for the size of the largest view a player gets, twice over: a card read at 370 px wide needs 744 × 1039.

| Source | What it is |
| --- | --- |
| `owner` | a file the owner has: look in `~/Companies/PBGO/_ASSETS/catalog/games/<slug>` and `~/Companies/PBGO/assets/<slug>` before saying that one is missing (in a cloud session, through the link with their computer when there is one; when it cannot be reached, say that those folders were not looked at) |
| `publisher` | the publisher's press kit or page, or files it sent |
| `rulebook` | an image embedded in the rulebook (`pdfimages -list` says which, and their pixels) |
| `kit` | no file: a shape and a colour of the kit draw it. Prefer it for cubes, pawns, tokens, tracks and lines |
| `missing` | none of these has it: the owner is asked for it at the gate, by name |

**Every file that is not there is asked for.** `pnpm check:assets <folder>` compares the assets with the files of the game's folder and prints what is missing, name by name, with what it is for and the pixels it needs; it adds the three things every live game has and no component list names: the logo, the rulebook in English and the font of the box. A missing picture is never drawn, composed or replaced by a stand-in, whatever the board looks like without it. So write `For` in words the owner can look for ("the back of the event cards"), and one row for each picture that has a name of its own.

Read what the publisher says of the use of its art (its fan content or media policy), and write its address and what it says in the open points when it forbids or limits it: the owner decides before anything is uploaded.

## 6. The page

The title, then these sections in this order: `Looked at`, `The table in play`, `Zones`, `Elements`, `Assets`, `Gaps of the kit`, `Open points` ("None found." when there is none). An invented game:

```markdown table
# Orchard Run: table study

## Looked at

| Kind | Address | Shows |
| --- | --- | --- |
| photo | https://example.com/review/table.jpg | Four players, the whole table, late in the game |
| photo | https://example.com/review/middle.jpg | The two piles from above |
| video | https://example.com/watch/orchard | A basket being filled, a hand held |
| publisher | https://example.com/orchard-run | The box and the cards laid flat |

## The table in play

The two piles are alone in the middle. Each player has one row of cards in front of them, the only thing the others look at, and holds up to five cards.

## Zones

| Zone | Whose | Holds | Most | Place |
| --- | --- | --- | --- | --- |
| Piles | the table | The draw pile and the discard | 42 cards | The middle |
| Basket | each player | Fruit cards, face up | 12 cards | In front of the player |
| Hand | each player | Cards | 6 cards | The viewer's at the foot of the screen, backs for the others |

## Elements

| Element | Count | Zone | Drawn with | Seen by | Pressed |
| --- | --- | --- | --- | --- | --- |
| Fruit card | 36 | Piles, Basket, Hand | Card | Its holder, everybody once played | Plays it |
| Crow card | 6 | Piles, Hand | Card | Its holder, everybody once played | Plays it, then an opponent |
| First player token | 1 | off the table | The crown of the seat | Everybody | Nothing |
| Score pad | 1 | off the table | The score of the plate | Everybody | Nothing |

## Assets

| Slot | For | Files | Shape | Pixels | Source |
| --- | --- | --- | --- | --- | --- |
| `card-fruit-<key>` | Fruit card, one face for each fruit and value | 36 | Card, 63 × 88 mm | 744 × 1039 | publisher |
| `card-crow` | Crow card | 1 | Card, 63 × 88 mm | 744 × 1039 | missing |
| `card-back` | The back of every card | 1 | Card, 63 × 88 mm | 744 × 1039 | rulebook |
| `basket-line` | The line under a basket | 0 | Line | any | kit |

## Gaps of the kit

None found.

## Open points

- The crow's face is on no photo from the front: ask the owner for the file.
```

## 7. Check, report, gate

```bash
pnpm check:table <folder>/table.md --name "<name>" --rules docs/games/<slug>/rules.md
```

It must exit 0. Then `pnpm check:assets <folder>`, whose list is the last part of the report, whole: it exits 1 while files are missing, which does not stop this step. Print this and stop:

```
Sample Game (sample-game): table study
Looked at   3 photos, 1 video (addresses in the page)
Table       3 zones: Piles, Basket, Hand
Assets      38 files: 36 publisher, 1 rulebook, 1 missing
Gaps        none
To hand over  card-crow: the Crow card, 744 × 1039 · logo: … · font: … (every line of check:assets)
Open points The crow's face …
Validate, or tell me what to change: a zone, an element, an asset, its source. For each file to hand over: the file, "later" or "without".
```

The owner's ok validates the zones, the elements and the list of the files. The files they hand over, and the answers for the ones they do not, are the start of `game-assets`, which waits for all of them: asking now gives the owner the time to find them. It is no yes to a download or an upload: `game-assets` asks for those.

## Don'ts

- No file taken from a digital version of the game, from another site's page or from a photo of someone's table, and no picture made.
- Never describe a view that was not opened, and never fill a gap from memory: what no view shows is an open point.
- No write but `table.md`; no commit, no upload, no account made and no sign-in to look at a table.

## Hand over

`game-sanity-create` makes the slots from the assets, `game-assets` finds and cuts the files, `engine-rules` reads the maps, and `engine-board` starts from the zones and the elements instead of looking for photos again.

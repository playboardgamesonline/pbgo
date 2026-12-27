# Hearts: rules spec

## Edition and sources

- Edition: the traditional game, public domain; no publisher
- Rulebook: none printed with a box. The rules are the standard ones of the card-game references: John McLeod's pagat.com, "Hearts" (https://www.pagat.com/reverse/hearts.html), read on 2026-12-26, and the common rules of the Microsoft Hearts game that most players learned; every rule below is cited as (web)
- Type: base-game
- Covers: Hearts for 3 to 6 players with the standard 52-card deck, the pass of three cards, the queen of spades worth 13 and shooting the moon (an option); the variants (Omnibus Hearts and its jack of diamonds, Black Maria, partnerships, the spot hearts) are left out
- Status: draft
- FAQ: none (a traditional game)
- Errata: none

## At a glance

- Players: 3–6 (pagat; four is the classic game, web)
- Goal: have the fewest points when the game ends, by avoiding the tricks that hold hearts (1 point each) and the queen of spades (13 points).
- Shape: a game is a series of rounds; in each round every card is dealt, each player gives three cards to another, then as many tricks are played as cards in each hand; the points taken are added to each total, and the game ends after the round that takes a total to 100.

## Components

| Kind | Component | Count | Description | Page |
| --- | --- | --- | --- | --- |
| card | Clubs card | 13 | The clubs suit, 2 to 10, jack, queen, king and ace (high) | web |
| card | Diamonds card | 13 | The diamonds suit, 2 to ace; the 2 is taken out at 3, 5 and 6 players, the 3 too at 6 | web |
| card | Spades card | 13 | The spades suit, 2 to ace; the queen is worth 13 points; the 2 is taken out at 5 and 6 players, the 3 too at 6 | web |
| card | Hearts card | 13 | The hearts suit, 2 to ace; each heart is worth 1 point | web |
| sheet | Score sheet | 1 | Something to note each player's points round by round | web |

The deck is the standard 52-card deck, one back for all the cards. The board shows the faces of Byron Knoll's public-domain "Vector Playing Cards" and BdRGames' CC0 "Playing cards back side" (OpenGameArt) as the back.

## Setup

1. At 3, 5 or 6 players, take cards out so that the deck divides evenly: the 2 of diamonds at 3 (51 cards, 17 each), the 2 of diamonds and the 2 of spades at 5 (50 cards, 10 each), the 2 and 3 of diamonds and of spades at 6 (48 cards, 8 each). At 4 players, 13 each (web).
2. Shuffle and deal all the cards, one at a time, so that every player holds the same number (web).
3. Every later round is dealt the same way with the same cards (web).

## How a game goes

A round has three steps:

1. **The pass.** Every player chooses three cards of their hand and gives them, face down, to another player, all at the same time; a player looks at the cards they received only once they gave their own (web). At 4 players the cards go to the left in round 1, to the right in round 2, across in round 3, and nobody gives any in round 4, then again from left. At 3, 5 and 6 players: left, right, no pass, and again.
2. **The tricks.** The player who holds the 2 of clubs leads it to the first trick. Each player in turn, clockwise, plays one card face up and must follow the lead suit if they can; the highest card of the lead suit wins the trick, and its winner leads the next one. There are no trumps (web).
3. **Scoring.** When every card has been played, each player counts the points in the tricks they took: 1 for each heart and 13 for the queen of spades, 26 in all a round (web).

## Rules

### Following suit

A player who holds a card of the lead suit must play one. A player who holds none may play any card, but for the first-trick rule below (web).

### The first trick

No heart and no queen of spades may be played to the first trick, unless the player has nothing else: a player who cannot follow clubs and holds only hearts and the queen of spades plays one of them (web).

### Breaking hearts

Hearts may not be led until a heart has been played to a trick in the round ("broken"), unless the leader holds nothing but hearts (web).

### Shooting the moon

A player who takes all 13 hearts and the queen of spades in one round scores 0, and every other player scores 26 (web). It is an option of the table, on by default.

## End and scoring

### Scoring a round

Each player adds to their total the points in the tricks they took in the round: 1 for each heart, 13 for the queen of spades; shooting the moon changes that, above (web).

### End of the game

The game ends after the round in which a player's total reaches or passes 100 (an option of the table, 50 to 150); the player with the fewest points wins (web).

## Who sees what

- A player sees their own hand, and nobody else's; of the others they see how many cards they hold.
- While passing, a player sees which players have chosen their cards, never which cards; the three cards they chose themselves stay theirs to change until the last player has chosen.
- The cards of a trick are seen by all as they are played; the tricks taken are kept by their winner, and the points each player took in the round are public.

## Not in this spec

- The variants: the jack of diamonds of Omnibus Hearts (−10), Black Maria and its other penalty cards, partnerships, the queen of spades breaking hearts, "shooting the sun" (every trick).
- The passing direction chosen by the dealer, and the passes of more or fewer than three cards.

## Open points

### The cards taken out at 3, 5 and 6 players

**Question.** Which cards are taken out so that every player holds the same number?

**Reading.** At 3 the 2 of diamonds; at 5 the 2 of diamonds and the 2 of spades; at 6 the 2 and 3 of diamonds and of spades. The 2 of clubs is never taken out, so it always leads.

**Basis.** pagat lists these as the usual choices (web); other tables leave the extra card to the winner of the first trick, which needs a rule pagat gives as a variant only.

**Status.** to validate

### The passing directions at 3, 5 and 6 players

**Question.** Across has no meaning with an odd number of players: in what order do the passes go?

**Reading.** Left, right, no pass, repeated. At 4 players: left, right, across, no pass.

**Basis.** pagat (web); the across pass exists at 4 only, and 6 keeps the three-round cycle so that every number of players but four plays the same.

**Status.** to validate

### A tie at the end of the game

**Question.** Two players share the fewest points when the game ends: who wins?

**Reading.** They share the win.

**Basis.** pagat names no tie-break; the platform's other games share a win on a tie.

**Status.** to validate

### Shooting the moon when a total would end the game

**Question.** A player shoots the moon: may they choose to take 26 points off their own total instead, as some tables play?

**Reading.** No: the others get 26 each, always.

**Basis.** pagat gives the choice as a variant (web); one fixed rule keeps the game simple.

**Status.** to validate

## Glossary

| Term | Meaning |
| --- | --- |
| Breaking hearts | The first heart played in a round, after which hearts may be led (web) |
| Lead suit | The suit of the first card of a trick (web) |
| Pass | The three cards each player gives to another before the first trick (web) |
| Shooting the moon | Taking every heart and the queen of spades in one round (web) |
| Trick | One card played by each player in turn; the highest card of the lead suit wins it (web) |

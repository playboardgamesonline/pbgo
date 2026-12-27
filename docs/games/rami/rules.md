# Rami: rules spec

## Edition and sources

- Edition: the traditional French rummy known as Rami (or Rami 51), public domain in its rules; no publisher
- Rulebook: none printed with a box. The rules are the common ones of the game: John McLeod's pagat.com, "Rummy" and "Rami" (https://www.pagat.com/rummy/rummy.html), read on 2026-12-26, and the French rules of family play; every rule below is cited as (web)
- Type: base-game
- Covers: Rami for 2 to 6 players with 2 decks and 4 jokers, the opening at 51 points, laying off, taking back a joker, the penalties of the cards left in hand; the variants (rami sec, the pure run required to open, the obligation to use a card taken from the discard pile) are left out
- Status: draft
- FAQ: none (a traditional game)
- Errata: none

## At a glance

- Players: 2–6 (web)
- Goal: get rid of all one's cards first, round after round, and keep the lowest total of penalties.
- Shape: rounds; in each round the players take turns: draw a card, lay melds, discard. The round ends when a player has no card left.

## Components

| Kind | Component | Count | Description | Page |
| --- | --- | --- | --- | --- |
| card | Playing card | 104 | Two decks of 52 cards: 4 suits, 2 to 10, jack, queen, king, ace | web |
| card | Joker | 4 | Stands for any card in a meld | web |

The faces are the public-domain deck of Byron Knoll's Vector Playing Cards; the back is BdRGames' CC0 "Playing cards back side" (OpenGameArt).

## Setup

1. The 108 cards are shuffled; each player is dealt 13 cards (web).
2. The next card is turned up to start the discard pile; the rest is the stock, face down (web).
3. The player after the dealer plays first; the deal passes to the left each round (web).

## How a game goes

On their turn a player:

1. **Draws** the top card of the stock or the top card of the discard pile (web).
2. **May lay melds** from their hand: a set (3 or 4 cards of a rank, each suit once) or a run (3 cards or more of a suit in a row; the ace below the 2 or above the king, not both) (web).
3. **May lay off** cards of their hand on any meld of the table, once they opened (web).
4. **Discards** one card, which ends the turn (web).

## Rules

### The opening

A player's first melds of a round are laid in one go and must be worth 51 points or more together: a card is worth its number, a face 10, an ace 11 (1 below the 2), a joker the card it stands for (web).

### Jokers

A joker stands for any card in a meld; a meld holds 2 cards that are not jokers at least, and two jokers are never side by side in a run (web). A player who opened may take a joker of the table by putting in its place the card it stands for; the joker goes to their hand (web).

### The discard pile

A card taken from the discard pile cannot be discarded again the same turn (web). When the stock is empty, the discard pile but its top card is shuffled into a new stock (web).

### Going out

A player who has no card left, after a meld, a lay-off or the discard, ends the round (web).

## End and scoring

### End of a round

Each other player scores the cards left in their hand as penalties: numbers their value, faces 10, aces 11, jokers 20; a player who never opened scores 100 (web).

### End of the game

The game ends after the round that takes a player's total of penalties to the target (200 by default, an option from 100 to 500); the lowest total wins (web).

## Who sees what

- Each player sees their own hand; the others' hands are counted, not shown.
- The top card of the discard pile and every meld are public; the stock is hidden.
- A card drawn from the stock is secret; a card taken from the discard pile is seen by all.

## Not in this spec

- Rami sec (going out in one turn, doubling the penalties).
- The pure run (with no joker) required by some tables to open.
- The obligation to use at once a card taken from the discard pile.

## Open points

### A stock that runs out twice

**Question.** What happens when the stock runs out again after the discard pile was turned into a new stock?

**Reading.** The round ends with nobody out; every player scores the cards left in their hand (100 for one who never opened).

**Basis.** pagat lets tables either end the hand or turn the pile again (web); one turning a round keeps every round finite.

**Status.** to validate

### The value of a joker left in hand

**Question.** What does a joker left in hand cost at the end of a round?

**Reading.** 20 points.

**Basis.** French tables count it 20, 25 or 50 (web); 20 is the most common.

**Status.** to validate

### The target of the game

**Question.** When does the game end?

**Reading.** After the round that takes a total of penalties to 200 (an option from 100 to 500); the lowest total wins.

**Basis.** Tables play a set number of rounds or to a limit (web); a limit is the platform's way for every game with rounds.

**Status.** to validate

### Taking back a joker before opening

**Question.** May a player who has not opened take a joker of the table?

**Reading.** No: taking a joker back is laying a card on the table, which comes after the opening.

**Basis.** The common French rule (web).

**Status.** to validate

## Glossary

| Term | Meaning |
| --- | --- |
| Meld | A set or a run laid on the table (web) |
| Set | 3 or 4 cards of a rank, each suit once (web) |
| Run | 3 cards or more of a suit in a row (web) |
| Open | Lay one's first melds of the round, worth 51 points together (web) |
| Lay off | Add a card of one's hand to a meld of the table (web) |
| Go out | Have no card left, which ends the round (web) |

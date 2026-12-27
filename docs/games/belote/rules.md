# Belote: rules spec

## Edition and sources

- Edition: the traditional French game, public domain; no publisher
- Rulebook: none printed with a box. The rules are those of the Fédération Française de Belote as the card-game references give them: John McLeod's pagat.com, "Belote" (https://www.pagat.com/jass/belote.html), read on 2026-12-26; every rule below is cited as (web)
- Type: base-game
- Covers: classic Belote ("belote classique" or "belote à la retourne") for 4 players in 2 teams with the 32-card deck, the bidding on the card turned up, belote and rebelote, the last trick, the capot; the announcements (tierce, cinquante, cent, carrés), coinche and the "sans atout" and "tout atout" contracts are left out
- Status: draft
- FAQ: none (a traditional game)
- Errata: none

## At a glance

- Players: 4, in 2 teams of 2, partners sitting across (web)
- Goal: be the team with the higher total when the game ends, by winning the tricks that hold the strong cards of the trump and of the other suits.
- Shape: a game is a series of rounds; in each round 5 cards are dealt to each player and one is turned up, a player takes its suit (or another) as trump, the rest of the cards are dealt, then 8 tricks are played; each team adds its points to its total, and the game ends after the round that takes a total to 1000.

## Components

| Kind | Component | Count | Description | Page |
| --- | --- | --- | --- | --- |
| card | Clubs card | 8 | The clubs suit, 7, 8, 9, 10, jack, queen, king and ace | web |
| card | Diamonds card | 8 | The diamonds suit, 7 to ace | web |
| card | Spades card | 8 | The spades suit, 7 to ace | web |
| card | Hearts card | 8 | The hearts suit, 7 to ace | web |
| sheet | Score sheet | 1 | Something to note each team's points round by round | web |

The deck is the French 32-card deck, one back for all the cards. The board shows the faces of Byron Knoll's public-domain "Vector Playing Cards" and BdRGames' CC0 "Playing cards back side" (OpenGameArt) as the back.

## Setup

1. The players sit in 2 teams, partners across from each other (web).
2. The dealer shuffles and deals 5 cards to each player, 3 then 2, starting with the player on their left, then turns the next card face up on the stock (web).
3. The dealer changes every round, to the next player (web).

## How a game goes

A round has three steps:

1. **The bidding.** From the player after the dealer, each player in turn takes the suit of the card turned up as trump or passes. When all 4 pass, a second turn goes round: each player may name another suit as trump, or pass. When all 4 pass again, the cards are shuffled and dealt by the next dealer (web).
2. **The rest of the deal.** The player who took (the taker) gets the card turned up and 2 more cards; every other player gets 3: everybody holds 8 cards (web).
3. **The tricks.** The player after the dealer leads the first trick. Each player in turn plays one card; the highest trump wins the trick, else the highest card of the lead suit, and its winner leads the next one (web).

## Rules

### The order and the value of the cards

In the trump suit: jack (20), 9 (14), ace (11), 10 (10), king (4), queen (3), 8 (0), 7 (0). In the other suits: ace (11), 10 (10), king (4), queen (3), jack (2), 9, 8, 7 (0). The cards are worth 152 points in all, and the last trick 10 more ("dix de der") (web).

### Playing to a trick

A player must follow the lead suit when they can. On a trump lead, they must play a higher trump than the highest of the trick when they can. A player who cannot follow must trump, and play over the highest trump of the trick when they can, else under it; a player whose partner is winning the trick is free to play any card instead (web).

### Belote and rebelote

The player who holds the king and the queen of trumps says "belote" when they play the first of the two and "rebelote" when they play the second; their team scores 20 more points (web). The board says it for them.

## End and scoring

### Scoring a round

Each team counts the points of the tricks it took, and the team that took the last trick adds 10: 162 in all. A team that took every trick (capot) scores 252 instead. The team of the player who said belote and rebelote adds 20 (web).

The taker's team must score more than the other team. When it does, each team adds its own points to its total. When it does not ("dedans"), the other team scores 162 (252 for a capot) and its own belote, and the taker's team only its belote (web).

### End of the game

The game ends after the round in which a team's total reaches or passes 1000 (an option of the table, 500 to 2000); the team with the higher total wins (web).

## Who sees what

- A player sees their own hand, and nobody else's; of the others they see how many cards they hold.
- The card turned up is seen by all while the players bid; the stock stays face down.
- What each player said in the bidding, the trump and the taker are public.
- The cards of a trick are seen by all as they are played; the tricks taken lie in front of the team that won them, and the points each team took in the round are public.

## Not in this spec

- The announcements of sequences and of four of a kind (tierce, cinquante, cent, carrés) and their scoring.
- Coinche and surcoinche, and the bids by points of "belote contrée".
- The "sans atout" and "tout atout" contracts.
- Belote for 2, 3 or 5 players.

## Open points

### A tie between the two teams in a round

**Question.** The taker's team scores exactly as many points as the other: what does each team score?

**Reading.** The other team scores its points; the taker's team scores only its belote. The points of the taker's team are not held back for the next round.

**Basis.** pagat gives the "litige" where the taker's points go to the winner of the next round (web); scoring nothing keeps one round independent of the next.

**Status.** to validate

### The belote is always declared

**Question.** Must the player who holds the king and the queen of trumps say belote, or may they keep quiet?

**Reading.** It is always declared, by the board, as each of the two cards is played.

**Basis.** pagat leaves it to the player (web); a player never loses 20 points by forgetting a word.

**Status.** to validate

### A tie at the end of the game

**Question.** The two teams reach the target with the same total: who wins?

**Reading.** Another round is played, until one team is ahead.

**Basis.** pagat names no tie-break (web); a team game needs one winner.

**Status.** to validate

### The taker's partner after a second-turn bid

**Question.** May the dealer's partner, or the dealer, take a suit in the second turn that a player before them refused in the first?

**Reading.** Yes: in the second turn any suit but the one of the card turned up may be named, by any player.

**Basis.** pagat (web).

**Status.** to validate

## Glossary

| Term | Meaning |
| --- | --- |
| Belote and rebelote | The king and the queen of trumps played by the same player, worth 20 (web) |
| Capot | A team that took every trick of a round (web) |
| Dedans | The taker's team scored no more than the other team: it loses the round (web) |
| Dix de der | The 10 points of the last trick (web) |
| Taker | The player who took the trump in the bidding (web) |
| Trick | One card played by each player in turn; the highest trump, else the highest card of the lead suit, wins it (web) |

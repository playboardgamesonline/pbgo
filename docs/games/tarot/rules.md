# Tarot: rules spec

## Edition and sources

- Edition: the French Tarot of the 78-card Tarot nouveau, public domain in its rules; no publisher
- Rulebook: none printed with a box. The rules are the official ones of the Fédération Française de Tarot (FFT, "Règlement officiel", https://www.fftarot.fr) and John McLeod's pagat.com, "French Tarot" (https://www.pagat.com/tarot/frtarot.html), read on 2026-12-26; every rule below is cited as (web)
- Type: base-game
- Covers: the Tarot for 3, 4 and 5 players (at 5, the taker calls a king), the four contracts, the chien and the discard, the excuse, the bouts, the petit au bout and the poignée, the chelem and the scoring of the FFT; the misère is left out
- Status: draft
- FAQ: none (a traditional game)
- Errata: none

## At a glance

- Players: 3–5 (web)
- Goal: score the most points over the rounds; in each round one player, the taker, plays against all the others.
- Shape: a set number of rounds; each round is dealt, bid, then played trick by trick.

## Components

| Kind | Component | Count | Description | Page |
| --- | --- | --- | --- | --- |
| card | Suit card | 56 | 4 suits of 14: ace to 10, jack, knight, queen, king | web |
| card | Trump | 21 | Numbered 1 (the petit) to 21 | web |
| card | Excuse | 1 | The card that excuses a player from following | web |

The faces of the suits are the public-domain deck of Byron Knoll's Vector Playing Cards; the knights, the trumps and the excuse will be those of the public-domain Tarot nouveau of Grimaud (1898), and the back is BdRGames' CC0 "Playing cards back side" (OpenGameArt).

## Setup

1. The 78 cards are shuffled and dealt: 24 cards each at 3, 18 at 4, 15 at 5; the chien gets 6 cards at 3 and 4 players, 3 at 5 (web).
2. The player after the dealer bids first and leads the first trick; the deal passes to the next player each round (web).

## How a game goes

1. **Bidding.** Each player once, from the player after the dealer, passes or bids a contract higher than the one bid before: petite, garde, garde sans, garde contre. The highest bidder is the taker. When all pass, the cards are dealt again by the next dealer (web).
2. **The call** (5 players). The taker names a king; whoever holds it is their partner, unknown to the others until the king is played. A taker who holds the four kings calls a queen. A called king in the chien leaves the taker alone (web).
3. **The chien.** For a petite or a garde, the chien is turned up for all to see and goes to the taker, who puts aside as many cards (the écart): no king, no bout, a trump only when nothing else is left. For a garde sans, the chien goes unseen to the taker's tricks; for a garde contre, to the defence's (web).
4. **The tricks.** The leader plays any card; the others follow the suit led, or else trump, higher than the highest trump of the trick when they can, or else play any card. When trumps are led, a player plays a higher trump when they can. The highest trump wins, else the highest card of the suit led (web).

## Rules

### The excuse

The excuse may be played at any time and never wins a trick. It stays with the side of the player who played it, which gives a card worth a half point in exchange to the side that won the trick; played in the last trick, it goes to the side that won the trick (web).

### The bouts

The 21, the petit and the excuse are the bouts. The points the taker's side needs depend on how many it holds: 56 with none, 51 with one, 41 with two, 36 with three (web).

### The poignée

Before playing their first card, a player who holds enough trumps may show them to the table: a simple poignée is 10 trumps at 4 players (13 at 3, 8 at 5), a double 13 (15, 10), a triple 15 (18, 13). The excuse counts as a trump, but shown in a poignée it says that the player holds no other trump. The poignée is worth 20, 30 or 40 points, never multiplied by the contract, and goes to the side that wins the round, whoever showed it (web). An option, on by default.

### The chelem

Once the chien is put aside, the taker may announce a chelem, taking every trick; announced, the taker leads the first trick. Made, it is worth 400 points; announced and missed, 200 less; made without being announced, 200; every trick taken by the defence, 200 to the defence. It is not multiplied by the contract. In a chelem, the excuse led in the last trick takes it, and the petit then counts au bout in the trick before (web). An option, on by default.

### The cards' points

A bout or a king is worth 4.5 points, a queen 3.5, a knight 2.5, a jack 1.5, any other card 0.5; the 78 cards make 91 points (web).

## End and scoring

### End of a round

The taker's side counts its cards (the écart included, but for a garde contre). The contract is worth 25 points plus the points made over, or missed under, what it needed; the petit won in the last trick (the petit au bout) is worth 10 more to the side that won that trick; all of it is multiplied by the contract: 1 for a petite, 2 for a garde, 4 for a garde sans, 6 for a garde contre. Each defender pays that sum to the taker's side, or is paid it: the taker takes the defenders' shares, at 5 the partner takes one share and the taker the rest (web). The totals of a table always add up to 0.

### End of the game

The game ends after the set number of rounds (8 by default, an option from 3 to 20; a round dealt again does not count); the highest total wins (web).

## Who sees what

- Each player sees their own hand; the others' hands are counted, not shown.
- The chien is face down while the players bid; it is shown to all for a petite or a garde, and never for a garde sans or a garde contre.
- The écart is seen by the taker alone.
- At 5, the partner knows they are the partner; the others learn it when the called king is played.

## Not in this spec

- The misère and the other table variants.

## Open points

### The trumps a poignée shows

**Question.** The rulebook lets a player pick the trumps they show; which ones does the window show?

**Reading.** The lowest trumps first, the petit last, so that the high trumps and the petit stay hidden while other trumps make up the poignée; the excuse only when the trumps are one short.

**Basis.** The FFT asks for the number of trumps, not which ones (web); a player at a real table hides what helps the defence.

**Status.** to validate

### Rounding the points

**Question.** How is a score in half points rounded?

**Reading.** The gap between the points made and the points needed is rounded to the nearest whole point before it is added to the 25 (a gap of 0.5 is rounded up).

**Basis.** The FFT counts the half point with the excuse so that a total is whole (web); the rounding keeps every score whole when the exchange was not made.

**Status.** to validate

### The end of the game

**Question.** When does the game end?

**Reading.** After a set number of rounds (8 by default, from 3 to 20); a round where nobody takes is dealt again and does not count.

**Basis.** Tarot has no target score; tables play a set number of deals (web).

**Status.** to validate

### An absent player's bid

**Question.** How does the platform bid for a player who left?

**Reading.** It bids by the strength of the hand (bouts, trumps, kings) and, when it speaks last and nobody took, takes a petite rather than deal again.

**Basis.** A round dealt again for ever would stall a table of absent players; the petite is the lowest contract.

**Status.** to validate

## Glossary

| Term | Meaning |
| --- | --- |
| Taker | The player who won the bidding (web) |
| Chien | The cards set aside at the deal (web) |
| Écart | The cards the taker puts aside after taking the chien (web) |
| Bout | The 21, the petit or the excuse (web) |
| Petit | The trump 1 (web) |
| Petit au bout | The petit won in the last trick (web) |
| Garde | The second contract, worth twice the petite (web) |

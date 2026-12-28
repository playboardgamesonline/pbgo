# Schadenfreude: rules spec

## Edition and sources

- Edition: Office Dog, 2026 (English edition; first published by Studio Turbine in 2021, designer ctr, BoardGameGeek 324711)
- Rulebook: English, 8 pages, the publisher's booklet of 2026, https://www.rulespal.com/rulebooks/schadenfreude.pdf (found on 2026-12-26)
- Type: base-game
- Covers: the base game for 3 to 5 players; no variant
- Status: draft

## At a glance

- Players: 3–5
- Time: about 20 minutes
- Goal: have the highest total without going over 40.
- Shape: a trick-taking game where the second-highest card takes the trick; rounds are played until somebody goes over 40.

## Components

| Kind | Component | Count | Description | Page |
| --- | --- | --- | --- | --- |
| card | Suited card | 48 | Four suits, twelve cards each: −3, −2, −1 and 1 to 9 | 1 |
| card | Jester | 2 | The 0 and the 10, wild: they follow any suit | 1 |
| card | Reference card | 5 | A summary of the rules, one for each player | 1 |
| board | Score track | 1 | A castle of 40 spaces and a moat for "41+" | 1 |
| token | Score marker | 5 | One for each player: knight, viking, queen, archer, witch | 1 |

## Setup

1. At three players, take the −2, the −1 and the 9 of each suit out of the deck: 38 cards are left (p. 2).
2. Shuffle and deal: 12 cards to each player at three and four players, two cards being set aside unseen; 10 cards at five (p. 2).
3. Every score starts at 0. The first leader of the game is drawn at random (p. 2).

## How a game goes

A round is a series of tricks, played until the hands are empty. In a trick each player in turn plays one card, clockwise from the leader. The player who takes a trick leads the next one. At the end of the round the cards collected are counted, then a new round is dealt (p. 2).

## Rules

### Following

A player who holds the suit led must play a card of it or a Jester. A player who holds none plays any card. A Jester may be played at any time and is never forced. When a Jester leads, the first card played after it that is not a Jester sets the suit. There is no trump (p. 2, 3).

### Who takes the trick

Among the cards of the suit led, the Jesters included, the second-highest value takes the trick. When only one card followed, that card takes it (p. 2, 4).

### What the winner keeps

The winner keeps their own card and every card that did not follow. The other cards that followed are discarded (p. 4).

### Cards of the same value

Cards kept lie face up in front of their player. Two cards of the same value cancel each other: both are discarded at once. Of three cards of a value, one stays (p. 5).

### The score of a round

A player adds the values of the cards left in front of them to their total. A total never goes under 0. The player with the lowest total leads the next round. Players tied for the lowest are ignored and the next lowest leads; when every total is shared, a player is drawn at random (p. 6).

## End and scoring

The game ends after the round in which a total goes over 40. The players over 40 cannot win. Of the others, the highest total wins; players tied for it are eliminated and the next highest wins, so it can happen that nobody does. When every player is over 40, the highest total wins (p. 6). A total of exactly 40 is in.

## Who sees what

A hand is seen by its owner only, and the cards set aside by nobody. The trick, the cards kept and the totals are public.

## Not in this spec

Nothing.

## Open points

### Nobody wins

**Question.** What does the platform record when every total that counts is shared?
**Reading.** A draw for everybody.
**Basis.** The booklet says that nobody wins (p. 6); the platform needs a result for each player.
**Status.** to validate

## Glossary

| Term | Meaning |
| --- | --- |
| Trick | One card from each player |
| Jester | A wild card, the 0 or the 10 |
| Suit led | The suit every player has to follow in a trick |

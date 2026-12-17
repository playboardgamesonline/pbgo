# Hanabi: rules spec

## Edition and sources

- Edition: Cocktail Games, 2019 (the French edition of the base game, graphics by Cocktail Games; copyright line © 2019 Cocktail Games, Les XII Singes, p. 8)
- Rulebook: French, 8 pages, no version printed, dated 2019 by its copyright line (05/19 is in its file name only), file supplied: Hanabi_regles_0519_BD.pdf, the rulebook the scout found on the publisher's site at https://www.cocktailgames.com/wp-content/uploads/2016/03/Hanabi_regles_0519_BD.pdf (read in full, the text and every page as an image; the page numbers are the printed ones, the cover being page 1)
- Type: base-game
- Covers: the base game for 2 to 5 players as the booklet plays it, with its 50 cards of five colors, 8 blue tokens and 3 red tokens; the expert variant of p. 8 and the expansions of Hanabi Grands Feux are left out
- Status: validated 2026-11-29
- Compared: the rulebook of the 2023 French edition (© 2023 Cocktail Games, from the publisher's press kit) and the rulebook of Hanabi Grands Feux (Cocktail Games, 2019, the file the game's settings link as its French rules), both read in full: they play the same base rules, and what differs is in the open points and under Not in this spec
- FAQ: none found; the publisher's pages for the game (https://www.cocktailgames.com/jeu/hanabi/ and https://cocktailgames.com/en/game/hanabi) are built by script and could not be read, and a search found the publisher's rulebooks only, with no FAQ or errata (looked at on 2026-11-29)

## At a glance

- Players: 2–5 (p. 1)
- Age: 8+ (p. 1)
- Goal: build together the five fireworks, one of each color, each from 1 up to 5, before the cards run out and before a third mistake; the score is the sum of the highest card of each firework, 25 at most.
- Shape: a cooperative game; the players take turns clockwise, each taking one of three actions (give information, discard a card, play a card), until the third mistake, the fifth complete firework, or one last round after the draw pile runs out.

## Components

| Kind | Component | Count | Description | Page |
| --- | --- | --- | --- | --- |
| card | White card | 10 | The cards of the white firework: three 1s, two 2s, two 3s, two 4s and one 5 | 1 |
| card | Red card | 10 | The cards of the red firework: three 1s, two 2s, two 3s, two 4s and one 5 | 1 |
| card | Blue card | 10 | The cards of the blue firework: three 1s, two 2s, two 3s, two 4s and one 5 | 1 |
| card | Yellow card | 10 | The cards of the yellow firework: three 1s, two 2s, two 3s, two 4s and one 5 | 1 |
| card | Green card | 10 | The cards of the green firework: three 1s, two 2s, two 3s, two 4s and one 5 | 1 |
| token | Blue token | 8 | A round dark token with a blue burst; one is spent to give information, and one comes back for a discard or a complete firework | 1 |
| token | Red token | 3 | A round dark token with a red burst; one goes into the box lid for each mistake, and the third ends the game | 1 |
| other | Box lid | 1 | The lid of the game's box, used in play: it holds the blue tokens that can be spent and the red tokens of the mistakes | 2 |
| rulebook | Rulebook | 1 | The 8-page booklet of the rules | 1 |

The 50 cards are five colors of ten cards, with the values 1, 1, 1, 2, 2, 3, 3, 4, 4 and 5 in each color (p. 1). In the pictures of pp. 1, 3 and 5, a card shows its value in its four corners, with a small pictogram of its color under each value: a cloud for white, a dragonfly for red, a snowflake for blue, a cherry blossom for yellow and a fan for green. The text of the booklet does not mention these pictograms, which tell the colors apart without the color (the game's Sanity content holds them, one for each color, from the owner's files). The booklet does not picture the back of the cards: a player holds their cards facing away and must not know them (p. 2), so one back serves for all fifty.

The box lid is the only thing used in play that is not in the list of p. 1 (pp. 2–4). Nothing else is needed to play.

The game's Sanity content (`games/hanabi/content`) holds seven suits, 35 card faces and 6 bonus tiles. The base game plays five of the suits, white, red, blue, yellow and green, with their 25 faces (50 cards). The multicolor suit belongs to the Avalanche of Colors expansion, the black suit to Black Powder and the six bonus tiles to 5 Flamboyants, all three left out (see Not in this spec); so does the seventh rating of the content's scale, Divine at 30 points, which is Avalanche of Colors'. The content keeps them, each marked with the expansion it belongs to, and the engine does not read them. The content's clue token is this booklet's blue token, and its picture of the mistakes, the three Error tiles of Grands Feux, stands for its red tokens.

## Setup

1. Put the 8 blue tokens in the box lid, and the 3 red tokens just beside it (p. 2).
2. Shuffle the 50 cards into a face-down draw pile (p. 2).
3. Deal each player a hand: 5 cards each at two or three players, 4 cards each at four or five players (p. 2).
4. Each player takes their cards without looking at them and holds them so that the others see their faces and they do not; no player may look at their own cards during the game (p. 2).
5. The player with the most colorful clothes starts (p. 2), and play goes clockwise (p. 2). See the open point on the first turn.

The discard pile starts empty, beside the box (p. 4), and no firework is started (p. 5). What changes with the number of players is the size of a hand (p. 2). Counted from step 3, the draw pile holds 40 cards after the deal at two players, 35 at three, 34 at four and 30 at five.

## How a game goes

Hanabi is cooperative: the players do not play against each other but as one team, toward one goal (p. 1). They take turns clockwise, one at a time (p. 2). On their turn a player must take one, and only one, of three actions, and may not pass (p. 2):

1. Give information (p. 3).
2. Discard a card (p. 4).
3. Play a card (p. 4).

A discard and a play end with the player drawing a card (p. 4). During a player's turn, the others may not comment on it or influence it (p. 2). Nothing is simultaneous; the only thing done outside a turn is that a player who receives information may rearrange their own hand (p. 7).

The game ends in one of three ways: at once with the third red token, at once with the fifth complete firework, or after one last round once the last card of the draw pile is drawn (p. 6).

## Rules

### The cards

The cards are of five colors, white, red, blue, yellow and green, ten of each, and every color has the same values (p. 1):

| Value | Cards of each color | Cards in all |
| --- | --- | --- |
| 1 | 3 | 15 |
| 2 | 2 | 10 |
| 3 | 2 | 10 |
| 4 | 2 | 10 |
| 5 | 1 | 5 |

A card is its color and its value: the copies of one color and value are alike. Every value but the 5 has more than one copy in its color, so a discard does not always stop a firework (p. 7).

### The blue tokens

There are 8 blue tokens (p. 1). A blue token in the box lid can be spent, and a spent one lies beside the lid (pp. 2–3). Giving information spends one (p. 3); a discard (p. 4) and a complete firework (p. 5) put one back into the lid. The lid holds 8 at the most: with all 8 in it, a player may not discard (p. 4) and the bonus of a complete firework is lost (p. 5). With none in it, a player may not give information (p. 3).

### The red tokens

There are 3 red tokens, beside the box lid at the start (pp. 1–2). Each card played that cannot go on a firework puts one into the lid (p. 4), and the third one ends the game at once: it is lost (p. 6). No rule of the base game takes a red token out of the lid.

### Give information

1. The player moves one blue token from the box lid to beside it (p. 3).
2. They choose one teammate, another player, and tell them about the cards in that teammate's hand: either one color or one value, never both, and never two colors or two values (p. 3).
3. They point clearly at every card of that hand that has the color or the value named, all at once and without singling one out (p. 3).

The information is complete: it cannot leave out a card of that color or value (p. 3), so it also tells that the other cards of that hand are of another color or value. It can be that the teammate has no card of that color or value, as in the booklet's examples, such as "you have no white cards" (p. 3), and it still spends a blue token. With no blue token in the lid, a player cannot give information and must take another action (p. 3).

### Discard a card

A player may discard only when the box lid holds fewer than 8 blue tokens (p. 4). The player puts one card of their hand, of their choice, face up on the discard pile beside the box, and one blue token goes back into the lid (p. 4). The discarded cards overlap face up, so that every player can look through them at any time (p. 4). The player then draws the top card of the draw pile, without looking at it, and adds it to their hand (p. 4); in the last round there is no card left to draw (p. 6).

### Play a card

The player takes one card of their hand, of their choice, and lays it face up in front of them (p. 4). Then (p. 4):

- if the card starts or continues the firework of its color, it is added to that firework;
- otherwise it goes to the discard pile, and a red token goes into the box lid.

The player then draws a card as after a discard (p. 4), unless the game has just ended or the draw pile is empty (p. 6).

### The fireworks

There is at most one firework of each color, common to all the players (p. 5). Its cards are laid in increasing order, a 1, then a 2, a 3, a 4 and a 5, one card of each value and five cards in all (p. 5). So a 1 starts the firework of its color when it has none, and a card continues a firework when its value is one more than its highest card; any other card is a mistake: a 2 to 5 of a color with no firework, a value the firework already holds, or a value that skips one (p. 5).

A player who lays the 5 of a color completes its firework and puts one blue token back into the box lid, for free; with all 8 blue tokens already in the lid, this bonus is lost (p. 5).

### The hands

Each player holds their cards facing away from them, so that the others see the faces and they do not, and never looks at them during the game (p. 2). A drawn card is taken without looking at it (p. 4). A hand keeps its size, 5 or 4 cards, while there are cards to draw; in the last round, when no card is drawn, the card a player plays or discards is not replaced (pp. 2, 4, 6). A player always holds a card to play, so a turn always has an action (pp. 2, 4).

A player who receives information may rearrange their hand, putting the cards it pointed at to the left, to the right or slightly shifted, to remember where they are (p. 7). See the open points on the order of a hand and on what stays in view of the information.

### The last round

When a player draws the last card of the draw pile, the end of the game begins: every player plays one last time, the player who drew the last card included (p. 6). In the order of play, the last round starts with the next player and ends with the player who drew the last card, each player taking one turn. No card is drawn in the last round, the draw pile being empty (p. 6), and a discard still puts a blue token back (p. 4). Once the last round is over, the game ends and the players count their score (p. 6).

### Talking

During a player's turn, the others may not comment on it or influence it (p. 2). By the letter of the rules, the players tell each other something only by giving information and spending a blue token (p. 8); the booklet then invites each table to set its own rules on what may be said (p. 8). See the open point on talking.

## End and scoring

The game ends in one of three ways (p. 6):

- The third red token goes into the box lid: the game ends at once, and it is lost.
- The five fireworks are complete before the draw pile runs out: the game ends at once, a resounding victory, with the highest score, 25 points.
- The last card of the draw pile is drawn: the last round is played, then the game ends and the players count their score.

The score is the sum of the highest card of each of the five fireworks (p. 6). A firework holds one card of each value from 1 up, so each card laid is a point, and a color with no card laid adds nothing; the booklet's example counts 4, 2, 3, 1 and 4 for 14 points (pp. 5–6). The score is rated on the scale of the booklet (pp. 6–7):

| Points | Rating |
| --- | --- |
| 5 or less | Laughable (Risible) |
| 6 to 10 | Mediocre (Médiocre) |
| 11 to 15 | Honorable (Honorable) |
| 16 to 20 | Excellent (Excellente) |
| 21 to 24 | Extraordinary (Extraordinaire) |
| 25 | Legendary (Légendaire) |

The players share one score and one end: they win or lose together (pp. 1, 6). The booklet gives no score to a game lost to the third red token, and calls a game that ends after the last round neither won nor lost: see the open points.

## Who sees what

- A player's own hand is hidden from them: they hold it facing away and draw without looking (pp. 2, 4). What they know of it comes from the information they are given (p. 3) and from the cards they can see (p. 7).
- Each player sees every card in the hands of the others, including the cards the others draw (pp. 2, 4).
- A piece of information is given aloud to one teammate while pointing at the cards: every player hears it and sees which cards it points at (p. 3). See the open point on what stays in view of it.
- A card played or discarded is face up and seen by every player, its former holder included (p. 4). The fireworks and the discard pile are in view of everyone at any time (pp. 4–5).
- The blue tokens in and beside the box lid, and the red tokens, are in view of everyone (pp. 2–4).
- How a player rearranges their own hand is in view of everyone, as the cards are held up to the others (pp. 2, 7).
- The draw pile is face down, its order hidden from everyone. How many cards it holds can be told from the cards in view: 50, less the cards in the hands, in the fireworks and in the discard pile.

## Not in this spec

- The "Bouquet final" variant for experts (p. 8): the rating scale is not used and only perfect fireworks win; the game does not end with a last round but goes on until the five fireworks are complete or the players lose, by the third red token or by discarding a card that a firework needed, so the hands can shrink.
- The players' own rules on what they may say to each other, which the booklet invites each table to set (p. 8): see the open point on talking.
- The three expansions of Hanabi Grands Feux (Cocktail Games, 2019), which this booklet does not name, each with its rules in the Grands Feux rulebook, and which can be combined (Grands Feux rulebook, p. 11): Avalanche of Colors, 10 multicolor cards that make a sixth firework, count as every color for information and raise the top score to 30 (Grands Feux rulebook, p. 9); Hanabi Black Powder, 10 black cards that make a sixth firework laid from 5 down to 1, about which no color information may be given, each card missing from it costing a point (Grands Feux rulebook, p. 10); and 5 Flamboyants, 6 bonus tiles, one of which is revealed and applied in place of the blue token of a complete firework, with a player aid (Grands Feux rulebook, p. 11). The catalog lists the three as the game's expansions. Since 2026-12-17 the engine plays them as options of a table, outside this spec of the base game: `games/hanabi/CLAUDE.md`, "The expansions of Grands Feux".
- The other components of the Grands Feux box, 5 card holders, a bag on which the clue tokens (this booklet's blue tokens) lie in place of the box lid, and 3 Error tiles in place of the red tokens, which play the same base rules (Grands Feux rulebook, pp. 2–5).

## Open points

### Who takes the first turn

**Question.** The player with the most colorful clothes starts (p. 2): how does the table pick that player?

**Reading.** A player is drawn at random among the seats when the game starts; play then goes clockwise, in the order of the seats.

**Basis.** The criterion cannot be known on a screen (p. 2); the usual rule of such games.

**Status.** validated 2026-11-29

### The order of a hand

**Question.** Information points at places in a hand (p. 3), a drawn card is added to the hand without saying where (p. 4), and a player who receives information may rearrange their hand, to the left, to the right or slightly shifted (p. 7): what is the order of a hand, where does a drawn card go, and when may a player change it?

**Reading.** A hand is a row that every player sees in the same order. A drawn card always goes to the same end of the row, and the other cards keep their order. At any time, on their turn or not, a player may move a card of their own hand to another place in the row, or shift it slightly out of line and back: it is not one of the three actions, it costs nothing, and every player sees it.

**Basis.** The booklet's tip on rearranging a hand (p. 7) and its pointing at places (p. 3); it does not say where a new card goes (p. 4), and one fixed end is the usual rule of such games.

**Status.** validated 2026-11-29

### What stays in view of the information

**Question.** A piece of information is said once, while pointing at the cards (p. 3), and the players remember it, helped by the way they arrange their cards (p. 7): does the table keep the information given in view?

**Reading.** Yes. Every piece of information stays in the log of the table, and each card in a hand keeps, in view of every player, what the information given has told about it: the color and the value it was pointed at for, if any, and the colors and values that a piece of information told it does not have. It goes when the card leaves the hand. The table may switch this aid off, and then the log alone keeps the information. The tip of shifting the last card of a firework that can no longer be completed (p. 7) needs no move of its own: the cards in view tell it.

**Basis.** Every player hears every piece of information (p. 3), and the booklet gives ways to help memory rather than a rule against them (p. 7); a screen has no table to arrange cards on, and the log of the table keeps every move anyway.

**Status.** validated 2026-11-29

### Talking at the table

**Question.** During a player's turn the others may not comment on it or influence it (p. 2), and by the letter the players communicate only by giving information (p. 8), but the booklet invites each table to set its own rules on communication (p. 8): does the game limit what the players say?

**Reading.** No. The engine does not limit what is said: the chat and the reactions of the table stay as in every game of the platform, and the rules of pp. 2 and 8 are left to the players, as the booklet lets each table choose its own.

**Basis.** The booklet's own invitation to set one's rules on communication (p. 8); a game cannot read what the players say.

**Status.** validated 2026-11-29

### The fifth firework after the last card is drawn

**Question.** The game ends at once with 25 points when the five fireworks are complete before the draw pile runs out (p. 6): what if the fifth is completed in the last round?

**Reading.** It ends the game at once too, with 25 points and the same resounding victory: completing the fifth firework ends the game whenever it happens.

**Basis.** The booklet does not mention the case (p. 6); with the five fireworks complete, nothing is left to lay, and any card played after them could only be a mistake (p. 5).

**Status.** validated 2026-11-29

### The score of a game lost to the third red token

**Question.** The third red token ends the game at once and it is lost (p. 6): do the players still count the points of their fireworks?

**Reading.** No. The game is lost with a score of 0 and no rating; the points count only when the game ends with the five fireworks complete or after the last round.

**Basis.** The booklet counts a score for the two other endings only, and calls this one lost (p. 6).

**Status.** validated 2026-11-29

### Won or lost after the last round

**Question.** The booklet calls a game lost only when the third red token goes into the lid, and a 25-point game a resounding victory (p. 6); a game that ends after the last round gets a score and a rating (pp. 6–7) and is called neither: does the table win it or lose it?

**Reading.** The table wins it, with its score and its rating: the only loss is the third red token. Every player of the table has the same outcome and the same score.

**Basis.** The booklet names one way to lose (p. 6) and rates every other game, from Laughable to Legendary (p. 7); its expert variant is the one that asks for perfect fireworks or a defeat (p. 8). The other reading, a win only at 25 points, would make a loss of every game short of perfect.

**Status.** validated 2026-11-29

### The Error cards of the 2023 edition

**Question.** The rulebook of the 2023 French edition has the same rules, but counts the mistakes with 3 Error cards, laid side by side blue face up and turned to their red face for each mistake, in place of the 3 red tokens; its 8 tokens are no longer called blue, and it says 10+ (its pp. 1, 2, 4 and 6): which components does the table show?

**Reading.** The spec keeps the 2019 rulebook's components, 8 blue tokens and 3 red tokens, the edition the scout validated. For the engine both are the same count of mistakes, from 0 to 3, and the art step may show either, with what the owner holds.

**Basis.** The two rulebooks, read side by side: no rule differs, only the mistake markers, the name of the tokens and the age.

**Status.** validated 2026-11-29

## Glossary

| Term | Meaning |
| --- | --- |
| Blue token (jeton bleu) | One of the 8 tokens spent to give information and won back by a discard or a complete firework; it can be spent while it is in the box lid, and lies beside the lid once spent (pp. 1–5). The Grands Feux rulebook calls it a clue token (jeton INDICE), and so does the game's Sanity content |
| Bouquet final | The expert variant of p. 8, left out of this spec |
| Box lid (couvercle de la boîte) | The lid of the box, which holds the blue tokens that can be spent and the red tokens of the mistakes (pp. 2–4) |
| Color (couleur) | One of the five colors of the cards and of the fireworks: white, red, blue, yellow and green (p. 1) |
| Complete firework (feu complet) | A firework that holds its 5; completing one puts a blue token back into the lid (p. 5) |
| Discard a card (défausser une carte) | The action that puts a card of one's hand on the discard pile and a blue token back into the lid (p. 4) |
| Discard pile (cartes défaussées) | The cards discarded and the cards played by mistake, face up and overlapping, which anyone may look through (p. 4) |
| Draw pile (pioche) | The face-down pile of cards the players draw from (p. 2) |
| Firework (feu d'artifice) | The cards of one color laid in increasing order from 1 to 5, one of each value; one for each color, common to all the players (pp. 1, 5) |
| Fireworks maker (artificier) | A player: the players are fireworks makers who mixed up their show and must save it together (p. 1) |
| Give information (donner une information) | The action that spends a blue token to show one teammate where all the cards of one color, or of one value, are in their hand (p. 3) |
| Hand (main) | The cards a player holds facing away from them, which the others see and they do not (p. 2) |
| Last round (dernier tour de jeu) | The one turn each player takes after the last card of the draw pile is drawn, the player who drew it included, with no draw (p. 6) |
| Mistake | A card played that can go on no firework: it is discarded and puts a red token into the lid; the 2019 booklet has no word for it, and the 2023 edition calls its marker an Error card (carte Erreur) (p. 4) |
| Play a card (jouer une carte) | The action that lays a card of one's hand on the firework of its color, or makes it a mistake (p. 4) |
| Rating (qualité de la prestation) | What the scale of the booklet calls a score, from Laughable to Legendary (pp. 6–7) |
| Red token (jeton rouge) | One of the 3 tokens put into the lid, one for each mistake; the third ends the game (pp. 1, 4, 6). The game's Sanity content shows the mistakes with the three Error tiles of Grands Feux (its Mistakes picture) |
| Resounding victory (victoire éclatante) | The end of a game whose five fireworks are complete before the draw pile runs out, at 25 points (p. 6) |
| Score | The sum of the highest card of each firework, 25 at most (p. 6) |
| Teammate (coéquipier) | Any other player, since all the players play as one team (pp. 1, 3) |
| Value (valeur) | The number of a card, from 1 to 5 (p. 1) |

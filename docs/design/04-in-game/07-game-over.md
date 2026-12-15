# Game over

The end screen of every game, `GameOverCard`: a card centered on the screen, over a veil that dims the board. It is the table's own, so it wears the game's look, drawn here in two games. Every state of it can be picked above the cards.

```specimen
game-over
```

## The layers

- The veil (`GameOverVeil`) lies between the board and the card: a light shade, 45% black round the card and 15% at the edges of the screen, with no blur, so the table as the game left it is still read behind it.
- The card is at most 28rem wide and as tall as what it holds. Its shadow is short and soft; the veil is what lifts it off the table, not the shadow.
- The card has 1.5rem of room on every side, and 1.5rem between its parts: the head, the body, the foot.
- The card closes: the cross in its corner, or a press on the veil. The veil goes with it and the table is whole again, with everything turned face up.
- While it is closed, the game's main button, "Results" (`ResultsButton`), in the middle of the foot of the screen, opens it again. Closing the card leaves nothing: the rematch and the way on are on the card only.

## The head

- The card is set in Geist, in every game: the colours are the game's, the letters are the platform's. Nothing is in capitals, and the tracking is a little tight (-0.01em).
- A small line with the name of the game, then how the game ended for the visitor, in bold at 2.25rem with a tight tracking (-0.035em): a win ("You won", "Victory") in the accent of the theme, anything else in the ink of the card.
- A win lights the head of the card in the accent. A loss, a place and a draw have the faint light of the ink.
- A place is told at a table of more than two ("3rd place"), but for a game that counts no points and whose losers all share one place, the members of a team that lost (`twoSided`): they are told that they lost, never "4th place".
- Under the title, one line names who won (`resultLine`), since the title only says how it ended for the visitor: "Ben wins with 9 pts", "Ana and Ben win", "Red team wins". The visitor who won alone reads where that puts them, "First of 4 with 9 pts". A table that plays together has no such line.
- A score is written only for a game that counts points, here and everywhere on the card, and so is it in the announcement of the end (`winnerAnnouncement`).

## The views

- The card has one to three views, and a switch under the title when it has more than one: a pill with a word for each, the open one on a lighter pill that slides.
- **Result** is always there and open to begin with: the podium and the rewards.
- **Scores** exists for a game that counts points: every player with the lines of their score.
- **History** exists for a game that gives its history.
- The card never changes size when a view is picked: the result gives it its height, and the scores and the history fill that room and scroll inside it.
- There are no statistics. A game that counts no points and gives no history has no switch at all.
- The switch is 2rem tall, its words at 0.875rem. It is a tab list: the arrow keys, Home and End move between the views, and only the open one is in the tab order.

## The podium

- The winner stands in the middle, on the highest step, with the crown above their picture. The second place is on the left and the third on the right, on lower steps.
- A place is, from the top: the crown of a winner, the pictures, the name, the score for a game that counts points, then the step with its number on its face.
- The number is smaller on a lower step and sits in the lit top of the step, with as much room above it as the step can give.
- The steps are gold, silver and bronze, in every game, whatever its accent: the step is a tint of its colour, and its number and the score above it are in that colour. Every step fades into the card at its foot, and none has a line around it.
- The visitor is marked with a small "You" after their name, on a step or in a row.
- At two places the steps share the width, the second on the left of the first. A single place has one step.
- Only the first three places have a step. The places after the third are rows under the podium: the rank, the picture, the name and the score. The row of the visitor is lit.
- Players who share a rank share a step, side by side with their names together: a tie, the members of a team. The step after a tie for the first place is the second step. A game gives its teams their ranks, and may name them (`labelOf`): the name leads, the names of its players come under it.
- A table that plays together has no steps, since nobody beat anybody. Everybody stands in one place under one score, crowned for a victory and not crowned for a defeat.
- The pictures of the players are always round, whatever the shape of the seats on the table. Their ring and the colour of the names come from `UI_THEME.seat`.

## The rewards

- What the game gave the visitor is under the podium, each in a box of its own: a round mark, the value in the title font, and what it is under it.
- The experience comes first, "+31 XP", in the accent: a member earns it in any mode.
- The rank points follow for a game that counted for the rank: "+18" in the accent, "−11" in a quieter ink, with the emblem of the rank the member has now in place of the round mark and the name of that rank under the points ("Gold II"). The emblem is the platform's picture of the tier (`RankEmblem`), the same on every screen. "Ranked" alone when the game counted and gave this player nothing.
- A guest earns neither and has no such row. A member has it once the game is written down, a moment after the card is on the screen: the row opens, so that the card grows without a jump.

## The scores

- A box for every player, from the first place to the last: where they came (a crown for a winner, nothing at a table that plays together), their picture and name, and their total, big, in the accent for a winner.
- The lines of a score are under the player: chips, or what the game draws itself with `renderDetail`.
- The visitor's box is lit and marked "You", and a team's name follows the name of its players.
- What does not fit in the room of the result scrolls inside the view, with no bar drawn, and the list opens on the visitor's box.

## The history

- The game from its first turn to its last, whereas the board lists the newest first, drawn as the log of the board is (`09-turn-banner.md`): the picture and the name of who took the turn, what they did after it, and the moves of a turn of several hung on a thread under the name.
- Every move is written the way the board's own history writes it. The visitor's turns are marked "(you)".
- A game whose lines say who did what themselves has the picture of the player before a line and no name.

## What it asks

- At the foot of the card, one under the other and each as wide as the card: Continue, then Rematch. They are the platform's large control, 3rem tall with a corner of 0.75rem, in 1rem type.
- A guest (a visitor with no account) is invited to make one above the buttons (`SignUpInvite`): "Sign up to track your progress", what an account keeps (ranks, history, achievements) and a "Sign up" link to `/signup`, which brings them back to the page of the game. A member never sees it.
- The share is a round button with an icon alone in the left corner of the head, the mirror of the cross that closes the card in the right one.
- Continue is the game's main button, solid. Rematch is its quiet form, a tint of the card's ink with a thin line, and a vote that was sent shows the sheen of a button that waits for the others.
- Continue leaves the finished table and goes on to the platform: a member's home, a guest's public home. Where it leads is decided in one place (`continuePath`), and it is never worded as a way back.
- Rematch is a vote. It counts the players still at the table who agreed, and is off once the visitor has agreed, while the vote is sent, and when too few players are left.
- The line under the buttons says who asked, whom the table waits for and who left.
- A player who asks for a rematch while the visitor looks at the board is also told at the top of the screen (`RematchRequest`), in the shape of the table's other pills: a dark, fully rounded pill with their picture, "Ben wants a rematch" and a round Rematch button that agrees.
- A player who goes on is no longer asked: the rematch of the others is played by those who stayed.
- The share is off while its picture is being drawn.

## The game's look

- The card takes the game's surface, line, corners and ink from `UI_THEME.gameOver`, over the defaults of its skin: the colour of the middle of its table (`--surface`) made darker with black, so the card is of the table and still the darkest thing on the screen, and a faint line of its ink, never a line in the accent. The accent of the theme colours the crown, the title of a win and the rewards; the corners are 2rem by default.
- Every box inside it (the steps, the rows, the rewards, the switch) is a tint of the card's own ink, so any surface a game picks works, light or dark.
- The fonts are the game's: its title font for the title, the numbers and the buttons, its body font for the names and the lines.
- The crown is the host icon of the skin, or a plain crown, flat in the accent: no glow around it. The faint pattern behind the card is the skin's.
- A game never restyles the card. What it asks for is a field of `UI_THEME`, and what it adds is `renderDetail`, for score lines that are more than chips, its `history`, and the ranks and names it gives its players and teams.

## Rules

- On a screen too low for the card, the body scrolls inside it and the head and the buttons stay.
- Under reduced motion the card and the veil only fade in, and the pill of the switch does not travel.
- Every word is English until the language pass. The names, the score lines and the lines of the history are what the players and the game wrote.

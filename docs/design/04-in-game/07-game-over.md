# Game over

The end screen of every game, `GameOverCard`: a card centered on the screen, over a veil that dims the board. Its type and its corners are the platform's, the same in every game; its colours and its background are the game's. It is drawn here in two games. Every state of it can be picked above the cards.

```specimen
game-over
```

## The layers

- The veil (`GameOverVeil`) lies between the board and the card: a light, flat shade (35% black), with no blur and no gradient, so the table as the game left it is still read behind it.
- The card is at most 28rem wide and as tall as what it holds. Its shadow is short and soft; the veil is what lifts it off the table, not the shadow.
- The card has 1.5rem of room on its sides, and its buttons sit on its foot, half on it and half off (see What it asks).
- The card closes: the cross in its corner, or a press on the veil. The veil goes with it and the table is whole again, with everything turned face up.
- While it is closed, the game's main button, "Results" (`ResultsButton`), in the middle of the foot of the screen, opens it again. Closing the card leaves nothing: the rematch and the way on are on the card only.

## The head

- The card is set in the platform's type (`brand-type`: Geist, semibold, a tracking of -0.01em), never in the fonts of the game. Nothing is in capitals.
- The edge of the card is a thin line of white at 10%, a touch lighter than the card, never the theme's bright line.
- Behind the card, a picture of the game's own table with nothing on it (`useTableCapture`): the table is photographed straight from above, from as far as the board's camera stands, without its cards, plates and pieces, so that the card has its real motif, fabric, pool of light and vignette, the lit middle of the table lying near the top of the card; a dark table is exposed longer, so that the top of every card is lit and its motif reads. The `Surface` registers what takes it (`TablePhoto`, `setTableCapture`), and it is taken when the game ends, then again when the table's look or the window's size changes. It is clear at the top and goes down into the card's own dark colour (`TABLE_FADE`). A mat that a game draws itself is not in the picture unless its mesh carries `userData={TABLE_ITSELF}`. A screen with no board gets the faint pattern of the theme instead. The name of the game sits at the top in a small dark pill, and the cross that closes the card in its corner.
- Under it, high on the card, the winner: the crown of the table, in 3D and still, over their picture, big (5rem; 4rem for two, 3rem for more). Players who share the first place stand side by side: a tie, the members of a team, whose names are written under them. Nobody is crowned at a table where nobody won. When nobody comes after them (a table that plays together), the head has the whole page: it stands in the middle of it, the pictures at 6rem (4.5rem from four players), the names under them, the title at 3.75rem.
- Then how the game ended for the visitor, at 2.25rem in the weight and the tracking of the platform's titles (720, -0.048em): a win ("You won", "Victory") in the accent of the theme, anything else in the ink of the card.
- A place is told at a table of more than two ("3rd place"), but for a game that counts no points and whose losers all share one place, the members of a team that lost (`twoSided`): they are told that they lost, never "4th place".
- Under the title, one line names who won (`resultLine`), since the title only says how it ended for the visitor: "Ben wins with 9 pts", "Ana and Ben win", "Red team wins". The visitor who won alone reads where that puts them, "First of 4 with 9 pts". A table that plays together reads its score alone, "25 pts", or no line when the game counts no points.
- A score is written only for a game that counts points, here and everywhere on the card, and so is it in the announcement of the end (`winnerAnnouncement`).
- No glow and no blur: the picture of the table is the only light.

## The views

- The card has one to three views, and dots under them when it has more than one (`ViewDots`): one dot per view, the open one a longer bar, each named for a screen reader and on hover.
- A view is a whole page: its own head, which says who won in its words, and what it lists. Picking another view changes the head as well as the list; only the name of the game, the share, the cross and the foot stay.
- **Result** is always there and open to begin with: the head of the visitor (The head, above), the other places and the rewards.
- **Scores** exists for a game that counts points. Its head: the winners' pictures (3rem) under the crown, the winning score as its title, in the accent ("9 pts"), and by how much it won (`winnersLine`, `winningMargin`): "Ann wins by 3 pts", "You win by 3 pts". Under it every player with the lines of their score.
- **History** exists for a game that gives its history. Its head: the same pictures under the crown, how many turns the game had as its title ("14 turns"), and who won it, in the past: "Ann won", "Won together", "Lost together". Under it the game turn by turn.
- The card never changes size when a view is picked: the result's page gives it its height and stays in its place, unseen, while the scores or the history fill that room and scroll inside it. A card with views is at least 19rem tall in that room (15rem on a short screen), so that the head of a view always leaves its list room.
- There are no statistics. A game that counts no points and gives no history has no dots at all.
- The dots are a tab list: the arrow keys, Home and End move between the views, and only the open one is in the tab order.

## The places

- The card speaks of the visitor first. A visitor who did not win stands at the head with their own place (their picture, no crown, "4th place" and the line that names the winner under it), and the winners lead the rows under it, a crown in place of their rank; the visitor has no row of their own then.
- There is no podium: when the visitor won, or nobody did, the winner is at the head of the card, and the places after theirs are rows under the title, in their order: the rank, the picture, the name, the rank points the game gave or took from that player in a ranked game (a green or red badge, `PointsBadge`, also beside the winner), and, for a game that counts points, the score.
- The rank of the second and the third places keeps its medal, silver and bronze, in every game whatever its accent; the others are in a quieter ink.
- The visitor is marked with a small "You" after their name, and their row is lit.
- The place after a tie for the first place keeps its rank (the third). A game gives its teams their ranks, and may name them (`labelOf`): a row then shows the team's name.
- A table that plays together has no rows, since nobody beat anybody: everybody stands at the head, crowned for a victory and not crowned for a defeat.
- The pictures of the players are always round, whatever the shape of the seats on the table. Their ring and the colour of the names come from `UI_THEME.seat`.

## The rewards

- What the game gave the visitor is on the result's page, under its places, after a thin line with no label, each in a box of its own: a round mark and the value, which counts up from zero (+1, +2, … +18) in about a second, at once under reduced motion.
- The experience comes first, "+31 XP", in the accent, with nothing under it: the value says what it is. A member earns it in any mode.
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

- Two buttons sit on the foot of the card, half on it and half off, centred on its edge, in one row: Rematch and Continue. The card keeps 4rem of room under what it holds for them.
- Continue is the main button: round, 3.5rem, solid in the accent, with a big arrow and no word.
- Rematch is the second: wide (at least 14rem, 3.5rem tall, round ends), its word centred, in the card's own surface with a thin line of its ink.
- The share is the picture to share itself, small and tilted, in the top left corner of the card, with the share arrow over it: a press opens its page. The table on it is the whole table as the game left it, seen from the visitor's side by the board's photo camera (`photo` of `Table`, never the live camera with its zoom), taken a little after the end (`SHOT_DELAY`) so that what lands at the end is in it; the screen hand, the HUD and the card are not in it.
- A guest (a visitor with no account) is invited to sign in over the foot (`SignInInvite`): one line, "Log in to save your progress", and a "Login" link to `/login`, which brings them back to the page of the game. A member never sees it.
- A vote that was sent shows the sheen of a button that waits for the others.
- Continue leaves the finished table and goes on to the platform: a member's home, a guest's public home. Where it leads is decided in one place (`continuePath`), and it is never worded as a way back.
- Rematch is a vote. It counts the players still at the table who agreed, and is off once the visitor has agreed, while the vote is sent, and when too few players are left.
- A player who asks for a rematch while the visitor looks at the board is also told at the top of the screen (`RematchRequest`), in the shape of the table's other pills: a fully rounded pill in the card's own surface with their picture, "Ben wants a rematch" and a round Rematch button that agrees.
- A player who goes on is no longer asked: the rematch of the others is played by those who stayed.
- The share is off while its picture is being drawn, and the picture is drawn again when its page opens.
- The picture to share (1600 by 1200) is in the game's own look: its logo, small, at the top left of the table; at the top right the name of the platform, after its mark on a small black tile, over the date and the length of the game (an hourglass before it, left out while it is not known); and at the foot, in the game's fonts, the winners with the crown of the platform, small, at the right of their names, each name in the colour of its seat, with the others at the right, two in a column. The table goes on under all of it, to the four edges: the photo is framed so that the middle of the table is in the middle of the picture, with every card and player whole between what is written at the top and at the foot (`frameIn` of `@pbgo/table`), and the dark of the same table comes over its foot (`tableDark`: the hue of the picture of the table, made darker, so that there is never a second colour).
- Sharing opens no window: its page (`SharePanel`, `sharing` of `GameOverCard`) takes the place of everything the card says, the buttons of the foot included, with a round button at the top left (or Escape) that goes back to the result. It holds the picture, the social networks as round tiles in their own colours (WhatsApp, Instagram, Threads, Facebook and Reddit, never X), then buttons for the picture itself: Share, where the device can, Copy the image and Download. On a phone held sideways all of it stands beside the picture.
- No network takes a picture from a link, but it draws the picture of the page the link leads to. So its button keeps the picture on a page of its own for 30 days (`uploadShare`, `/share/<slug>/<id>`: `docs/routing.md`), which a line under the networks says, then sends the tab it opened to the post, with the text and that link filled in (`socialPostUrl`); the link is the game's when the picture could not be kept. Nothing leaves the browser before a press. Instagram has no address for a post, so its button opens the share sheet of a device that has one, and copies the picture and opens the site elsewhere.
- The line that says who asked for a rematch is over the foot, under the invitation of a guest.

## The rating

Now and then, the end of a game asks the player how much they enjoyed it (`SessionRating`, drawn by `SessionRatingCard`): a small card in the bottom right corner of the screen, never a window, so the result and the table stay free.

- It comes 1.6 s after the result card, in the card's look (the same dark of the table, its ink, its accent, the same thin white edge), at most 19rem wide, over the chat of the corner (above the veil, `z-40`), and stays where it is when the card is closed or the cookie banner shows: the banner floats over it.
- One line, the question ("How much did you enjoy this game?"), its cross, then five marks side by side, with "Not at all" and "Loved it" small under the two ends. The mark pressed and the Send take the look of the card's Continue (the game's main button). Once one is pressed, a field opens under them for a word ("Anything to tell us?", 500 characters at most) with its Send; Enter sends, as in the chat. Then "Thanks!" for a moment, and the corner is empty again.
- When it asks (`shouldAskRating`, `RATING_RULES` of `lib/session-rating.ts`, kept on the device in `pbgo:session-rating`): the first game of each game this device finishes, never twice within 4 days whatever the games, the same game again after 7 days at the earliest (whether it was answered or not), never again for a game left unanswered twice, and never again at all after three questions in a row left unanswered. A spectator is never asked, nor is a page that does not report (the previews, the docs, a site with no PostHog).
- Where the answer goes: the PostHog survey "End of game: session rating" (`docs/analytics.md`, "The rating of a game").

## The game's look

- The card takes the game's surface and ink from `UI_THEME.gameOver`, over the defaults of its skin: the colour of the middle of its table (`--surface`) made darker with black, so the card is of the table and still the darkest thing on the screen. The accent of the theme colours the crown, the title of a win and the rewards.
- Every box inside it (the steps, the rows, the rewards, the switch) is a tint of the card's own ink, so any surface a game picks works, light or dark.
- The type and the corners are not the game's: `brand-type` (`packages/ui/src/styles/platform.css`) gives the card, the "Results" button, the rating and the rematch request the platform's Geist, its weights, its line-heights and its smoothed corners, without its colours. The initials in the pictures and the lines a game draws itself (`renderDetail`, `history`) are in Geist too, since the font variables of the game are set to it inside the card. The corners of the card are 2rem.
- The crown is the host icon of the skin, or the crown of the table (`TurnCrown` of `@pbgo/ui/game`, still): no glow around it. The faint pattern behind the card is the skin's.
- A game never restyles the card. What it asks for is a field of `UI_THEME`, and what it adds is `renderDetail`, for score lines that are more than chips, its `history`, and the ranks and names it gives its players and teams.

## Rules

- On a screen too low for the card, the body scrolls inside it and the head and the buttons stay.
- Under reduced motion the card and the veil only fade in, and the pill of the switch does not travel.
- Every word is English until the language pass. The names, the score lines and the lines of the history are what the players and the game wrote.

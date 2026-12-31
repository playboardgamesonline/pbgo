---
name: platform-news
description: "[PLATFORM agent] Write a news of the hub (a visual article: text, screenshots, a crafted cover, sometimes a clip, buttons to the games it names) as a draft in the platform's Sanity project, in English and French first, then every language after the owner's ok. Covers the angle, the structure, the cover, the screenshots and mock-ups, the Studio fields, the preview and the publication. Use when the owner asks for a news, an article or an announcement of a launch, a game or a feature."
---

# Write a news

A news tells players something that happened on the platform, with pictures. It lives in the platform's Sanity project (`article`, "News" in the Studio: `docs/platform-sanity.md`), is read at `/news/<slug>` in every language, three of them on About and the latest on a member's home. Read `platform-voice` first: everything there applies.

## 1. The angle

Answer, in one sentence each, before writing:
- What is the news for a player? ("Every game opens on your phone.")
- Why would they be glad? ("You can play from the sofa or on a train.")
- What do they do now? (open a game, invite friends, try the new mode).

The news is that, said warmly, with what a player needs to enjoy it. Not the history of the work, not how it was built, not each step. If a paragraph does not serve the angle, cut it. Aim for three to five short paragraphs.

## 2. The structure

- **Cover** (on top of the page, above the title): see 3.
- **Title**: what happened, the big news first, with a wink at board games: a pun of the table, the dice, the turn ("Play Board Games Online" on a line, then "Les dés sont jetés !"; a line break in the title is kept on the page). The details (the 9 games) go in the sections.
- **Excerpt**: a short preview of the whole news under the title: it says hello ("Hi there!"), never in anyone's name, then tells the news itself with a pinch of fun. Two lines on a desktop (the page gives it `max-w-5xl`): cut words until it fits. It is the card's text on About and the home.
- **Sections** (`newsText`, `newsMedia`, `newsGames`), in reading order: a greeting and the angle first, then one picture per idea, right after the paragraph it shows, the games as buttons where they are named, a sign-off last.
- **Games** (the foot of the page): every game the news is about, for the buttons at the end, centred like the close.
- Numbers are written in digits ("9 jeux", "3 façons de jouer"), never in words.
- Pictures have no caption.
- Nothing is centred but the close: the page is as wide as its head, each section a text beside its visuals. Every news ends the same way: its last `## heading` section (two or three lines, such as what comes next, with at most one picture under it) and the sign-off, which the page draws centred, narrow and plain (`closeStart`). A title may hold a line break. The title, the day and the summary (an intro that tells the news itself, two lines on a desktop) come first, then the cover, then a short thick line. A section may hold a contact card (`newsContact` after its text, beside it like a picture): a question and a "Write a message" button that opens the form in a window.
- A news that lists several features gives each one its section: a text that opens with a heading (`## Ton compte`, then the paragraph), followed by its picture. The page sets the text beside the picture, on the left the first time, then on the right, in turn (a text and the picture that follows it, unless the picture is a phone). The games named go beside the text that names them, as tiles (three to a line; a long row of games, more than six, takes the wider share of its section as small blocks, so that it stays low). Headings are short, warm and a little playful ("9 jeux déjà sortis de la boîte", "9 jeux tout juste sortis de la boîte", "Retrouve tes amis et jouez ensemble"), never a bare label, and always on two lines: the line right under `## …` (no blank line) goes on with the heading. Two clauses are joined by "et" or a comma, never "/" or "&".

## 3. The cover

The cover is the face of the news on About, the home and the share card. It is **never a raw screenshot of a game**. It is crafted:
- the platform's black, the game's or the platform's own art (official assets only: the game's logo, background, box art from its catalog entry), and the subject framed: a phone in a device frame, a montage of a few boards, the home of the hub, the logo of a new game on its own background;
- 16:9 at least 1600 px wide, nothing important near the edges (cards crop it);
- no text baked into it but an official logo;
- a clip (`coverVideo`) only when motion is the point (a new game being played), short, silent, looping.

## 4. Pictures

A news is not illustrated with plain screenshots. Its pictures are made to be looked at, of two kinds:
- **A shot of a game**: a real table, at a moment worth seeing (a full hand, a trick on the table, the chilis piling up: a `GAME.debug` scenario of `/<slug>/preview/play` picks it). It is the **whole screen of the game, never cut**: the board and the interface around it (the turn, the players, the chat) as a player sees them. Never crop into the interface to zoom on the table.
- **The platform's interface, as a concept**: the interface will change, the idea stays, so a feature is never shown as its page, exactly. Take its blocks one by one, each whole with its own corners, with no background (an element screenshot with `omitBackground`, the page's and the card's background set transparent), and compose them as a **cut-out**: a transparent PNG of pieces that overlap, at different sizes (what matters larger), turned a few degrees, the whole lit just enough to stand off the site's black (a soft shadow under each piece, a faint light ring and glow). For a profile: the name, the bio, the favourite games, the figures, scattered and overlapping; for the history: two or three games and the ranks card; for the friends: the group and the top of the social panel (its three tabs, people, messages, requests) with a few friends; for the play modes: the switch large, with a few picked games and the Play button. `frame: "free"` draws it as it is. **Never** a background of our own behind them: no gradient, no colour wash, no blur.
- **Several games' tables**: three or four whole screens with different tables (colours, felts), fanned and overlapping, as a cut-out too.

And for both:
- Take them on the real site (`pnpm dev`, Playwright, `deviceScaleFactor: 1.5` or more), with the cookie banner dismissed and the development badges hidden.
- **Few pictures**: one per idea, and only the features the news is about. Do not pile up interface: the owner reviews which features a news shows, so ask before adding a feature they did not name.
- One picture, one idea, with a short caption that says what to look at, not what the picture is ("Your games, your friends, one button.").
- `frame: "phone"` for a portrait phone screen, `free` for a cut-out (a transparent PNG with no frame), `wide` for the rest.
- Pages of a member are shown with a made-up account (the demo account of development, `/auth/demo`, with a believable name, bio and friends; swap the demo texts in the page before the shot). Never a real member's name, picture or history.
- Hide what would mislead: zero counters of a local database, features that do not exist yet (tournaments), a button greyed for a reason the picture does not explain.
- **Localised**: a picture is taken in each language of the news, the site in that language (a hub page under its prefix, `/fr/…`; a member's page or a board with the `pbgo-locale` cookie set to the language), and placed in that language's row of the picture (`cover` and `newsMedia.image` are translated). A language with no picture of its own shows the English one, so English is always taken.
- **Mock-ups keep real dimensions.** A phone is an ordinary current smartphone (an iPhone 15 or 16: a screen of 19.5:9, its titanium band, its buttons, the Dynamic Island on the camera side), the screenshot taken at that phone's own viewport so nothing is stretched or squeezed. Never an odd or invented device, a bare screen or a generic rounded box.

## 5. The games of a news

Every game named gets a button to its page (`newsGames`, and the foot of the page for the rest). The button is a small block: the game's cover at the left, in its own 4:3 shape, its name at its right and "Discover" under the name. Three in a row from `sm`, one per row on a phone. Keep them small: they lead to the game, they are not pictures of the news.

## 6. Writing it in Sanity

- The drafts are written with the write token of the platform's project (`SANITY_API_WRITE_TOKEN_PLATFORM`, in `apps/web/.env.local` from the vault): pictures uploaded as assets, the document created as `drafts.news-<yyyy-mm-dd>-<topic>`, translated fields as rows `{ _key: <lang>, language, value }`.
- `publishedAt` is the day of what it tells, not the day it is written.
- The slug comes from the English title.
- Look at it before showing it: the page reads drafts only with a token, so preview locally (point `readArticles` at the drafts for the session, restore the file before any commit), take a full-page screenshot of the French page and attach it.

## 7. The owner, then every language

Show the French text and the full-page preview, with what you chose and what you are unsure of. On the owner's ok: translate into the other languages of `PLATFORM_LANGUAGES`, then publish (only on their yes). A news about a game that is not live waits until the game is live.

## Checklist

- [ ] Every sentence passes the four tests of `platform-voice` ("Write like a professional"): it says something, literally, the way a person would, in the right dose.
- [ ] The close is a heading and one short line (never a paragraph of three lines), then the games if any, with no count of them in the words.
- [ ] The angle is one sentence a player would repeat; nothing in the text a player would not care about.
- [ ] The cover is crafted, not a raw game screenshot, and sits above the title.
- [ ] Every picture is a whole game screen or a clean shot of the interface it is about, few of them; captions say what to look at.
- [ ] Mock-ups keep a real device's dimensions; nothing stretched.
- [ ] Every game named has a link or a button; counts are checked.
- [ ] No back office, no code words, nothing that does not exist yet.
- [ ] French shown to the owner; other languages and publication after their ok.

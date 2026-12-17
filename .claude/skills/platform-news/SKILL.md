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
- **Title**: what happened, plainly, with the number or the name that matters ("C'est ouvert : 9 jeux de société à jouer entre amis").
- **Excerpt**: one or two sentences, the angle and the gladness. It is the card's text on About and the home.
- **Sections** (`newsText`, `newsMedia`, `newsGames`), in reading order: a greeting and the angle first, then one picture per idea, right after the paragraph it shows, the games as buttons where they are named, a sign-off last.
- **Games** (the foot of the page): every game the news is about, for the buttons at the end.
- Bold a feature's name at the start of its paragraph when a news lists several (`**Ton espace.** …`).

## 3. The cover

The cover is the face of the news on About, the home and the share card. It is **never a raw screenshot of a game**. It is crafted:
- the platform's black, the game's or the platform's own art (official assets only: the game's logo, background, box art from its catalog entry), and the subject framed: a phone in a device frame, a montage of a few boards, the home of the hub, the logo of a new game on its own background;
- 16:9 at least 1600 px wide, nothing important near the edges (cards crop it);
- no text baked into it but an official logo;
- a clip (`coverVideo`) only when motion is the point (a new game being played), short, silent, looping.

## 4. Pictures

A news is not illustrated with plain screenshots. Its pictures are made to be looked at, of two kinds:
- **A shot of a game**: a real table, at a moment worth seeing (a full hand, a trick on the table, the chilis piling up: a `GAME.debug` scenario of `/<slug>/preview/play` picks it). It is the **whole screen of the game, never cut**: the board and the interface around it (the turn, the players, the chat) as a player sees them. Never crop into the interface to zoom on the table.
- **A shot of the platform's interface**, when the news is about a feature: a clean, well-framed picture of the part that matters (a panel, a card, a page), large and sharp, its context readable, never a sliver of a page. Several panels of the same kind can sit side by side on the platform's black, each whole, with their own corners.

And for both:
- Take them on the real site (`pnpm dev`, Playwright, `deviceScaleFactor: 1.5` or more), with the cookie banner dismissed and the development badges hidden.
- **Few pictures**: one per idea, and only the features the news is about. Do not pile up interface: the owner reviews which features a news shows, so ask before adding a feature they did not name.
- One picture, one idea, with a short caption that says what to look at, not what the picture is ("Your games, your friends, one button.").
- `frame: "phone"` for a portrait phone screen, `wide` for the rest.
- Pages of a member are shown with a made-up account (the demo account of development, `/auth/demo`, with a believable name, bio and friends; swap the demo texts in the page before the shot). Never a real member's name, picture or history.
- Hide what would mislead: zero counters of a local database, features that do not exist yet (tournaments), a button greyed for a reason the picture does not explain.
- **Localised**: a picture is taken in each language of the news, the site in that language (a hub page under its prefix, `/fr/…`; a member's page or a board with the `pbgo-locale` cookie set to the language), and placed in that language's row of the picture (`cover` and `newsMedia.image` are translated). A language with no picture of its own shows the English one, so English is always taken.
- **Mock-ups keep real dimensions.** A phone is an ordinary current smartphone (an iPhone 15 or 16: a screen of 19.5:9, its titanium band, its buttons, the Dynamic Island on the camera side), the screenshot taken at that phone's own viewport so nothing is stretched or squeezed. Never an odd or invented device, a bare screen or a generic rounded box.

## 5. The games of a news

Every game named gets a button to its page (`newsGames`, and the foot of the page for the rest). The button is a small block: the game's cover at the left, its name at its right and "Discover" under the name. Three in a row from `sm`, one per row on a phone. Keep them small: they lead to the game, they are not pictures of the news.

## 6. Writing it in Sanity

- The drafts are written with the write token of the platform's project (`SANITY_API_WRITE_TOKEN_PLATFORM`, in `apps/web/.env.local` from the vault): pictures uploaded as assets, the document created as `drafts.news-<yyyy-mm-dd>-<topic>`, translated fields as rows `{ _key: <lang>, language, value }`.
- `publishedAt` is the day of what it tells, not the day it is written.
- The slug comes from the English title.
- Look at it before showing it: the page reads drafts only with a token, so preview locally (point `readArticles` at the drafts for the session, restore the file before any commit), take a full-page screenshot of the French page and attach it.

## 7. The owner, then every language

Show the French text and the full-page preview, with what you chose and what you are unsure of. On the owner's ok: translate into the other languages of `PLATFORM_LANGUAGES`, then publish (only on their yes). A news about a game that is not live waits until the game is live.

## Checklist

- [ ] The angle is one sentence a player would repeat; nothing in the text a player would not care about.
- [ ] The cover is crafted, not a raw game screenshot, and sits above the title.
- [ ] Every picture is a whole game screen or a clean shot of the interface it is about, few of them; captions say what to look at.
- [ ] Mock-ups keep a real device's dimensions; nothing stretched.
- [ ] Every game named has a link or a button; counts are checked.
- [ ] No back office, no code words, nothing that does not exist yet.
- [ ] French shown to the owner; other languages and publication after their ok.

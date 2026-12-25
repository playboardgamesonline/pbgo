---
name: platform-changelog
description: "[PLATFORM agent] Write a day of the hub's changelog (/changelog, About's timeline): one paragraph with a greeting, two or three plain sentences on what a player can see or feel, and a sign-off, as a draft changelogEntry in the platform's Sanity project, French shown to the owner before it is published. Use when the owner asks for the changelog of a day or of a release."
---

# Write the changelog of a day

The changelog is a quiet chronology of what changed for players, one entry a day (`changelogEntry` of the platform's Sanity project: a date and translated `hello`, `text`, `bye`, read as one paragraph; `docs/platform-sanity.md`). Read `platform-voice` first.

## What goes in

1. List what was merged that day (the commits of `main` for the day, Paris time).
2. Keep only what a player sees or feels: a new game, a new way to play, something smoother, a page in their language. Ask of each: does a player care?
3. Group them into two or three sentences, said generally. **Never name a game** in the changelog (a game's arrival is a news), and never say a feature is "in game X" when it is in every game.
4. Drop: the back office, tiny fixes, details (a badge, the cookie banner), internal work, anything that sounds like a commit message. Security only now and then, when a player would want to know.

## The shape

One paragraph, no title, no list, no picture: a greeting ("Hello!", "Salut !"), two or three plain sentences, a sign-off ("Have fun at the table.", "Bonnes parties !"). Vary the greeting and the sign-off from one day to the next. No filler ("today was all about feel").

## Then

Write it as a draft (`drafts.changelog-<yyyy-mm-dd>`), English and French, show the French to the owner, translate into the other languages after their ok, publish only on their yes. About's three latest entries are the head of the same list, word for word.

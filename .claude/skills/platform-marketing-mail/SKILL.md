---
name: platform-marketing-mail
description: "[PLATFORM agent] Write a marketing e-mail of the platform (the newsletter, a game's launch, a recap of news) for Loops: who may receive it (consent), the one message, the subject and preview, the body in the site's dark frame, the call to action, a draft shown to the owner and sent only on their explicit yes. Use when the owner asks for a newsletter, a launch e-mail or any e-mail to many players."
---

# Write a marketing e-mail

The platform's e-mails go through Loops (`docs/accounts.md`, "The e-mails" and "The newsletter"; the Loops skills for its API and its LMX markup). A marketing e-mail goes to many people: it is the most public thing the platform writes. Read `platform-voice` first.

## Who receives it

- Only people who agreed: the newsletter list (`marketing_consents`, the newsletter's list of Loops) or, for a game's launch, those who pressed "Notify me when it's live" for that game (`game_alerts` for members, Loops' "Game launches" list for guests). Never the whole member list, never addresses gathered elsewhere.
- Every e-mail has Loops' unsubscribe link. Check `loops-email-sending-best-practices` before a first send to a new list.

## The message

- **One message** per e-mail, the angle of a news: what is new for the reader, and why they will be glad. If there are three things, it is a recap with three short blocks, each with its link.
- **Subject**: short (under 50 characters), plain, the news itself ("Pili Pili is out 🌶️"), no clickbait, no capitals. **Preview text**: the second sentence, not a repeat.
- **Body**: a greeting, two or three short paragraphs, one picture at most (the news's crafted cover), one clear button (to the game's page or the news), a sign-off from oré. Written for a phone first.
- In the reader's language when Loops knows it, else English.

## Then

Write it as a draft in Loops (a campaign, not sent) or as text in the thread, show it to the owner with its subject, preview, list and size of the list, and send only on their explicit yes, for that e-mail. A send cannot be undone.

---
name: platform-marketing-mail
description: "[PLATFORM agent] Write a marketing e-mail of the platform (the newsletter, a game's launch, a recap of news, holiday wishes) for Loops: who may receive it, the idea, the cheerful tone and its right dose, a branded visual and title, the structure, one version per language in one campaign, one unsubscribe link in the reader's language, the previews, the owner's yes and the checks after the send. Use when the owner asks for a newsletter, a launch e-mail, wishes or any e-mail to many players."
---

# Write a marketing e-mail

A marketing e-mail is the platform dropping by to say something nice. It goes to many people and a send cannot be undone: it is the most public thing the platform writes. Read `platform-voice` first; this skill says what an e-mail adds to it. The platform's e-mails go through Loops (`docs/accounts.md`, "The e-mails" and "The newsletter"; the skills `loops-api` and `loops-lmx` for its API and its markup).

## 1. Who receives it

- Only people who agreed: the list "Newsletter" (`marketing_consents`) or, for a game's launch, those who pressed "Notify me when it's live" for that game (`game_alerts` for members, the list "Game launches" for guests). Never addresses gathered elsewhere.
- Every member at once is not a list: the Privacy Policy promises the newsletter only to those who agree. If the owner asks for it, say so with the two numbers (who agreed, who did not) and let them decide, for that e-mail alone.
- Whoever unsubscribed gets nothing, whatever the list.
- Check `loops-email-sending-best-practices` before a first send to a new list.

## 2. The idea

One e-mail, one idea, said in a sentence a friend would say out loud: "Pili Pili is out", "have fun with your friends over the holidays". Then what the reader feels (they are part of something, they want to play tonight) and the one thing they do next (the button). Three things to tell make a recap: three short blocks, each with its picture and its link.

## 3. The tone: cheerful, in the right dose

More playful than a news: an e-mail is a friend who is happy to write to you. **What we wish the community, always, is to have fun**, together.

- **Speak to people, about people**: friends, laughs, rematches, the evening ahead. Say what they will live, not what the platform allows.
- **Invite, don't explain**: a verb that brings people together ("get together", "share", "take your revenge"), never a feature's argument ("a link is all you need").
- **Images of the table**: dice that land on the right side, one last game that is never the last, a bluff that works. One or two per e-mail, concrete.
- **Rich, not long**: each paragraph brings something of its own (the thanks, the wish, the invitation). A paragraph that could be in anybody's e-mail goes.

The dose:

- One exclamation mark per paragraph at the most, and one paragraph without any.
- Two emojis in the whole e-mail: one in the subject and the title, one in the text.
- One wink per paragraph, no pun that has to be explained.
- No superlative, no urgency ("last chance"), no capitals, no false closeness ("we missed you").
- Read it out loud. If a friend would smile, it is right; if it sounds like a shop, take away; if it sounds like a notice, add life.

An example the owner corrected (the wishes of Christmas 2026):

| | |
| --- | --- |
| Too flat | « On te souhaite de belles fêtes et de bonnes parties autour de la table. Et si tes amis sont loin ce soir, un lien suffit pour jouer ensemble. » |
| Too much | « WAOUH, c'est Noël !!! 🎉🎁🎄 Prépare-toi à vivre l'expérience de jeu la plus folle de l'année !!! » |
| Right | « Pour les fêtes, on te souhaite surtout de bien t'amuser : des fous rires, des revanches et des dés qui tombent du bon côté 🎲 Et si tes amis sont loin en cette période de fêtes, rassemblez-vous et partagez de belles parties ! » |

## 4. The structure

1. **Subject**: under 50 characters, the idea itself, one emoji at the most ("Pili Pili est sorti 🌶️"). No clickbait. **Preview text**: the second sentence, never the subject again.
2. **Logo**, small, at the top left.
3. **Visual**, the width of the e-mail (section 5).
4. **Title**: the idea in two to six words, in the lettering of the home, drawn in the visual (section 5). It is the picture's `alt` too, for a reader whose mail app hides pictures, and it is not written a second time under it.
5. **Greeting**: « Salut ! », "Hi!".
6. **Text**: two to four paragraphs of one or two sentences: a thank you or the news, what it changes or what we wish, the invitation.
7. **One button**, a verb and the friends or the game in it ("Play with your friends", "Discover Pili Pili"), to the page that keeps the promise.
8. **Sign-off**: a last cheerful line, then `oré ˖ ࣪⊹)`, written exactly so.
9. **Foot**, small and grey: why the reader gets it (true for this list: "you have an account" is not "you subscribed"), **one** unsubscribe link, the postal address.

Leave air: 8 to 12px above and below each paragraph, 20px before the foot. Written for a phone first.

## 5. The visual

Every marketing e-mail has one, made for it, and **it must be recognised as ours at a glance**, before a word is read. A pretty picture that any site could send is not enough (the owner turned down a first Christmas tree, green on green felt, for that reason).

- **The title in the brand's lettering**: Geist at 720, tracking -0.048em, in white, with the pieces of the home's title in place of its letters "o" (the engraved coin, the red heart, the ivory die) and the two navy cards after a word. The real ones (`display-title`, `title-piece` and `title-cards` of `packages/ui/src/styles/platform.css`): put the title's markup in a page of the site with Playwright and take the picture, never redraw them. Leave a gap between a word and the cards.
- **The brand's black** (`#060606`) as the ground, and the colours of the pieces for the rest: ivory, gold, the heart's red, the cards' navy. The occasion comes from the objects (a star, Santa hats, snow), not from another palette.
- **A scene of the table** under the title: dice, meeples, cards, rendered in three.js, or the news's crafted cover. Christmas 2026: a tree of dice with a star, meeples in Santa hats.
- One picture per language, since it holds the title, each in its language's section. Check that the letters of every language are drawn in Geist (Cyrillic) and that no word is cut in two.
- About 10:9, 1440px wide, a JPEG under 200 KB, nothing cropped at the edges, readable at 300px wide.
- Official assets only when a game is shown, never a raw screenshot. A generic piece is drawn, not taken from a game.
- Uploaded to Loops (`/v1/uploads`): Loops refuses other hosts.

## 6. The languages

The reader gets **one** language, the one of their account (`user_metadata.pbgo_locale`), from the subject to the unsubscribe link; English when we don't know it. Count the languages of the recipients first and write each one of them.

- French first, for the owner. The others are written, not translated word for word: the wink that works in that language. French says "tu".
- One campaign holds them all: a contact property names the language, another holds the subject (`subject: "{contact.mailSubject}"` with an English fallback), and the body has one `<Section if="{contact.<property>}" ifOperation="equal" ifValue="fr">` per language. Every contact needs a value that has its section, or they get an empty e-mail.
- **The unsubscribe link is in the same section, in the same language** (`<Link href="{system.unsubscribe_link}">`). Loops insists on a link in the footer too and a footer cannot read a contact property, so the footer "Membres" keeps its own in a section shown for mailing lists only. It is for a campaign sent with an audience filter. For a campaign sent to a list, look at the preview: there must be one link, not two.
- Never several languages side by side for one reader.

## 7. In Loops

- A draft campaign, never sent by us: Loops' API makes, edits and previews a campaign but cannot send it, so the owner presses the button in the dashboard. Set the audience and the time on the draft, and give them its link.
- The frame is the site's (`emails/loops/*.lmx`: the same `<Style>`, logo, button and greys). From `Play Board Games Online`, `no-reply`, reply to `hey@playboardgamesonline.app`.
- The members put in Loops for one e-mail are not put on the newsletter's list, and leave Loops after it, except those who unsubscribed.
- Open and click tracking stay off (`docs/legal.md`): `notrack="true"` on the links, and the setting of the dashboard for the opens.

## 8. Before the send

1. Run Loops' checks (`/guardian`), then send yourself a preview **in each language** and read what arrived: the subject, the title and the unsubscribe link in the same language, one link and only one.
2. Look at the e-mail as a picture, on a desktop (600px) and on a phone (390px).
3. Test the unsubscribe link on a real send to an address of ours.
4. Show the owner the French text, the picture, the number of recipients per language, the day and the time. **Send only on their explicit yes, for that e-mail.**
5. After the send, read the campaign's figures (sent, bounced, unsubscribed) and tell them.

## Checklist

- [ ] The recipients agreed, or the owner decided for this e-mail knowing who did not.
- [ ] One idea, one button; the reader is wished some fun.
- [ ] Read out loud: a friend, not a shop, not a notice. The dose is respected.
- [ ] A visual made for it, recognised as ours at a glance: the home's lettering and pieces, the brand's black and colours, one per language, sharp on a phone.
- [ ] One language per reader, down to the unsubscribe link, which is there once.
- [ ] Signed `oré ˖ ࣪⊹)`; the reason at the foot is true.
- [ ] Previews read in every language; the unsubscribe link tested; the owner said yes.

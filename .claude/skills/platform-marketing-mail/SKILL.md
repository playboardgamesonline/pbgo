---
name: platform-marketing-mail
description: "[PLATFORM agent] Write a marketing e-mail of the platform (the newsletter, a game's launch, a recap of news, holiday wishes) for Loops: who may receive it, the idea, the cheerful tone and its right dose, a branded 3D visual with no text in it, the structure and the layout (sizes, greys, spaces, button, card), one version per language in one campaign, one unsubscribe link in the reader's language, the previews, the owner's yes and the checks after the send. Use when the owner asks for a newsletter, a launch e-mail, wishes or any e-mail to many players."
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

More playful than a news: an e-mail is a friend who is happy to write to you. **The wish for the community, always, is to have fun**, together.

- **Speak to people, about people**: friends, laughs, rematches, the evening ahead. Say what they will live, not what the platform allows.
- **Invite, don't explain**: a verb that brings people together ("get together", "share", "take your revenge"), never a feature's argument ("a link is all you need").
- **Images of the table**: dice that land on the right side, one last game that is never the last, a bluff that works. One or two per e-mail, concrete.
- **No "we"**: one person is behind the platform, so no "we", « nous » or « on ». Turn the sentence to the reader or to the thing (« Pour ces fêtes, un seul souhait : que tu t'amuses ! »).
- **No pathos**: a thank you is « Merci d'être là ! », never « ça nous touche vraiment ».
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
| Right | « Pour ces fêtes, un seul souhait : que tu t'amuses ! Des fous rires, des revanches et des dés qui tombent du bon côté 🎲 Et si tes amis sont loin en cette période de fêtes, rassemblez-vous et partagez de belles parties ! » |

## 4. The structure

An e-mail that holds three sentences and a button looks poor. It has two parts, the message and something to do with it, in this order:

1. **Subject**: under 50 characters, the idea itself, one emoji at the most ("Pili Pili est sorti 🌶️"). No clickbait. **Preview text**: the second sentence, never the subject again; none when it cannot be written in the reader's language.
2. **Logo**, small, at the top left.
3. **Visual**, the width of the e-mail (section 5).
4. **Title**: warm, simple and classic, one sentence that everybody understands at once. For wishes, the wish itself, made a little richer (« Joyeux Noël à toi et à toute ta tablée ! 🎄 », "Merry Christmas to you and everyone at your table! 🎄": « tablée » takes in everybody one plays with, where "friends" leaves some out). The owner turned down "Merry Christmas" alone (poor), « Joyeux Noël, et que la partie commence ! » (flat) and a play on words of games (« Cartes sur table, dés sur le sapin »): no pun, no technical wink. Each language has its own idiom. It is text, under the picture and never drawn in it: it stays sharp, it is read when pictures are hidden, and one picture serves every language.
5. **Lead**: the greeting (« Salut ! », "Hi!") and the first idea, larger and lighter than the rest.
6. **Text**: one or two paragraphs of one or two sentences: the wish or what the news changes, then the invitation.
7. **One button**, said by the reader, a verb and the friends or the game in it ("Play with my friends", "Discover Pili Pili"), to the page that keeps the promise.
8. **The card**: what makes the e-mail worth opening. 2 or 3 rows under a short, cheerful heading that ends with "!" (« 3 jeux pour les fêtes ! »), each with the game's cover at its left (not its logo), which links to its page, its name, its players and its duration, then what one really does in it, in one or two very short sentences with its twist (« Réussis le feu d'artifice en équipe, sans voir tes propres cartes »): and under it a visible, underlined link of its own, « Jouer à Skyjo → » (the cover and the name lead there too, but nobody sees it); a text much taller than its cover was turned down, never a vague line on the kind of evening. The facts are read in the catalog, never from memory; the games are live ones, and differ (one for many, one to win together, one to betray).
9. **Sign-off**: a last cheerful line, then `oré ˖ ࣪⊹), Play Board Games Online`, written exactly so in every language: always the owner's name, then the platform's.
10. **Foot**, under a hairline, small and grey: why the reader gets it (true for this list: "you have an account" is not "you subscribed"), **one** unsubscribe link, the postal address.

### The layout

Everything is aligned to the left, on one column. Each level has its own size and its own grey, so that the e-mail is understood by skimming the title, the button and the card. In the units of LMX:

| Element | Size / line height | Colour | Space above / below |
| --- | --- | --- | --- |
| Visual | full width, `borderRadius` 16 | | 8 / 36 |
| Title (`H1`, bold) | 32 / 118 %, one or two lines | `#fafafa` | 0 / 16 |
| Lead | 18 / 155 % | `#d4d4d4` | 0 / 20 |
| Text | 16 / 160 % | `#a1a1a1` | 0 / 16, the last one 0 |
| Button | 56px high | white | **32 / 48** |
| Heading of the card (`H2`, bold) | 20 / 130 % | `#fafafa` | 0 / 16 |
| Card (a nested `<Section>`) | `blockBorderRadius` 16, border 1 `#262626` | `#141414` | |
| Row of the card (`<Columns>` 30 / 70, gap 16, middle, not stacked on a phone) | cover 140px wide, small, the text close to it (196px in 44 / 56 was too big, with the text too far to the right); the text no taller than the cover on a desktop; name 16 / 140 %; the players and the duration as one picture 128px wide, with the site's icons (two people, an hourglass: "2–8", "30 min") and the words in its `alt`; sentence 14 / 150 %, 70 characters at the most | name `#fafafa` in bold, figures `#d4d4d4`, sentence `#a1a1a1` | 16 all round, a `#262626` divider between rows |
| Sign-off, then the name | 16 / 160 % | `#a1a1a1`, then `#fafafa` | 40 / 4, then 40 |
| Foot | 12 / 170 % | `#737373` | a divider, then 24 |

- **Space says what goes together**: 16 to 20px inside a group, 32 to 48px between two groups. The button has the most air of all, and more under it than above: it closes the message, the card opens another part.
- **The button** looks like the site's: a white pill of 56px, corner 16, Geist at 600 in 18px, the play icon at its left. A Loops button has no icon, so it is a picture (3x, transparent, its words as `alt`), one per language, no wider than 290px, which fits a phone. One white button in the e-mail, never two: the card's links are text.
- **The covers** are the games' own, from the catalog, whole (4:3, never cropped), 640 x 480 with their corners rounded on the card's `#141414`.
- **Figures are written as figures**: "3 games", « 3 jeux », never the word.
- **Dark mode**: a black e-mail is not black everywhere. The Gmail app on an iPhone in its dark theme inverts everything, so our black card turns light grey and its white text dark (seen on the owner's phone, Christmas 2026), and so do the Outlook apps of Windows; Outlook on a phone can darken light text. Apple Mail, Gmail on the web and Gmail on Android leave a dark e-mail as it is. Pictures are never inverted. Loops writes `color-scheme: light` in the page and its editor has no dark setting, and Gmail reads neither, so LMX cannot prevent it. So the e-mail must also be good inverted: every picture (logo, button, pictos, covers) is looked at on `#f5f5f5` as well as on `#0c0c0c`, with no light pictogram on a transparent or a `#141414` ground, and the owner is told before the send. The one known way to keep the black is an MJML upload with the `linear-gradient` and `mix-blend-mode` wrappers (hteumeuleu.com, "Fixing Gmail's dark mode issues with CSS Blend Modes"): white text only, not tried here yet, to be tested on a real iPhone first.
- No text under 16px but the foot's; no centred paragraph; no line that ends alone on a word (a no-break space holds it, and in French the one before `!`, `?` and `:`). LMX does not read `&nbsp;`: write the character itself.

## 5. The visual

Every marketing e-mail has one, made for it, and **it must be recognised as ours at a glance** and look professional. For Christmas 2026 the owner turned down a green felt, meeples in Santa hats, a title drawn in the picture and a lone object in a studio, and chose a scene: a fir hung with dice, a yellow star on top, outdoors in the snow under a starry night, with the things of a game table at its foot.

- **A scene, with one subject**: a place, a time of day and one strong object of the table in the middle of it, large (at least two thirds of the height). The occasion comes from the place and the light (snow, a string of lights, the night), not from hats, characters or clip-art.
- **Our black and our colours**: the night fades into the brand's black (`#060606`), and the object wears the colours of the home's pieces: blue, red, white, black, green, silver and gold. Gold is an accent (one die, a detail), light and satin, never a dull yellow.
- **Real 3D, rendered with a path tracer** (Blender's Cycles, which runs with no window through the `bpy` package): rounded edges, carved pips, a warm light on the subject against a cold one around it.
- **No title and no sentence in it**, so one picture serves every language. The PBGO logo may stand in the scene as an object of it: white on a black tile with round corners, sunk in the snow in the foreground at the left, the subject a little to the right (its letters alone, in black, were tried and turned down). The tile is the site's favicon (`apps/web/public/favicon.ico`) with a little less margin: the letters are 77 % of its height, in its middle (68 %, the favicon's own, was a little small), cut a little into it, and sunk in the snow until the foot of the last letters is in it too. In a snow scene, snow falls in front of everything (small sharp flakes, a few big and blurred) and a little of it has settled on the things. Nothing floats: every card, die and bag is pressed into the ground, with its shadow (zoom in on the feet of the objects before showing it). Leave air around the subject, sky and ground, and let the light of the scene shine (the star). Its `alt` describes the picture, in each language.
- **The objects of a real table**: playing cards with the 4 suits, draw bags tied with a cord, classic pawns (never meeples), tokens and coins, which are plain (a suit belongs on a card alone). No publisher's mark on any of them.
- **Show several compositions first** (3 or 4 that truly differ: the subject, the distance, the height of the camera), as small renders, then the owner's word, then the large one. Give them the `.blend` with it, and keep it with its script in the project's files.
- 2:1, 1200 x 600 at least, a JPEG under 200 KB, nothing cropped at the edges, readable at 300px wide.
- Official assets only when a game is shown, never a raw screenshot. A game's cover in the card is fine (the owner asked for it); any other art of a game in an e-mail to everybody needs the owner's word.
- Uploaded to Loops (`/v1/uploads`): Loops refuses other hosts.

## 6. The languages

The reader gets **one** language, the one of their account (`user_metadata.pbgo_locale`), from the subject to the unsubscribe link; English when we don't know it. Count the languages of the recipients first and write each one of them.

- French first, for the owner. The others are written, not translated word for word: the wink that works in that language. French says "tu".
- One campaign holds them all: a contact property names the language, another holds the subject (`subject: "{contact.mailSubject}"` with an English fallback), and the body has one `<Section if="{contact.<property>}" ifOperation="equal" ifValue="fr">` per language. Every contact needs a value that has its section, or they get an empty e-mail.
- **The unsubscribe link is in the same section, in the same language** (`<Link href="{system.unsubscribe_link}">`). Loops insists on a link in the footer too and a footer cannot read a contact property, so the footer "Membres" keeps its own in a section shown for mailing lists only. It is for a campaign sent with an audience filter. For a campaign sent to a list, look at the preview: there must be one link, not two.
- Never several languages side by side for one reader.

## 7. In Loops

- A draft campaign, never sent by us: Loops' API makes, edits and previews a campaign but cannot send it, so the owner presses the button in the dashboard. Set the audience and the time on the draft, and give them its link.
- The frame is the site's (`emails/loops/*.lmx`: the same `<Style>`, logo, button and greys). From `Play Board Games Online`, `hey` (`hey@mail.playboardgamesonline.app`: Loops adds its one sending domain, and nobody writes to players from a `no-reply`), reply to `hey@playboardgamesonline.app`.
- The members put in Loops for one e-mail are not put on the newsletter's list, and leave Loops after it, except those who unsubscribed.
- Open and click tracking stay off (`docs/legal.md`): `notrack="true"` on the links, and the setting of the dashboard for the opens.

## 8. Before the send

1. Run Loops' checks (`/guardian`), then send yourself **one** preview in each language, once the e-mail is finished, and read what arrived: the subject, the title and the unsubscribe link in the same language, one link and only one. The owner receives them too: for the changes that follow, render the HTML of that preview locally with the new texts and pictures, and send nothing more.
2. Look at the e-mail as a picture, on a desktop (600px) and on a phone (390px).
3. Test the unsubscribe link on a real send to an address of ours: a second campaign that only that address receives, sent by the owner. The link of a preview is a fake one that Loops answers with a notice: say so to the owner before they press it. A campaign that was sent is locked: a second test is a new campaign.
4. Show the owner the French text, the picture, the number of recipients per language, the day and the time. **Send only on their explicit yes, for that e-mail.**
5. After the send, read the campaign's figures (sent, bounced, unsubscribed) and tell them.

## Checklist

- [ ] The recipients agreed, or the owner decided for this e-mail knowing who did not.
- [ ] One idea, one button; the reader is wished some fun.
- [ ] Read out loud: a friend, not a shop, not a notice. The dose is respected.
- [ ] No "we", no pathos.
- [ ] A visual made for it, recognised as ours at a glance: a scene in real 3D with one subject, the brand's black and colours, no text in it, sharp on a phone.
- [ ] The goal is attached before the campaign is scheduled (Loops locks it then, and only the dashboard makes one). For the members who came back: the contact property `cameBack` (true), set each day from `member_presence.seen_at` later than the send, for the 14 days of the window.
- [ ] Looked at inverted, the way Gmail on an iPhone shows it in its dark theme.
- [ ] The title is text; the sizes, the greys and the spaces are those of the table; the button has its air.
- [ ] The card has rows worth reading, their facts checked in the catalog, their links opened in each language.
- [ ] One language per reader, down to the unsubscribe link, which is there once.
- [ ] Signed `oré ˖ ࣪⊹), Play Board Games Online`; the reason at the foot is true.
- [ ] Previews read in every language; the unsubscribe link tested; the owner said yes.

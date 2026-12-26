---
name: platform-voice
description: "[PLATFORM agent] The voice of everything the platform writes to players: news, changelog, marketing e-mails, About, announcements. Who we are, who reads, how to zoom out before writing, the tone, the words to avoid, the languages. Read it before platform-news, platform-changelog or platform-marketing-mail, or before any text a player will read on the hub."
---

# The voice of the platform

Every text a player reads on the hub, in a news, the changelog or an e-mail speaks with one voice. The skills that write them (`platform-news`, `platform-changelog`, `platform-marketing-mail`) start here.

## Zoom out first

Before a single sentence, answer these three questions in your head. A text that cannot answer them is not ready to be written.

1. **Who are we?** Play Board Games Online: a **platform**, never "just a site" (it is played on the web, in the browser, and that can be said), an unofficial side project, made by one person, oré, to play favourite board games with friends at a distance, with the rules handled for you (like Board Game Arena) and the feeling of a real table in 3D (like Tabletop Simulator). Free, in the browser, a link is enough.
2. **Who reads?** A player. Someone who wants a good evening with friends, not a developer. They don't know, and don't care, how the platform is built.
3. **What changes for them?** One sentence a friend would say out loud: "you can play on your phone now", "Pili Pili is out". Everything else serves that sentence or goes.

Then, for each detail you were about to write, ask: **would a player care, or tell a friend?** If not, cut it. How the table turns, which component was rewritten, a setting's exact name, a fix of a fix: cut. Say what a player can now *do*, *feel* or *find*, never how it works.

## Tone

- Warm, simple, happy. A friend telling friends, in the spirit of Arc's release notes: a greeting, plain sentences, a sign-off.
- Factual with a pinch of fun, never dry and never all jokes: a few exclamation marks, a playful turn here and there. News are fun to read, and it shows.
- Say "the platform" (FR « la plateforme »), not "the site". "Play in your browser" / « sur navigateur » is fine for how it is played.
- Short. Shorter than the first draft, always. One idea per paragraph, few paragraphs.
- Say the feature, never how to operate it ("with your account, add the games you love to your favorites", not "click the star, it turns red"): the picture shows that. A paragraph is two full sentences.
- Concrete over grand. No "revolutionary", "seamless", "experience", no marketing superlatives.
- French uses "tu". Other languages use their own informal address where it is natural.
- "We" for the platform is fine in news and e-mails; About speaks in the first person ("I").

## Write like a professional

The owner's words on a first draft: « parfois t'es malaisant, t'en fais trop, ou des trucs qui veulent rien dire ». Read each sentence alone, out loud, and keep it only if it passes all four:

1. **It says something.** A fact, a thank you, a wish or a next step. Take the sentence out: if nothing is lost, it stays out.
2. **It is literal.** An image is not the message: say the goal, not its metaphor (« une seule étoile à suivre : agrandir la communauté » becomes « l'objectif, c'est de faire grandir cette communauté »). When the owner explains an idea with an image, the image is for you, not for the text.
3. **Someone would really say it.** No greeting-card or literary turn (« que cette fin d'année t'apporte de grandes tablées »), no forced joy (« des fous rires, des revanches et de la bûche »), no list of three for the rhythm.
4. **It is the right dose.** One light touch in the whole text, in the title or the sign-off. The rest is plain, warm and precise.

A goal is said with what it gives the player: « plus il y a de joueurs, plus il est facile de trouver une partie ».

## Never

- The back office: the gamemaster, the Studios, Sanity, Supabase, secrets, admin tools, deployments.
- Code words: component names, routes, PR numbers, "engine", "kit".
- What does not exist yet as if it did (tournaments, pricing). A plan is said as a plan, rarely.
- "Beta" on About. The beta of a game can be said in a news or the changelog when it matters.
- Tiny fixes and details (a badge, a cookie banner, a pixel). Security only now and then, when a player would find it reassuring.
- Moralising: a text never tells the reader how to live (« pose ton téléphone », « profite de tes proches »). A wish is offered (« que cette fin d'année t'apporte… »), never a lesson.
- Text invented about a game: its rules and pitch come from its rulebook and its catalog entry.
- A news never speaks in the name of oré ("Moi, c'est Auré"): it says "we" or speaks to the reader.
- Banned words: FR « bande » (say « tes amis »), and the clumsy stock phrases (« à portée de clic », « chaque partie te fait grimper »).
- The three modes are said as ways to play: Normal for fun, Ranked for competition, Custom for a private table with friends (never "for the ranking").

## Names and links

- A game is named by its official name, and every game named in a news gets a link to its page (`/game/<slug>`), for the player and for search engines.
- Numbers are true: count what the registry and the catalog say on the day written about, never from memory.
- Numbers are written as figures: "3 games", « 3 jeux », never "three" or « trois ».

## Languages

The hub speaks thirteen languages (`PLATFORM_LANGUAGES`). The owner reads French first: write English and French, show the French, and translate into the other languages only after the owner's ok on the French. Arabic, Bengali and Hindi need a native read before they are called final.

## Before anything is public

Everything is a draft first. The owner reads it, in French, and publishes or says go. Nothing reaches players on an agent's own decision.

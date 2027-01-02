# 3D visuals

Every 3D picture of the platform (an e-mail, a news, a cover, a piece of the site) is made in Blender in one style: the pieces of a game table, lacquered and a little rounded, at night, in our colours. The Christmas e-mail set it, and it is the picture to compare a new one with.

```specimen
visual-christmas
```

It is not for an empty state, which has a drawing ([Illustrations](10-illustrations.md)), nor for a game's page, which shows the game's own art.

## The look

- **Real objects, simple shapes.** Something one could hold: varnished wood, metal, velvet, card. Edges are round and catch the light. No clay, no glass, no cartoon outline.
- **Night.** The ground fades into a black sky with a breath of navy at the horizon, so that a picture sits on the black of the site and of the e-mails with no visible frame.
- **Warm against cold.** A warm key light from the left, moonlight from the right and from behind that draws the edges. One warm spot (a star, a string of lights) is where the eye goes.
- **A low camera, a long lens.** At the height of the pieces, never from above, but for ten-sided dice, whose numbers are read on top. The background is a little out of focus.
- **Nothing floats.** Every piece touches the ground, and sinks in a little when the ground is soft.

## The colours

Blue, red, white, black, green, silver and gold, each with one material (`PALETTE` of the kit). Two or three lead, the others are accents.

- Gold is an accent: a coin, one die of ten. Never the main colour.
- White is warm, like ivory, in a scene. A white piece seen close on the black of the site is pure and neutral (`pure`), in a light of its own, `daylight()`: it stands beside the white of the letters. Black is lacquered, so that its edges show at night.
- No colour out of the palette but what the scene is made of (snow, a fir, a cord).

## The pieces

```specimen
visual-table
```

| Piece | Rule |
| --- | --- |
| Die | Round edges, small carved pips. Opposite sides add up to seven |
| Ten-sided die | Where a number is to be read, as on the 404. Numbers from 0 to 9, carved, in the figures of our titles, their tops toward a tip. Their paint is matt: a flat number that shines goes white when it turns to the lamp. Opposite sides add up to nine, the even ones are round one tip and the odd ones round the other, and 6 and 9 are underlined |
| Card | The suit alone, in the middle and in two corners: no court figure. Seen close, an ace has an A over its small suit. The back is a panel of small diamonds in a white border, with no logo |
| Pawn | The classic one, with a collar and a ball. Never a meeple |
| Token | Plain, stacked or lying about |
| Coin | All gold or all silver, real metal. Plain in a scene. Seen close (the home's title), a milled edge, a grained field that goes softly from light to dark, a face that is engraved rather than raised, its detail in fine lines: a star of six points with its rays on one side, a horse's head in flat planes on the other. No logo, no line drawing, no cartoon. Bare metal shows only what is round it, so it has a light of its own, `studio()` |
| Bag | Velvet, tied with a cord, no logo |
| Logo | White letters cut into a black square with round corners, exactly in its middle, standing in the ground |

A new piece is something of a game table in general. It never copies the art, the characters or the components of a published game.

## The composition

- One subject, larger than the rest, and small pieces at its foot in twos and threes, one of them fallen over.
- Two uses: a **scene**, for an e-mail, a cover or a news, and a **piece alone** on a transparent ground, for the site.
- An avatar has a style of its own, next section.
- Room is left for the words beside the picture. No title and no text in it: they would need translating. The logo is the one exception.
- An object is never slipped between the letters of a title in a picture. The home's title is text, and has its own pieces.

## The avatars

The default avatars are 8 characters of games, each one in its world: knight, pirate, astronaut, fox, wizard, queen, samurai and cat. `scripts/visuals/avatars.py` draws them, with the soft shapes of `scripts/visuals/shapes.py`.

- **Shapes**: large and round, melted into each other. A character is known by its headgear and 2 or 3 signs, never by small details: no hair by hair, no scratches, no fabric texture.
- **Matter**: one satin, a plain colour a little translucent. The metals are satin too, and nothing reflects a photographed place.
- **Face**: two black eyes with a spark, a round nose, no more than a closed smile. It turns a little to the right and fills most of the square.
- **World**: a sky that goes from one deep colour to a brighter one, then 2 to 4 simple shapes, all sharp. No piece of a game in it: no die, no coin, no card, no token, no pawn.
- **Light**: a warm lamp at the left, wide and soft, and the cold light of the night on the right edge. The view is `Khronos PBR Neutral`, which keeps the colours of the palette.
- **Use**: a square of 512 pixels, opaque to its corners, cut in a circle by the interface and read from 24 pixels up. The world serves all year: nothing of a season in it.

## Making one

The kit is `scripts/visuals/pbgo3d.py`: the materials, the pieces, the two grounds (`night_ground` for every season, `snow_ground` for the winter), the lights, the camera and the render settings. A picture is a script beside it, so it can be drawn again, changed and reused.

It runs without the Blender app, with Python 3.13:

```sh
python3.13 -m venv ~/.venvs/visuals
~/.venvs/visuals/bin/pip install bpy pillow numpy scikit-image --extra-index-url https://download.blender.org/pypi/
~/.venvs/visuals/bin/python scripts/visuals/table.py table.png
```

1. Copy `table.py`, the model above, under the name of the picture.
2. Place the pieces: `place` puts each one on the ground by its lowest point, whatever its tilt.
3. Draw it small and with few samples (`960 480 16`) until the composition is right, and show it.
4. Draw it full size. `render(…, keep="scene.blend")` also saves the scene, to open and move by hand in Blender.

Change a material, a light or a piece in the kit, never in one picture: the next ones would not match.

```python
import pbgo3d as kit

kit.start()
kit.night_ground()
kit.place(kit.die("red", 5), 0, 0, turn=24)
kit.place(kit.card("heart", 1.5), -1.4, 1.2, turn=8)
kit.place(kit.pawn("blue"), 1.3, -0.9, tilt=(90, 0))
kit.light()
kit.camera(where=(0, -17, 3.6), look=(0, 0, 1), lens=62)
kit.render("picture.png")
```

## A piece that moves

The die, the coin, the suits and the cards of the home's title are clips of the same pieces on a transparent ground.

```specimen
visual-title-pieces
```

- A clip is short, starts and ends on the same still pose, and plays now and then or under the pointer, never in a loop. With less motion the still is all there is ([Motion](07-motion.md)).
- `scripts/visuals/title.py` draws them, one picture a frame, blurred by their own speed. `scripts/visuals/title.sh` draws the four and packs them.
- `scripts/visuals/signup.py` stands the two cards of the home's title, a bag, dice, pawns, tokens and its gold coin on a table of grey felt that fades out, in one still on a transparent ground: the picture over the title of the sign-up.
- `scripts/visuals/lights.py` cuts the lights of a scene (bulbs, a star) into small pictures that the page fades over the scene with everything out: the fir behind the sign-up during the holidays. A page moves a light by its opacity alone, never with a layer as large as the window: that halves its frame rate.
- What is thrown is thrown for real: `scripts/visuals/throw.py` drops hundreds of dice with Blender's physics and keeps the best throw. A fall, a bounce or a roll drawn by hand looks wrong.
- The site plays a sheet of pictures and not a video file: no one video format keeps its transparency in Chrome, Safari and Firefox alike. The script also writes each clip as a WebM and a MOV with transparency, for a montage.
- `title-clips.ts` says how many pictures a sheet has and their size. `title-clips.test.ts` fails when the files do not match it, or are too heavy for a front page.

### A scene that moves

The throw of the 404, three ten-sided dice that stop on 4, 0 and 4, is too large and too long for a sheet: it is a film.

- It is an MP4 drawn on black, 60 pictures a second. The page takes its light alone (`mix-blend-lighten`), so its own black shows round the table and the film has no edge, with no transparency to ask of a browser.
- Under it is the picture of its first moment, until it plays, and over it, once it is over, a sharper picture of its last one (`not-found-dice.tsx`). The film is only loaded to be played, and the last picture is all there is with less motion.
- `scripts/visuals/cast.py` throws the dice, each one alone, and casts three that stop where they are wanted: two that bounce and one that turns on its tip like a top. What it found is `cast.json`. `scripts/visuals/notfound.py` draws it, and `scripts/visuals/notfound.sh` draws it all and packs it. `not-found-dice.test.ts` fails when the files do not match the page, or are too heavy.
- The numbers of the dice are `figures.json`, the figures of Geist at the weight of our titles, as outlines: Blender needs no font.

## Before it ships

- Beside the Christmas picture: same light, same blacks, same materials.
- At its real size, on a phone too: the subject is understood in a second.
- Nothing floats, no piece goes through another, no suit or logo is upside down unless its piece is.
- A picture for an e-mail is a JPEG, one for the site a WebP.

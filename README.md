# Cat Run

A very silly cat crossing game. Dodge the toilets. Find the basket. Take a nap.

**Play it: https://shiangx.github.io/cat-run/**

![The Cat Run title screen, with a cat about to cross a bathroom full of racing toilets](art/screenshot.jpg)

No install, no libraries, no build step. You can also open `index.html` straight from the folder.

## How to play

Hop to the basket at the top of the room and take a nap. Then there's another room.

|              | Hop              | Meow           |
|--------------|------------------|----------------|
| One player   | arrow keys or WASD | Space        |
| Player 1 of 2 | arrow keys      | Enter          |
| Player 2 of 2 | W A S D         | Space          |
| Touch screen | tap to go up, swipe for any direction | the MEOW button |

With two players on a touch screen, player 1 uses the left half and player 2 uses the right half.

On an iPad, open the link in Safari, tap Share, then **Add to Home Screen**. It opens full screen like an app.

## What's in the rooms

Eight rooms, each one a bit faster than the last: the bathroom, the kitchen, the living room (the floor is
lava), the backyard, the beach, a snow day, a haunted house and outer space. Then they come around again,
faster. Reach a room once and you can start there from **Rooms** on the front page.

![Four of the rooms: the beach, a snow day, the haunted house and outer space](art/stages.jpg)

- **Toilets** and other things a cat in star sunglasses should not be driving. Getting bonked costs a heart.
- **Fluffy mats** are ramps. Toilets jump over them, so a mat is always safe.
- **Ducks, cookies, sea turtles, ghosts** and other floating things are for riding. Miss one and you go in.
- **Striped lanes** flash a warning, then something enormous rolls through.
- **Fish** are money, and eight of them charge a MEGA MEOW that blasts every toilet nearby into the sky.
- **Catnip** gives you zoomies. Nothing can stop you for five seconds.
- **A cardboard box** takes one hit for you.
- **A cucumber** scares you several rows forward.

Twenty fish buys a mystery box with a new cat inside. There are twelve cats.

**Kitten mode** slows everything down and never takes a heart, for small players.

## The code

    index.html      the page, the menus and the styles
    js/world.js     the rules. No drawing and no page, so the tests can run it
    js/art.js       the sprites, and the vehicles and furniture drawn in code
    js/cats.js      the twelve cats: back, front and side views, faces and hats
    js/stages.js    the eight rooms: their traffic, scenery, floors, walls and music
    js/view.js      draws whichever room you're in, and what each event looks like
    js/sound.js     every sound and the music, made on the spot with no audio files
    js/main.js      keys, fingers, menus, saving, and the clock

The rules report events such as `bonk`, `fish` and `megameow`. `SHOW` in `view.js` says what each one looks
like and `PLAY` in `sound.js` says what it sounds like, so a new gag is usually one line in each.

Easy things to change:

- `road()` and `river()` in `world.js` set speeds and gaps. `n` is the room number.
- `CHUNKS` in `world.js` is the deck that rooms are dealt from, and the first room each hazard shows up in.
- `LIST` in `cats.js` holds each cat's name, tagline, colours and hat. A new cat is one line.
- A new room is an entry in `stages.js`, its drawings in `DRAWN` in `art.js`, and a place in `THEMES` in
  `world.js`. The tests say if a drawing is missing.

## Tests

    node --test

One of them searches 96 generated rooms for a way through, then plays those key presses on the real rules,
so no room ships that can't be finished without getting hit.

## The art

The bathroom sprites are cut from `art/source/mockup.png`. The cats you play as, and the other rooms and
vehicles, are drawn in code to match. To recut the sprites:

    python3 -m venv /tmp/catvenv && /tmp/catvenv/bin/pip install pillow numpy scipy
    /tmp/catvenv/bin/python tools/build-art.py

The icon is drawn by the game too. Open `tools/icon.html`, then save the picture over `art/icon.png`.

The font is [Titan One](https://fonts.google.com/specimen/Titan+One), under the SIL Open Font License.

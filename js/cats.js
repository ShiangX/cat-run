/* The cats you play as. Each one is drawn from three sides, back, front and side, so the head and
 * the body always face the same way. A cat's look is all data: colours, eyes and a hat.
 *
 * Shapes are in a 450 by 507 frame: feet at the bottom middle, ears at the top.
 */
const Cats = (() => {
  'use strict';

  const { INK, pen, path, line, oval, box, starPath, paw } = Art;

  // fur: stripe, base, shine.  scarf: shadow, base, shine.  eyes: for fur too dark for black ones.
  // power, does, quirk: what the closet says. What they really do is in powers.js.
  // says: things that come out when you press meow.  voice: [pitch, seconds].
  // build: [wide, tall].  hop: how high, how much squash, and how far it leans, against a normal cat's 1.
  const LIST = [
    { id: 'biscuit', name: 'Biscuit', line: 'Brave. Hungry. Mostly hungry.', fur: ['#e27300', '#ffa31c', '#ffc65c'], scarf: ['#b81e2c', '#fb3338', '#ff7a6e'],
      power: 'Mega Meow', does: 'A meow so loud it blasts traffic into the sky.', quirk: 'So hungry that nearby fish jump into his mouth.',
      says: ['MEOW!', 'snack?', 'is that food', 'feed me', 'meow meow'], voice: [1, 0.45], build: [1, 1], hop: [1, 1, 1] },
    { id: 'mochi', name: 'Mochi', line: 'Can technically fly.', hat: 'beanie', fur: ['#6f7787', '#a3abb9', '#c9d0da'], scarf: ['#1f6fc4', '#3f97ee', '#84c0ff'],
      power: 'Propeller Power', does: 'Take off and fly over everything for six seconds.', quirk: 'Hovers for a moment before falling into water.',
      says: ['wheee!', 'brrrrr', 'up up up!', 'mew?'], voice: [1.55, 0.28], build: [0.9, 0.92], hop: [1.7, 0.7, 1] },
    { id: 'marshmallow', name: 'Marshmallow', line: 'Has never once been dirty.', hat: 'bow', fur: ['#e3d5cf', '#fff6ee', '#ffffff'], scarf: ['#e0578f', '#ff86b4', '#ffb6d2'],
      power: 'Extra Fluffy', does: 'Puff up into a giant and squash everything in the way.', quirk: 'So squishy that the first bonk in every room bounces off.',
      says: ['poof', 'squish', 'floof!', 'mrrrf'], voice: [1.2, 0.6], build: [1.14, 0.97], hop: [1.5, 2, 0.6] },
    { id: 'midnight', name: 'Ninja Midnight', line: 'You did not see this cat.', hat: 'ninja', eyes: '#ffd84a', fur: ['#27252f', '#45424f', '#67637a'], scarf: ['#d99a00', '#ffc62e', '#ffe07a'],
      power: 'Smoke Bomb', does: 'Vanish, leave a log, and appear on a safe spot up ahead.', quirk: 'Hops much faster than anybody else.',
      says: ['...', '(silence)', 'you heard nothing', 'shhh'], voice: [0.8, 0.16], build: [0.92, 1.02], hop: [0.6, 0.6, 2] },
    { id: 'bubbles', name: 'Bubbles', line: 'The only cat who likes baths.', hat: 'cap', fur: ['#3f8fd6', '#74bdf5', '#a9dafc'], scarf: ['#e07f00', '#ffa726', '#ffcc80'],
      power: 'Bubble Wrap', does: 'Wrap every cat in bubbles that soak up three mistakes.', quirk: 'Can swim. In anything. Even lava.',
      says: ['blub', 'bath time!', 'rub a dub', 'splish'], voice: [1.35, 0.4], build: [1, 1], hop: [1.1, 1.2, 1] },
    { id: 'toast', name: 'Professor Toast', line: 'Stuck. Refuses help.', hat: 'bread', fur: ['#b98045', '#e2b278', '#f3cfa0'], scarf: ['#2e9d57', '#4cc777', '#8fe3aa'],
      power: 'Slow Toast', does: 'Think so hard that time slows down.', quirk: 'Already flat, so giant rolling things roll right over him.',
      says: ['actually...', 'indeed.', 'fascinating', 'I am fine', 'crumbs!'], voice: [0.72, 0.5], build: [1, 1], hop: [0.8, 0.8, 0.5] },
    { id: 'soggy', name: 'Captain Soggy', line: 'Terrified of water.', hat: 'pirate', eyes: '#9ff0ea', fur: ['#5f3f2c', '#8d6243', '#ad8160'], scarf: ['#1d8f8a', '#35c0b9', '#82e2dc'],
      power: 'Walk the Plank', does: 'Drop a pirate plank straight ahead, over water and traffic.', quirk: 'Pirate counting: every fish is worth two.',
      says: ['ARRR!', 'yo ho no', 'me-ARRR-ow', 'land ho!'], voice: [0.62, 0.55], build: [1.04, 1], hop: [1, 1.1, 2.2] },
    { id: 'toots', name: 'Princess Toots', line: 'It was the dog.', hat: 'crown', fur: ['#9a78d6', '#c3a5f3', '#dfcbff'], scarf: ['#d99a00', '#ffc62e', '#ffe07a'],
      power: 'Royal Toot', does: 'Rocket up the room on a toot. Traffic behind it regrets everything.', quirk: 'Traffic slows down near her. It is the smell.',
      says: ['pardon me', 'it was the dog', 'how dare you', 'pfft'], voice: [1.4, 0.7], build: [0.97, 1], hop: [1, 1, 1] },
    { id: 'meatball', name: 'Chef Meatball', line: 'Ate the whole menu.', hat: 'chef', fur: ['#d9a86a', '#fbdcae', '#fff0d6'], scarf: ['#c62f2f', '#ee4b45', '#ff8f86'],
      power: 'Dinner Time', does: 'Turn all the traffic ahead into fish.', quirk: 'Eats his feelings: every five fish heal a heart.',
      says: ['MORE SAUCE', 'mamma meow', 'seconds?', 'delicious'], voice: [0.66, 0.65], build: [1.24, 0.98], hop: [0.7, 1.7, 0.6] },
    { id: 'fluffington', name: 'Sir Fluffington', line: 'Knocks cups off tables, politely.', hat: 'tophat', eyes: '#ffe08a', fur: ['#3f4a63', '#63708f', '#8d9aba'], scarf: ['#7c2352', '#b0387a', '#dc72a8'],
      power: 'Oops, How Clumsy', does: 'One giant paw sweeps everything ahead off the floor.', quirk: 'Furniture never stops him. He knocks it over.',
      says: ['good day', 'quite.', 'I say!', 'charmed'], voice: [0.78, 0.75], build: [0.96, 1.05], hop: [0.9, 0.6, 0.1] },
    { id: 'sprinkles', name: 'Sprinkles', line: 'Definitely a real unicorn.', hat: 'horn', fur: ['#f06aa7', '#ff9fcb', '#ffcbe3'], scarf: ['#6a4bd0', '#9374f5', '#c0aaff'],
      power: 'Rainbow Gallop', does: 'Charge through everything. Whatever you hit turns into fish.', quirk: 'Lucky: extra treats in every room.',
      says: ['neigh?', 'I am a horse', 'sparkle!', 'meigh'], voice: [1.65, 0.5], build: [1, 1], hop: [1.4, 1.1, 1.6] },
    { id: 'disco', name: 'Disco Dave', line: 'Hears music. There is no music.', hat: 'shades', fur: ['rgba(70,40,130,.3)', 'rainbow', 'rgba(255,255,255,.45)'], scarf: ['#3b3550', '#5a5275', '#8d86ad'],
      power: 'Dance Party', does: 'All the traffic stops to dance. Walk right through it.', quirk: 'Stand still and he dances, which charges him up.',
      says: ['untz untz', 'get down!', 'groovy', 'ow!', 'boogie'], voice: [1.1, 0.35], build: [0.97, 1.02], hop: [1.2, 1.2, 2.4] },
  ];
  const byId = (id) => LIST.find((c) => c.id === id) || LIST[0];

  const TALL = 146;                       // a cat, in hundredths of a tile, ears to toes
  const K = TALL / 507;
  const MID = 225;
  const FEET = 500;
  const NECK = 272;
  const RIM = 14;                         // outline thickness
  const MILK = '#fffaf4';                 // paws, tail tip, muzzle and tummy
  const EAR = '#ff9aa4';

  function rainbow(c, from = [60, 40], to = [390, 480]) {
    const g = c.createLinearGradient(...from, ...to);
    ['#7dffb0', '#7de9ff', '#8c9bff', '#d98cff', '#ff8fd2', '#ffb27d', '#ffe57d'].forEach((colour, i) => g.addColorStop(i / 6, colour));
    return g;
  }

  /** Fill a shape, paint details that stay inside it, then ink the edge. */
  function shape(c, p, fill, inside) {
    c.fillStyle = fill;
    c.fill(p);
    if (inside) { c.save(); c.clip(p); inside(); c.restore(); }
    c.strokeStyle = INK; c.lineWidth = RIM; c.lineJoin = c.lineCap = 'round';
    c.stroke(p);
  }

  /** An arm or a tail: a fat outlined line with a white end. */
  function tube(c, whole, tip, width, fill) {
    line(c, whole, INK, width + RIM);
    line(c, whole, fill, width - RIM);
    line(c, tip, MILK, width - RIM);
  }

  // ------------------------------------------------------------------ bodies

  const TORSO = new Path2D('M164,284 C132,330 118,388 122,440 C124,474 128,488 146,494 C164,501 194,501 206,493 C214,486 217,474 219,462 L231,462 C233,474 236,486 244,493 C256,501 286,501 304,494 C322,488 326,474 328,440 C332,388 318,330 286,284Z');
  const PROFILE = new Path2D('M178,284 C142,326 124,384 134,428 C142,464 182,476 226,474 C270,472 302,458 308,418 C314,372 300,322 272,284Z');

  const backStripes = (c, dark) => { for (const [y, w] of [[352, 46], [384, 54], [414, 44]]) line(c, `M${MID - w},${y} Q${MID},${y + 9} ${MID + w},${y}`, dark, 15); };
  const flankStripes = (c, dark) => line(c, 'M140,330 Q172,344 186,332 M126,364 Q162,382 184,366 M124,400 Q158,416 178,402', dark, 15);

  function arms(c, fur, swing) {
    for (const side of [-1, 1]) {
      const x = (d) => MID + side * d, y = side * swing * 12;
      tube(c, `M${x(66)},318 Q${x(104)},346 ${x(106)},${392 + y}`, `M${x(106)},${384 + y} L${x(106)},${393 + y}`, 50, fur);
    }
  }
  const socks = (c) => { c.fillStyle = MILK; c.beginPath(); c.moveTo(100, 466); c.quadraticCurveTo(170, 446, 225, 468); c.quadraticCurveTo(280, 446, 350, 466); c.lineTo(350, 510); c.lineTo(100, 510); c.fill(); };

  // The knot is behind the cat's left shoulder, so it changes sides when the cat turns around.
  function scarf(c, [dark, base, shine], mirrored, sway) {
    c.save();
    if (mirrored) { c.translate(MID * 2, 0); c.scale(-1, 1); }
    c.save();
    c.translate(140, 296); c.rotate(sway);
    path(c, 'M-6,-8 C-34,-36 -78,-34 -110,-14 C-94,10 -50,24 -6,8Z', base, RIM);
    path(c, 'M-6,-2 C-40,6 -66,34 -72,62 C-38,72 0,48 10,6Z', base, RIM);
    line(c, 'M-28,-8 L-56,-14 M-24,18 L-42,38', dark, 9);
    c.restore();
    path(c, 'M146,272 C182,300 268,300 304,272 L312,292 C312,308 306,316 298,322 C262,340 188,340 152,322 C142,312 142,290 146,272Z', base, RIM);
    line(c, 'M196,314 Q240,322 276,312', shine, 8);
    line(c, 'M214,300 L272,298', dark, 6);
    oval(c, 144, 296, 21, 21, base, RIM);
    line(c, 'M138,288 L144,284', shine, 7);
    c.restore();
  }

  function crate(c) {
    path(c, 'M96,352 L46,330 L58,300 L128,318Z M330,352 L384,330 L370,300 L300,318Z', '#e8bd84', 8);
    box(c, 88, 340, 274, 128, 8, '#d49c5b', 9);
    box(c, 208, 344, 34, 46, 0, '#f3d9ad');
    paw(c, 310, 424, 1.3, '#9a6530');
  }

  // Each draws a whole body, scarf included. `wag` swings the tail and `stride` moves the feet, -1 to 1.
  const BODY = {
    back(c, who, fur, { wag, stride, sway }) {
      shape(c, TORSO, fur, () => { backStripes(c, who.fur[0]); socks(c); });
      arms(c, fur, stride);
      const tx = 60 + wag * 16, ty = 384 - wag * 8;
      tube(c, `M228,428 C196,462 96,470 ${tx + 6},${ty + 40} Q${tx - 6},${ty + 22} ${tx},${ty}`, `M${tx + 4},${ty + 36} Q${tx - 6},${ty + 20} ${tx},${ty}`, 56, fur);
      scarf(c, who.scarf, false, sway);
    },
    front(c, who, fur, { wag, stride, sway }) {
      const tx = 392 + wag * 14, ty = 366 - wag * 8;
      tube(c, `M280,452 C340,476 396,440 ${tx},${ty}`, `M${tx - 1},${ty + 20} L${tx},${ty}`, 52, fur);
      shape(c, TORSO, fur, () => {
        oval(c, MID, 408, 62, 76, MILK);
        socks(c);
        line(c, 'M154,494 v-13 M176,494 v-13 M274,494 v-13 M296,494 v-13', INK, 6);
      });
      arms(c, fur, stride);
      scarf(c, who.scarf, true, sway);
    },
    side(c, who, fur, { wag, stride, sway }) {
      const ty = 330 - wag * 10, tx = 52 + wag * 10;
      tube(c, `M156,440 C96,462 40,414 ${tx},${ty}`, `M${tx - 4},${ty + 24} L${tx},${ty}`, 52, fur);
      tube(c, `M262,330 Q300,348 ${318 - stride * 16},${372 - stride * 20}`, `M${312 - stride * 15},${368 - stride * 19} L${318 - stride * 16},${372 - stride * 20}`, 46, fur);
      leg(c, 262 + stride * 34, fur, 0);
      shape(c, PROFILE, fur, () => {
        path(c, 'M282,300 C262,340 258,420 268,480 L330,480 L330,300Z', MILK);
        flankStripes(c, who.fur[0]);
      });
      leg(c, 184 - stride * 34, fur, 1);
      tube(c, `M210,330 Q232,364 ${264 + stride * 20},${384 - stride * 8}`, `M${256 + stride * 19},${380 - stride * 8} L${264 + stride * 20},${384 - stride * 8}`, 48, fur);
      scarf(c, who.scarf, false, sway);
    },
  };

  function leg(c, x, fur, near) {
    const up = near ? 432 : 440;
    const p = new Path2D(`M${x - 34},${up} C${x - 40},470 ${x - 36},496 ${x - 14},496 L${x + 32},496 C${x + 54},494 ${x + 50},464 ${x + 28},462 L${x + 30},${up}`);
    shape(c, p, fur, () => { path(c, `M${x - 50},470 Q${x},458 ${x + 70},462 V510 H${x - 50}Z`, MILK); line(c, `M${x + 22},494 v-12`, INK, 6); });
  }

  // ------------------------------------------------------------------ heads

  const SKULL = new Path2D('M88,124 C82,88 88,44 104,22 C114,8 134,8 148,20 C164,32 178,46 190,60 C212,54 238,54 260,60 C272,46 286,32 302,20 C316,8 336,8 346,22 C362,44 368,88 362,124 C378,142 388,164 386,188 C380,244 312,280 225,280 C138,280 70,244 64,188 C62,164 72,142 88,124Z');
  // Turned to the right: the same round head with the far ear tucked in. Nothing pokes past the cheek.
  const TURNED = new Path2D('M96,128 C84,92 88,46 104,24 C114,10 134,12 148,24 C166,38 182,52 196,64 C216,58 244,56 264,62 C272,44 284,28 298,20 C312,12 326,20 332,38 C342,62 348,94 346,124 C362,142 372,164 370,188 C364,244 302,280 222,280 C138,280 78,246 72,190 C68,164 80,142 96,128Z');

  const HEAD = {
    back(c, who, fur) {
      shape(c, SKULL, fur, () => {
        path(c, 'M54,176 C74,244 144,270 225,274 C306,270 376,244 396,176 L396,300 L54,300Z', MILK);
        path(c, 'M54,150 C96,232 150,258 225,260 C300,258 354,232 396,150 L396,40 L54,40Z', fur);
        line(c, 'M106,92 C104,62 110,38 122,26 M344,92 C346,62 340,38 328,26', who.fur[2], 9);
        line(c, 'M178,74 L168,136 M225,70 L225,160 M272,74 L282,136', who.fur[0], 25);
      });
    },
    front(c, who, fur) {
      shape(c, SKULL, fur, () => {
        path(c, 'M108,104 C104,74 108,46 120,34 C136,42 154,58 166,74 C140,80 122,90 108,104Z M342,104 C346,74 342,46 330,34 C314,42 296,58 284,74 C310,80 328,90 342,104Z', EAR);
        line(c, 'M190,72 L186,98 M225,68 L225,112 M260,72 L264,98', who.fur[0], 21);
      });
    },
    side(c, who, fur) {
      shape(c, TURNED, fur, () => {
        path(c, 'M118,106 C112,76 114,50 124,38 C142,48 160,64 172,78 C148,84 130,94 118,106Z M330,100 C330,76 326,50 316,38 C304,46 292,60 286,74 C304,80 320,88 330,100Z', EAR);
        line(c, 'M222,72 L224,98 M256,68 L260,112 M288,74 L294,98', who.fur[0], 20);
        line(c, 'M78,176 Q102,186 122,178 M82,208 Q106,216 124,206', who.fur[0], 13);
      });
    },
  };

  // Where the features sit from each side. Eyes are [x, y, how wide].
  const FACES = {
    front: { eyes: [[163, 172, 1], [287, 172, 1]], nose: 225, chin: [206, 244, 33], blush: [127, 323], whiskers: 'M163,218 L121,212 M163,230 L125,236 M287,218 L329,212 M287,230 L325,236' },
    side: { eyes: [[206, 170, 1], [308, 170, 0.88]], nose: 274, chin: [254, 294, 31], blush: [164, 336], whiskers: 'M224,217 L182,211 M224,229 L186,236 M322,215 L356,209 M322,227 L352,232' },
  };

  function eyes(c, at, mood, tint) {
    at.forEach(([x, y, wide], i) => {
      c.save();
      c.translate(x, y);
      c.scale(wide, 1);
      if (mood === 'blink') line(c, 'M-17,2 L17,2', INK, 8);
      else if (mood === 'joy') line(c, 'M-20,8 Q0,-22 20,8', INK, 9);
      else if (mood === 'sleep') line(c, 'M-20,-4 Q0,20 20,-4', INK, 9);
      else if (mood === 'meow') line(c, i ? 'M16,-14 L-12,0 L16,14' : 'M-16,-14 L12,0 L-16,14', INK, 9);
      else if (mood === 'dizzy') { oval(c, 0, 0, 27, 27, '#fff', 6); line(c, 'M0,0 q9,-7 9,3 q-2,13 -14,9 q-13,-6 -9,-19 q8,-14 24,-7', INK, 5); }
      else if (mood === 'shock') { oval(c, 0, -4, 29, 33, '#fff', 7); oval(c, 0, -2, 7, 8, INK); }
      else if (mood === 'zoom') { oval(c, 0, -2, 30, 32, tint || '#8cf06a', 7); oval(c, 0, -2, 22, 25, INK); oval(c, -8, -12, 8, 9, '#fff'); oval(c, 8, 9, 4, 5, '#fff'); }
      else {
        oval(c, 0, 0, 18, 23, tint || INK, tint ? 6 : 0);
        if (tint) oval(c, 0, 0, 7, 18, INK);
        oval(c, -5, -9, 6.5, 7.5, '#fff');
        if (mood === 'grump') line(c, i ? 'M28,-34 L-20,-14' : 'M-28,-34 L20,-14', INK, 11);
      }
      c.restore();
    });
  }

  function face(c, view, mood, tint) {
    const f = FACES[view];
    const [left, right, wide] = f.chin;
    oval(c, left, 222, wide, 25, MILK);
    oval(c, right, 218, wide, 25, MILK);
    for (const x of f.blush) if (x) oval(c, x, 212, 19, 12, 'rgba(255,110,130,.55)');
    line(c, f.whiskers, INK, 4);
    c.save();
    c.translate(f.nose, 172);
    if (['meow', 'shock', 'zoom', 'joy'].includes(mood)) {
      const big = mood === 'meow' ? 1.25 : mood === 'shock' ? 0.95 : 0.85;
      path(c, `M${-26 * big},46 Q0,54 ${26 * big},46 Q${24 * big},${46 + 40 * big} 0,${46 + 42 * big} Q${-24 * big},${46 + 40 * big} ${-26 * big},46Z`, '#8a2140', 6);
      oval(c, 0, 46 + 30 * big, 14 * big, 9 * big, '#ff8f9f');
    } else if (mood === 'grump') line(c, 'M-20,66 Q0,48 20,66', INK, 7);
    else if (mood === 'dizzy') { line(c, 'M-26,56 q9,-9 17,0 t17,0 t17,0', INK, 6); path(c, 'M6,60 q12,-2 16,2 q0,22 -9,22 q-9,-2 -7,-24Z', '#ff8f9f', 5); }
    else line(c, 'M-22,46 Q-13,62 0,47 Q13,62 22,46', INK, 6);
    path(c, 'M-11,28 Q0,23 11,28 Q8,41 0,42 Q-8,41 -11,28Z', '#ff7a8c', 5);
    c.restore();
    eyes(c, f.eyes, mood, tint);
  }

  // ------------------------------------------------------------------ hats
  // Drawn over the head. `view` is back, front or side, for the parts you only see from some sides.

  const HATS = {
    beanie(c, view, t) {
      path(c, 'M136,66 C136,2 308,2 312,66 C260,46 188,46 136,66Z', '#ff5a6e', 8);
      path(c, 'M190,52 C192,24 208,18 222,18 C238,18 254,24 258,52 C236,48 212,48 190,52Z', '#ffd43d', 6);
      line(c, 'M223,16 L223,-10', INK, 8);
      const s = Math.cos(t * 14);
      oval(c, 223 - 34 * s, -12, Math.abs(34 * s) + 4, 11, '#49b6ff', 6);
      oval(c, 223 + 34 * s, -12, Math.abs(34 * s) + 4, 11, '#6bdc6f', 6);
      oval(c, 223, -12, 8, 8, '#ffd43d', 5);
    },
    bow(c, view) {
      if (view === 'back') { c.translate(MID * 2, 0); c.scale(-1, 1); }      // same ear, seen from behind
      path(c, 'M318,62 C290,14 262,30 264,58 C264,86 292,92 318,62Z M318,62 C346,14 376,34 372,64 C370,92 340,94 318,62Z', '#ff86b4', 8);
      oval(c, 318, 62, 15, 17, '#ff5a96', 7);
    },
    ninja(c, view, t) {
      const f = Math.sin(t * 6) * 10;
      path(c, `M78,104 C40,84 10,${80 + f} -30,${92 + f} C-14,${104 + f} -10,${112 + f} -22,${128 + f} C14,${122 + f} 44,118 76,122Z`, '#e8354a', 7);
      path(c, 'M82,86 Q225,112 376,92 L382,126 Q225,146 72,120Z', '#ff4d5e', 8);
      if (view !== 'back') box(c, view === 'side' ? 222 : 186, 92, 78, 40, 8, '#cfd6e6', 6);
    },
    cap(c) {
      path(c, 'M66,112 C30,20 120,-38 222,-36 C330,-38 420,26 384,114 C290,84 160,84 66,112Z', '#9fe6ff', 8);
      [[120, 34, 17], [200, 0, 15], [286, 14, 18], [338, 62, 15], [236, 52, 16], [156, 72, 11], [92, 82, 11]].forEach(([x, y, r]) => oval(c, x, y, r, r, '#fff'));
      path(c, 'M60,116 q12,-24 28,-12 q12,-22 30,-9 q14,-20 32,-5 q16,-18 34,-2 q18,-16 36,0 q18,-16 34,2 q18,-14 32,5 q18,-12 30,9 q18,-10 28,12 q-8,16 -26,8 q-14,12 -30,0 q-16,10 -32,-4 q-18,10 -34,-3 q-18,11 -36,0 q-18,11 -34,3 q-18,12 -32,4 q-18,10 -30,0 q-20,8 -26,-8Z', '#ff9fcb', 7);
    },
    bread(c, view) {
      const front = view !== 'back';
      const crust = 'M36,60 C-6,20 40,-44 120,-34 C180,-48 268,-48 330,-34 C410,-44 456,20 414,60 L414,262 C414,290 398,300 372,300 L78,300 C52,300 36,290 36,262Z';
      const crumb = 'M62,56 C34,24 62,-14 124,-10 C184,-22 266,-22 326,-10 C388,-14 416,24 388,56 L388,254 C388,268 380,274 366,274 L84,274 C70,274 62,268 62,254Z';
      const hole = ' M225,88 C130,88 96,132 98,176 C100,232 150,256 225,256 C300,256 350,232 352,176 C354,132 320,88 225,88Z';
      const at = view === 'side' ? 12 : 0;                 // the hole follows the face
      const cut = (outer, fill, w) => {
        const p = new Path2D(outer);
        if (front) p.addPath(new Path2D(hole), new DOMMatrix([1, 0, 0, 1, at, 0]));
        c.fillStyle = fill; c.fill(p, 'evenodd');
        if (w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(p); }
      };
      cut(crust, '#c9803a', 9);
      cut(crumb, '#ffe3ad', 0);
      if (front) { c.translate(at, 0); line(c, hole, INK, 8); }
      else [[120, 70, 10], [220, 40, 8], [310, 90, 12], [170, 170, 11], [270, 190, 9], [120, 230, 8], [330, 220, 8]].forEach(([x, y, r]) => oval(c, x, y, r, r * 0.7, '#f1c988'));
    },
    pirate(c, view) {
      path(c, 'M52,92 C70,46 120,52 142,20 C170,-34 284,-34 308,20 C330,54 384,48 402,96 C330,66 124,64 52,92Z', '#3b3350', 9);
      line(c, 'M78,80 C140,58 310,58 376,82', '#ffd43d', 7);
      if (view !== 'back') {
        if (view === 'side') c.translate(34, 0);
        oval(c, 226, 14, 24, 21, '#fff', 5); box(c, 214, 26, 24, 14, 4, '#fff', 4);
        oval(c, 217, 13, 6, 7, INK); oval(c, 235, 13, 6, 7, INK);
      }
    },
    crown(c, view) {
      path(c, 'M146,64 L132,-20 L180,18 L222,-40 L264,18 L314,-18 L300,66 C250,48 196,48 146,64Z', '#ffd43d', 8);
      oval(c, 222, -42, 10, 10, '#ff5a96', 6); oval(c, 132, -22, 8, 8, '#49b6ff', 5); oval(c, 314, -20, 8, 8, '#49b6ff', 5);
      if (view !== 'back') path(c, 'M222,14 l15,17 l-15,17 l-15,-17Z', '#ff5a96', 5);
    },
    chef(c) {
      path(c, 'M150,30 C90,34 78,-46 138,-58 C146,-108 218,-116 240,-84 C276,-112 336,-84 322,-42 C366,-24 350,38 298,32Z', '#fff', 9);
      line(c, 'M184,18 L178,-18 M224,16 L224,-24 M264,18 L270,-18', '#d8d2e2', 6);
      path(c, 'M148,26 C200,14 250,14 300,28 L304,68 C250,48 196,48 146,66Z', '#fff', 8);
    },
    tophat(c, view) {
      path(c, 'M152,46 L142,-92 C190,-106 260,-106 306,-90 L296,46Z', '#352c48', 9);
      path(c, 'M150,18 C200,4 250,4 298,18 L296,46 C250,34 200,34 152,46Z', '#d9437f', 6);
      path(c, 'M92,64 C140,30 310,30 356,66 C300,54 150,52 92,64Z', '#352c48', 9);
      if (view === 'back') return;
      c.translate(FACES[view].eyes[1][0], 172);
      oval(c, 0, 0, 36, 38, 'rgba(255,255,255,.25)', 7);
      line(c, 'M0,40 C3,74 -8,92 4,112', '#ffd43d', 6);
    },
    horn(c) {
      path(c, 'M190,54 C150,20 120,40 108,20 C150,-6 190,4 214,40Z', '#8ce0ff', 6);
      path(c, 'M206,48 C180,4 160,-2 158,-22 C200,-24 226,0 236,40Z', '#ffe36e', 6);
      path(c, 'M196,54 L232,-84 L262,54 C240,44 218,44 196,54Z', '#fff2c4', 8);
      line(c, 'M206,20 L252,8 M215,-14 L246,-24 M224,-46 L240,-52', '#ffb03d', 7);
    },
    shades(c, view) {
      if (view === 'back') return line(c, 'M74,150 L104,146 M350,150 L382,154', '#ff4fa0', 12);
      const [a, b] = FACES[view].eyes;
      if (view === 'side') line(c, `M${a[0] - 50},158 L84,146`, '#ff4fa0', 12);
      for (const [x, y, wide] of [a, b]) {
        c.save(); c.translate(x, y); c.scale(wide, 1);
        starPath(c, 0, 0, 56, 0.56); pen(c, '#ff4fa0', 9);
        starPath(c, 0, 0, 36, 0.56); pen(c, '#33203c', 0);
        line(c, 'M-9,-12 l7,-7', '#fff', 6);
        c.restore();
      }
      const mid = (a[0] + b[0]) / 2;
      line(c, `M${mid - 17},162 Q${mid},154 ${mid + 17},162`, '#ff4fa0', 10);
    },
  };

  // ------------------------------------------------------------------ the whole cat

  const VIEWS = { up: 'back', down: 'front', left: 'side', right: 'side' };

  /**
   * Draw a cat with its feet on x,y.
   *   look    up, down, left or right. Up shows its back.
   *   mood    happy, blink, joy, sleep, meow, dizzy, shock, zoom, grump
   *   parts   all, or head for a cat up to its neck in something
   *   stride  -1 to 1, how far through a step the feet are
   */
  function draw(c, id, x, y, {
    look = 'down', mood = 'happy', sx = 1, sy = 1, turn = 0, size = 1,
    bob = 0, tilt = 0, stride = 0, boxed = false, parts = 'all', t = 0, alpha = 1,
  } = {}) {
    const who = byId(id);
    const view = VIEWS[look];
    const fur = who.fur[1] === 'rainbow' ? rainbow(c) : who.fur[1];
    c.save();
    c.translate(x, y);
    if (alpha !== 1) c.globalAlpha *= alpha;
    if (turn) { c.translate(0, -TALL * size * 0.45); c.rotate(turn); c.translate(0, TALL * size * 0.45); }
    c.scale((look === 'left' ? -1 : 1) * K * size * sx * who.build[0], K * size * sy * who.build[1]);
    c.translate(-MID, -FEET);
    if (parts === 'all') {
      BODY[view](c, who, fur, { wag: Math.sin(t * 2.6), stride, sway: Math.sin(t * 3.4) * 0.08 + Math.abs(stride) * 0.25 });
      if (boxed) crate(c);
    }
    c.translate(MID, NECK + bob);
    c.rotate(tilt);
    c.translate(-MID, -NECK);
    HEAD[view](c, who, fur);
    if (view !== 'back') face(c, view, mood, who.eyes);
    if (who.hat) HATS[who.hat](c, view, t);
    c.restore();
  }

  // ------------------------------------------------------------------ asleep

  const LOAF = new Path2D('M-262,-70 C-270,-190 -150,-262 20,-256 C190,-250 282,-170 276,-74 C270,-10 200,0 0,0 C-200,0 -256,-8 -262,-70Z');

  /** Curled up in a ball with the tail wrapped around, lying on x,y. All of the cat, not just a head. */
  function nap(c, id, x, y, { size = 1, t = 0 } = {}) {
    const who = byId(id);
    const breath = Math.sin(t * 2.2);
    c.save();
    c.translate(x, y);
    c.scale(K * size * who.build[0], K * size * who.build[1]);
    const bright = who.fur[1] === 'rainbow';
    const fur = bright ? rainbow(c, [-330, -200], [280, 20]) : who.fur[1];

    c.save();                                                       // the back goes up and down
    c.scale(1 + breath * 0.008, 1 + breath * 0.03);
    shape(c, LOAF, fur, () => {
      line(c, 'M40,-262 Q58,-214 44,-168 M108,-252 Q130,-206 116,-158 M174,-226 Q198,-184 184,-140', who.fur[0], 24);
      line(c, 'M-40,-240 Q60,-262 150,-226', who.fur[2], 9);
    });
    line(c, 'M268,-104 C222,-176 116,-166 98,-70', INK, 10);          // a tucked-in back leg
    c.restore();

    tube(c, 'M252,-52 C196,2 40,4 -66,-22', 'M-26,-13 L-66,-22', 62, fur);
    c.save();
    c.translate(42, -96); c.rotate(0.5);
    path(c, 'M-10,-10 C18,-38 62,-36 92,-14 C76,10 34,22 -8,10Z', who.scarf[1], RIM);
    path(c, 'M-8,0 C26,8 48,32 52,58 C22,64 -10,42 -18,8Z', who.scarf[1], RIM);
    line(c, 'M14,-10 L40,-15 M10,18 L24,36', who.scarf[0], 9);
    c.restore();
    for (const px of [-206, -138]) { oval(c, px, -14, 40, 24, MILK, RIM); line(c, `M${px - 9},-2 v-12 M${px + 9},-2 v-12`, INK, 6); }

    c.translate(-112, -30 + breath * 4);                             // chin on paws
    c.rotate(-0.1 + breath * 0.012);
    c.scale(0.92, 0.92);
    c.translate(-MID, -NECK);
    HEAD.front(c, who, bright ? rainbow(c) : fur);
    face(c, 'front', 'sleep', who.eyes);
    if (who.hat) HATS[who.hat](c, 'front', 0);
    c.restore();
  }

  return { LIST, byId, draw, nap };
})();

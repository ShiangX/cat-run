/* The rooms. Everything that makes one stage different from another is in its entry here, and the
 * order they come up in is THEMES in world.js. To add a stage, add an entry and put it in that list.
 *
 *   ride, car       what the traffic is called, and its sprite in art.js
 *   raft, seat      what floats, and how high above it a cat stands
 *   wet, splash     the colour of the splash, and what it says
 *   dunk            what falling in does: sink, launch or drift
 *   after           how you look for a bit afterwards: drip, smoke or shiver
 *   streak          what the giant rolling thing leaves behind it, if anything
 *   music           key in semitones, the lead instrument, and minor for spooky
 *   floor, road, river   paint one row, 800 units by 100, that joins up with itself end to end
 *   wall            paint everything past the basket, from y upward
 */
const Stages = (() => {
  'use strict';

  const { INK, path, line, oval, box, starPath, pen } = Art;
  const WIDE = 800;             // floor patterns repeat every eight tiles
  const PAD = 18;               // and spill this far into the rows above and below
  const dice = (seed) => Rules.seeded(seed);

  // Anything near an end is drawn at the other end as well, so the pattern joins up.
  const twice = (x) => (x < 90 ? [x, x + WIDE] : x > WIDE - 90 ? [x, x - WIDE] : [x]);

  function blobs(c, y, seed, { gap = 33, r = [20, 31], fill = '#fff', edge = '#62a8ee', soft = '#d9ecff' }) {
    const rnd = dice(seed);
    const dots = [];
    const count = Math.round(WIDE / gap);
    for (let i = 0; i < count; i++) {
      const at = (i * WIDE) / count + rnd() * 10, dy = y + (rnd() - 0.5) * 8, d = r[0] + rnd() * (r[1] - r[0]);
      for (const x of twice(at)) dots.push([x, dy, d]);
    }
    for (const [x, dy, d] of dots) oval(c, x, dy, d + 5, d * 0.62 + 5, edge);
    for (const [x, dy, d] of dots) oval(c, x, dy, d, d * 0.62, fill);
    if (soft) for (const [x, dy, d] of dots) oval(c, x + d * 0.2, dy + d * 0.2, d * 0.62, d * 0.3, soft);
  }
  function scatter(seed, n, fn) {
    const rnd = dice(seed);
    for (let i = 0; i < n; i++) {
      const at = rnd() * WIDE, y = rnd() * 100, k = rnd();
      for (const x of twice(at)) fn(x, y, k);
    }
  }
  function rails(c, fill, size = 13) {
    for (const y of [-2, 100 - size + 2]) { box(c, -10, y, WIDE + 20, size, 0, fill); line(c, `M-10,${y} H${WIDE + 10} M-10,${y + size} H${WIDE + 10}`, INK, 5); }
  }
  function tiles(c, odd, a, b, grout, width = 5) {
    for (let i = 0; i < 8; i++) { c.fillStyle = (i + odd) % 2 ? a : b; c.fillRect(i * 100, 0, 100.5, 100.5); }
    if (!grout) return;
    c.fillStyle = grout;
    for (let i = 0; i <= 8; i++) c.fillRect(i * 100 - width / 2, 0, width, 100);
    c.fillRect(0, -width / 2, WIDE, width);
    c.fillRect(0, 100 - width / 2, WIDE, width);
  }

  function dashGround(c) {
    box(c, 0, 0, WIDE, 100, 0, '#4f4868');
    for (let x = 0; x < WIDE; x += 100) line(c, `M${x + 34},32 l22,18 l-22,18 M${x + 58},32 l22,18 l-22,18`, '#6d6590', 9);
    for (const y of [-2, 86]) {
      box(c, 0, y, WIDE, 16, 0, '#ffd43d');
      c.save(); c.beginPath(); c.rect(0, y, WIDE, 16); c.clip();
      for (let x = -20; x < WIDE + 20; x += 40) path(c, `M${x},${y + 16} l16,-16 h20 l-16,16Z`, INK);
      c.restore();
      line(c, `M0,${y} H${WIDE} M0,${y + 16} H${WIDE}`, INK, 4);
    }
  }

  // ------------------------------------------------------------------ walls

  function papered(c, y, from, to, [base, stripe, skirting], number, extra) {
    c.fillStyle = base; c.fillRect(from, y - 1600, to - from, 1600);
    c.fillStyle = stripe;
    for (let x = Math.floor(from / 80) * 80; x < to; x += 80) c.fillRect(x, y - 1600, 40, 1600);
    skirt(c, y, from, to, skirting);
    [[110, 7], [690, 10], [-420, 4], [1240, 8]].forEach(([x, i]) => portrait(c, x, y - 132, Cats.LIST[(i + number) % Cats.LIST.length].id));
    if (extra) extra();
  }
  function skirt(c, y, from, to, fill) {
    c.fillStyle = fill; c.fillRect(from, y - 14, to - from, 14);
    line(c, `M${from},${y - 14} H${to}`, 'rgba(43,18,40,.35)', 4);
  }
  function portrait(c, x, y, id) {
    box(c, x - 70, y - 72, 140, 150, 10, '#e0a04c', 8);
    box(c, x - 54, y - 56, 108, 118, 4, '#fff3dc', 6);
    c.save(); c.beginPath(); c.rect(x - 51, y - 53, 102, 112); c.clip();
    Cats.draw(c, id, x, y + 82, { look: 'down', mood: 'grump', size: 0.78 });
    c.restore();
  }
  function sky(c, y, from, to, fill, clouds) {
    c.fillStyle = fill; c.fillRect(from, y - 1600, to - from, 1600);
    for (const [x, up] of clouds) { oval(c, x, y - up, 70, 30, '#fff'); oval(c, x + 46, y - up - 16, 46, 30, '#fff'); oval(c, x - 40, y - up - 6, 40, 24, '#fff'); }
  }
  /** Repeat something along the wall, lined up with the room so it doesn't slide around. */
  function along(from, to, gap, fn) { for (let i = Math.floor(from / gap); i * gap < to + gap; i++) fn(i * gap, i); }

  // ------------------------------------------------------------------ the stages

  const LIST = {
    bathroom: {
      name: 'The Bathroom', ride: 'TOILET', car: 'toilet', raft: 'duck', seat: 46,
      wet: '#7cc4ff', splash: 'SPLOOSH!', dunk: 'sink', after: 'drip', streak: ['#fffdf8', INK],
      shade: '#0b5a6b', blocks: ['plant', 'towels', 'soap', 'cup'], music: { key: 0, lead: 'square' },
      floor: (c, odd) => tiles(c, odd, '#74dfdb', '#7be3de', '#aef2ee'),
      road(c) {
        box(c, 0, 4, WIDE, 92, 0, '#a5d8ff');
        scatter(5, 16, (x, y, k) => line(c, `M${x},${22 + y * 0.56} h${30 + k * 50}`, '#c6e8ff', 6));
        blobs(c, 3, 11, {}); blobs(c, 95, 12, {});
        scatter(6, 22, (x, y, k) => { oval(c, x, 18 + y * 0.64, 4 + k * 7, 4 + k * 7, 'rgba(255,255,255,.75)'); oval(c, x - 2, 16 + y * 0.64, 1.6 + k * 2, 1.6 + k * 2, '#fff'); });
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#3b8fe6');
        scatter(8, 26, (x, y, k) => line(c, `M${x},${22 + y * 0.6} q${14 + k * 8},-10 ${28 + k * 16},0`, k > 0.5 ? '#6fb8f8' : '#2f7bd0', 5));
        rails(c, '#fbf5ff', 14);
      },
      wall(c, y, from, to) {
        c.fillStyle = '#86e4e0'; c.fillRect(from, y - 1600, to - from, 1600);
        c.fillStyle = '#b4f3ef';
        along(from, to, 100, (x) => c.fillRect(x + 48, y - 1600, 5, 1600));
        for (let k = 1; k < 16; k++) c.fillRect(from, y - k * 100, to - from, 5);
        skirt(c, y, from, to, '#3fb3b5');
        for (const x of [120, 690, -480, 1300]) Art.draw(c, 'rail', x, y - 120);
      },
    },

    kitchen: {
      name: 'The Kitchen', ride: 'SOUP', car: 'pot', raft: 'cookie', seat: 14,
      wet: '#9a6442', splash: 'CHOCO-SPLAT!', dunk: 'sink', after: 'drip',
      shade: '#7a4a20', blocks: ['toaster', 'milk', 'tuna'], music: { key: 3, lead: 'triangle' },
      floor(c) {
        box(c, 0, 0, WIDE, 100.5, 0, '#fff3da');
        c.fillStyle = '#ffdcae';
        for (let i = 0; i < 16; i++) c.fillRect(i * 50, i % 2 ? 50 : 0, 50.5, 50.5);
      },
      road(c) {
        box(c, 0, 2, WIDE, 96, 0, '#fff4f1');
        c.fillStyle = 'rgba(255,104,112,.42)';
        for (let x = 0; x < WIDE; x += 50) c.fillRect(x, 2, 25, 96);
        for (let y = 2; y < 98; y += 48) c.fillRect(0, y, WIDE, 24);
        const lace = { gap: 25, r: [15, 15.1], edge: '#e98a8f', soft: null };
        c.save(); c.beginPath(); c.rect(0, -PAD, WIDE, PAD + 4); c.rect(0, 96, WIDE, PAD); c.clip();
        blobs(c, 2, 1, lace); blobs(c, 98, 2, lace); c.restore();
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#80513a');
        scatter(9, 24, (x, y, k) => line(c, `M${x},${22 + y * 0.6} q${16 + k * 10},-11 ${32 + k * 18},0`, k > 0.4 ? '#a06a4a' : '#6c4230', 6));
        scatter(4, 9, (x, y) => box(c, x, 24 + y * 0.5, 15, 13, 5, '#fff3ea'));
        rails(c, '#dfe5f2', 13);
      },
      wall(c, y, from, to, number) { papered(c, y, from, to, ['#ffc9b0', '#ffdccb', '#d98a6a'], number); },
    },

    livingroom: {
      name: 'The Floor Is Lava', ride: 'VACUUM', car: 'vacuum', raft: 'cushion', seat: 22,
      wet: '#ff8a3c', splash: 'HOT HOT HOT!', dunk: 'launch', after: 'smoke', streak: ['#7e4fd6', null],
      shade: '#5a2f1c', blocks: ['books', 'lamp', 'cactus', 'plant'], music: { key: -4, lead: 'sawtooth' },
      floor(c, odd) {
        box(c, 0, 0, WIDE, 100, 0, odd ? '#e3aa6b' : '#dda262');
        for (const y of [0, 50]) line(c, `M0,${y} H${WIDE}`, '#c48848', 4);
        for (let i = 0; i < 4; i++) line(c, `M${i * 200 + (odd ? 60 : 140)},0 v50 M${i * 200 + (odd ? 160 : 30)},50 v50`, '#c48848', 4);
        scatter(odd ? 21 : 22, 10, (x, y, k) => line(c, `M${x},${8 + y * 0.84} h${20 + k * 40}`, 'rgba(150,90,40,.28)', 3));
      },
      road(c) {
        box(c, 0, 0, WIDE, 100, 0, '#6fcd80');
        for (let x = 8; x < WIDE; x += 20) line(c, `M${x},-2 v-9 M${x},102 v9`, '#fff0cf', 6);
        line(c, `M0,0 H${WIDE} M0,100 H${WIDE}`, '#3e9c55', 5);
        box(c, 0, 13, WIDE, 74, 0, '#747a96');
        line(c, `M0,13 H${WIDE} M0,87 H${WIDE}`, '#fff', 4);
        for (let x = 20; x < WIDE; x += 100) line(c, `M${x},50 h50`, '#ffe36e', 7);
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#ff6a2e');
        scatter(3, 20, (x, y, k) => oval(c, x, 16 + y * 0.7, 18 + k * 32, 6 + k * 8, k > 0.5 ? '#ff9a34' : '#f04a22'));
        scatter(13, 11, (x, y, k) => oval(c, x, 22 + y * 0.6, 7 + k * 15, 3 + k * 5, '#ffe14d'));
        const crust = { gap: 32, r: [16, 27], fill: '#6d3a45', edge: INK, soft: '#8a4d55' };
        blobs(c, 0, 31, crust); blobs(c, 100, 32, crust);
      },
      wall(c, y, from, to, number) { papered(c, y, from, to, ['#b9a7ee', '#cbbcf7', '#7f68c4'], number); },
    },

    garden: {
      name: 'The Backyard', ride: 'TRASH', car: 'bin', raft: 'lily', seat: 4,
      wet: '#58c8dc', splash: 'SPLOOSH!', dunk: 'sink', after: 'drip',
      shade: '#1f5a2c', blocks: ['bush', 'gnome', 'mushroom'], music: { key: 5, lead: 'square' },
      floor(c, odd) {
        box(c, 0, 0, WIDE, 100.5, 0, odd ? '#8edb69' : '#84d25f');
        scatter(odd ? 41 : 42, 14, (x, y) => line(c, `M${x},${10 + y * 0.8} l-5,-9 m5,9 l1,-12 m-1,12 l7,-8`, '#63b445', 4));
        scatter(odd ? 43 : 44, 5, (x, y, k) => {
          for (let i = 0; i < 5; i++) oval(c, x + Math.cos(i * 1.256) * 5, 14 + y * 0.7 + Math.sin(i * 1.256) * 5, 4, 4, k > 0.5 ? '#fff' : '#ffc6e0');
          oval(c, x, 14 + y * 0.7, 3.4, 3.4, '#ffd43d');
        });
      },
      road(c) {
        box(c, 0, 2, WIDE, 96, 0, '#e8c791');
        scatter(51, 26, (x, y, k) => oval(c, x, 14 + y * 0.72, 5 + k * 13, 3 + k * 6, k > 0.5 ? '#f3dab0' : '#d2ab72'));
        const grass = { gap: 26, r: [15, 24], fill: '#70c750', edge: '#4d9d37', soft: '#8edb69' };
        blobs(c, 0, 52, grass); blobs(c, 100, 53, grass);
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#45b7d2');
        scatter(61, 24, (x, y, k) => line(c, `M${x},${22 + y * 0.58} q${14 + k * 8},-9 ${28 + k * 16},0`, k > 0.5 ? '#86dcec' : '#339fbd', 5));
        const stones = { gap: 40, r: [18, 25], fill: '#b7bfd0', edge: INK, soft: '#d3d9e6' };
        blobs(c, 0, 62, stones); blobs(c, 100, 63, stones);
      },
      wall(c, y, from, to) {
        sky(c, y, from, to, '#a8e4ff', [[-380, 260], [90, 230], [720, 280], [1240, 240]]);
        along(from, to, 60, (x) => path(c, `M${x + 3},${y} v-110 l27,-26 l27,26 v110Z`, '#e8b578', 6));
        line(c, `M${from},${y - 34} H${to} M${from},${y - 84} H${to}`, '#c98d52', 9);
      },
    },

    beach: {
      name: 'The Beach', ride: 'FLAMINGO', car: 'flamingo', raft: 'turtle', seat: 22,
      wet: '#6fe0e6', splash: 'SALTY!', dunk: 'sink', after: 'drip',
      shade: '#8a5a20', blocks: ['umbrella', 'sandcastle', 'palm'], music: { key: 7, lead: 'triangle' },
      floor(c, odd) {
        box(c, 0, 0, WIDE, 100.5, 0, odd ? '#ffe5ab' : '#fddc9b');
        scatter(odd ? 71 : 72, 26, (x, y, k) => oval(c, x, 6 + y * 0.88, 2 + k * 2, 2 + k * 1.4, '#eabf76'));
        scatter(odd ? 73 : 74, 3, (x, y, k) => {
          if (k > 0.5) { starPath(c, x, 20 + y * 0.6, 13, 0.5, k * 6); pen(c, '#ff9f7d', 4); }
          else { path(c, `M${x - 12},${26 + y * 0.5} q12,-24 24,0 q-12,8 -24,0Z`, '#ffd9e4', 4); line(c, `M${x},${14 + y * 0.5} v13`, '#e79ab4', 3); }
        });
      },
      road(c) {
        for (let i = 0; i < 20; i++) { box(c, i * 40, 0, 40, 100, 0, i % 2 ? '#d59b61' : '#dea76f'); line(c, `M${i * 40},6 V94`, '#a9713e', 4); oval(c, i * 40 + 20, 17, 3, 3, '#8a5a30'); oval(c, i * 40 + 20, 83, 3, 3, '#8a5a30'); }
        for (const y of [0, 100]) { line(c, `M0,${y} H${WIDE}`, INK, 15); line(c, `M0,${y} H${WIDE}`, '#fff0cf', 7); for (let x = 10; x < WIDE; x += 20) line(c, `M${x - 3},${y + 3} l6,-6`, '#c99a5c', 3); }
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#2fc3d6');
        scatter(75, 24, (x, y, k) => line(c, `M${x},${24 + y * 0.56} q${12 + k * 10},-10 ${24 + k * 20},0 q${12 + k * 6},10 ${22 + k * 12},0`, k > 0.45 ? '#8bf0ef' : '#1ea6bf', 5));
        const surf = { gap: 36, r: [18, 30], edge: '#8fe6ea', soft: '#e3fbfb' };
        blobs(c, 0, 76, surf); blobs(c, 100, 77, surf);
      },
      wall(c, y, from, to) {
        sky(c, y, from, to, '#8fdcff', [[-420, 330], [60, 300], [960, 340], [1360, 300]]);
        starPath(c, 700, y - 290, 86, 0.72, 0, 12); pen(c, '#ffb62e', 7);
        oval(c, 700, y - 290, 54, 54, '#ffe14d', 7);
        box(c, from, y - 150, to - from, 150, 0, '#2fb4d6');
        line(c, `M${from},${y - 150} H${to}`, '#fff', 6);
        along(from, to, 130, (x, i) => line(c, `M${x},${y - 112 + (i % 2) * 40} q20,-14 40,0`, '#8bf0ef', 6));
        for (const [x, f] of [[-300, '#ff6f91'], [130, '#fff'], [1180, '#ffd43d']]) {
          path(c, `M${x},${y - 136} L${x},${y - 236} L${x + 58},${y - 150}Z`, f, 7);
          path(c, `M${x - 44},${y - 132} H${x + 62} L${x + 40},${y - 104} H${x - 26}Z`, '#a8643c', 7);
        }
      },
    },

    snow: {
      name: 'Snow Day', ride: 'SLEIGH', car: 'sleigh', raft: 'floe', seat: 14,
      wet: '#a9d8f5', splash: 'BRRRRR!', dunk: 'sink', after: 'shiver',
      shade: '#3d6da6', blocks: ['snowman', 'pine', 'present'], music: { key: 12, lead: 'triangle' },
      floor(c, odd) {
        box(c, 0, 0, WIDE, 100.5, 0, odd ? '#f1f8ff' : '#e6f2fd');
        scatter(odd ? 81 : 82, 9, (x, y, k) => line(c, `M${x},${14 + y * 0.74} q${18 + k * 16},9 ${36 + k * 32},0`, '#cbe1f5', 5));
        scatter(odd ? 83 : 84, 7, (x, y) => { starPath(c, x, 12 + y * 0.76, 7, 0.32, 0, 4); c.fillStyle = '#b8d6f2'; c.fill(); });
      },
      road(c) {
        box(c, 0, 0, WIDE, 100, 0, '#a9dcf6');
        scatter(85, 20, (x, y, k) => line(c, `M${x},${20 + y * 0.6} q${20 + k * 30},${k * 16 - 8} ${46 + k * 60},${k * 10 - 5}`, k > 0.4 ? '#d9f2ff' : '#86c5e8', 5));
        const bank = { gap: 38, r: [20, 32], fill: '#fff', edge: '#9cc3e6', soft: '#e3f0fc' };
        blobs(c, 0, 86, bank); blobs(c, 100, 87, bank);
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#2b69b0');
        scatter(88, 22, (x, y, k) => line(c, `M${x},${24 + y * 0.56} q${14 + k * 8},-9 ${28 + k * 16},0`, k > 0.5 ? '#6aa5e0' : '#235a9b', 5));
        const shelf = { gap: 36, r: [18, 28], fill: '#e9f6ff', edge: INK, soft: '#c3e2f8' };
        blobs(c, 0, 89, shelf); blobs(c, 100, 90, shelf);
      },
      wall(c, y, from, to) {
        c.fillStyle = '#32477f'; c.fillRect(from, y - 1600, to - from, 1600);
        const rnd = dice(91);
        along(-1200, 2200, 62, (x) => { const up = 180 + rnd() * 560, r = 3 + rnd() * 5; oval(c, x + rnd() * 50, y - up, r, r, '#fff'); });
        oval(c, 120, y - 330, 50, 50, '#fff6cf', 7); oval(c, 104, y - 342, 10, 8, '#eadfa8'); oval(c, 136, y - 318, 13, 10, '#eadfa8');
        for (const [x, w] of [[-520, 340], [160, 300], [760, 360], [1330, 320]]) {
          path(c, `M${x - w},${y} L${x},${y - 250} L${x + w},${y}Z`, '#7f9bd0', 7);
          path(c, `M${x - w * 0.36},${y - 160} L${x},${y - 250} L${x + w * 0.36},${y - 160} L${x + w * 0.16},${y - 176} L${x},${y - 150} L${x - w * 0.18},${y - 180}Z`, '#fff', 6);
        }
        along(from, to, 150, (x, i) => Art.draw(c, 'pine', x + 40, y + 4, { sx: 0.8, sy: 0.7 + (Math.abs(i) % 3) * 0.12 }));
      },
    },

    haunted: {
      name: 'The Haunted House', ride: 'PUMPKIN', car: 'pumpkin', raft: 'ghost', seat: 26,
      wet: '#86ea4a', splash: 'EWWW, SLIME!', dunk: 'sink', after: 'drip',
      shade: '#21103f', blocks: ['tomb', 'candles', 'potion'], music: { key: -3, lead: 'square', minor: true },
      floor(c, odd) {
        box(c, 0, 0, WIDE, 100, 0, odd ? '#a28bd0' : '#9880c8');
        for (const y of [0, 50]) line(c, `M0,${y} H${WIDE}`, '#775fab', 4);
        for (let i = 0; i < 4; i++) line(c, `M${i * 200 + (odd ? 40 : 120)},0 v50 M${i * 200 + (odd ? 150 : 60)},50 v50`, '#775fab', 4);
        scatter(odd ? 101 : 102, 5, (x, y, k) => line(c, `M${x},${10 + y * 0.6} l${8 + k * 8},9 l-5,8 l10,7`, '#7a62ae', 3.5));
      },
      road(c) {
        box(c, 0, 0, WIDE, 100, 0, '#c43a58');
        for (let x = 40; x < WIDE; x += 80) { path(c, `M${x},28 l24,22 l-24,22 l-24,-22Z`, '#d95672'); oval(c, x + 40, 50, 6, 6, '#e9849a'); }
        for (const y of [3, 87]) { box(c, 0, y, WIDE, 10, 0, '#ffcf4d'); line(c, `M0,${y} H${WIDE} M0,${y + 10} H${WIDE}`, '#8f2440', 4); }
        for (let x = 8; x < WIDE; x += 16) line(c, `M${x},-1 v-9 M${x},101 v9`, '#ffcf4d', 5);
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#62cf38');
        scatter(103, 20, (x, y, k) => oval(c, x, 22 + y * 0.58, 14 + k * 28, 5 + k * 6, k > 0.5 ? '#86ea4a' : '#4cb62c'));
        scatter(104, 12, (x, y, k) => { oval(c, x, 24 + y * 0.54, 6 + k * 6, 6 + k * 6, '#a9f77a', 3); oval(c, x - 2, 21 + y * 0.54, 2, 2, '#fff'); });
        const stones = { gap: 44, r: [22, 29], fill: '#6f6390', edge: INK, soft: '#877aa9' };
        blobs(c, 0, 105, stones); blobs(c, 100, 106, stones);
      },
      wall(c, y, from, to, number) {
        papered(c, y, from, to, ['#4a3578', '#56408a', '#2e1f52'], number, () => {
          for (const x of [-180, 960]) {                       // eyes in the dark
            path(c, `M${x - 50},${y - 14} V${y - 130} C${x - 50},${y - 200} ${x + 50},${y - 200} ${x + 50},${y - 130} V${y - 14}Z`, '#1b0f36', 8);
            oval(c, x - 17, y - 112, 11, 13, '#ffe14d'); oval(c, x + 17, y - 112, 11, 13, '#ffe14d'); oval(c, x - 15, y - 112, 4, 9, INK); oval(c, x + 15, y - 112, 4, 9, INK);
          }
          along(from, to, 260, (x) => line(c, `M${x},${y - 420} q60,60 130,0 q60,60 130,0 M${x + 65},${y - 392} v70`, 'rgba(255,255,255,.35)', 4));
        });
      },
    },

    space: {
      name: 'Outer Space', ride: 'SPACESHIP', car: 'ufo', raft: 'rock', seat: 14,
      wet: '#c9b6ff', splash: 'TO THE MOOOON!', dunk: 'drift', after: 'drip',
      shade: '#120d33', blocks: ['rocket', 'alien', 'flag'], music: { key: 2, lead: 'sawtooth' },
      floor(c, odd) {
        box(c, 0, 0, WIDE, 100.5, 0, odd ? '#cfcbe6' : '#c6c1e0');
        scatter(odd ? 111 : 112, 8, (x, y, k) => { oval(c, x, 14 + y * 0.72, 12 + k * 22, 6 + k * 10, '#aaa3cd'); oval(c, x + 2, 17 + y * 0.72, 9 + k * 18, 4 + k * 7, '#b9b3d8'); });
      },
      road(c) {
        box(c, 0, 0, WIDE, 100, 0, '#2d2560');
        ['#ff5a8a', '#ff9f3d', '#ffe14d', '#6bdc6f', '#49b6ff', '#b98cf5'].forEach((f, i) => { c.fillStyle = f; c.globalAlpha = 0.85; c.fillRect(0, 16 + i * 11.4, WIDE, 11.6); c.globalAlpha = 1; });
        for (let x = 0; x < WIDE; x += 100) line(c, `M${x + 20},50 h36`, 'rgba(255,255,255,.75)', 6);
        for (const [y, f] of [[5, '#7df3ff'], [95, '#ff8ae0']]) { line(c, `M0,${y} H${WIDE}`, INK, 15); line(c, `M0,${y} H${WIDE}`, f, 7); }
      },
      river(c) {
        box(c, 0, 0, WIDE, 100, 0, '#1a1445');
        scatter(113, 7, (x, y, k) => oval(c, x, 20 + y * 0.6, 40 + k * 50, 10 + k * 14, k > 0.5 ? 'rgba(150,90,220,.35)' : 'rgba(70,120,230,.3)'));
        scatter(114, 44, (x, y, k) => oval(c, x, 10 + y * 0.8, 1.4 + k * 2, 1.4 + k * 2, k > 0.7 ? '#ffe98a' : '#fff'));
        scatter(115, 6, (x, y) => { starPath(c, x, 20 + y * 0.6, 9, 0.25, 0, 4); c.fillStyle = '#fff'; c.fill(); });
        rails(c, '#a79be0', 12);
      },
      wall(c, y, from, to) {
        c.fillStyle = '#1a1445'; c.fillRect(from, y - 1600, to - from, 1600);
        const rnd = dice(116);
        along(-1400, 2400, 9, (x, i) => { const up = 40 + rnd() * 720, r = 1.6 + rnd() * 3; oval(c, x + rnd() * 9, y - up, r, r, i % 5 ? '#fff' : '#ffe98a'); });
        oval(c, 90, y - 190, 74, 74, '#4aa8f0', 7);
        c.save(); c.beginPath(); c.arc(90, y - 190, 70, 0, 7); c.clip();
        oval(c, 60, y - 220, 40, 24, '#6bdc6f'); oval(c, 122, y - 166, 34, 28, '#6bdc6f'); oval(c, 58, y - 142, 26, 14, '#6bdc6f'); c.restore();
        oval(c, 90, y - 190, 74, 74, null, 7);
        for (const [x, up, f, ring] of [[740, 200, '#ff9f5a', '#ffe0a8'], [-420, 220, '#ff8fc0', '#ffd0e6'], [1290, 230, '#8ce0ff', '#e0f6ff']]) {
          oval(c, x, y - up, 56, 56, f, 7);
          c.save(); c.translate(x, y - up); c.rotate(-0.3);
          c.beginPath(); c.ellipse(0, 6, 98, 24, 0, -0.25, Math.PI + 0.25); c.lineWidth = 20; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = ring; c.stroke();
          c.restore();
        }
        skirt(c, y, from, to, '#8f86c9');
      },
    },
  };

  return { LIST, of: (world) => LIST[world.room.theme], dash: dashGround, WIDE, PAD };
})();

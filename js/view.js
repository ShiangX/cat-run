/* Draws the world. It reads the rules' state and listens to their events, and never changes them.
 * One tile is 100 units. Row r is centred on y = -100r, so "up the screen" is negative y.
 */
const View = (() => {
  'use strict';

  const { INK, path, line, oval, box } = Art;
  const { COLS, BASKET } = Rules;
  const FEET = 26;              // how far below the middle of a row things stand
  const WIDE = 800;             // floor patterns repeat every eight tiles
  const PAD = 18;               // and spill this far into the rows above and below

  // ------------------------------------------------------------------ the four rooms

  const THEMES = {
    bathroom: {
      name: 'The Bathroom', car: 'toilet', raft: 'duck', seat: 46, wet: '#7cc4ff', shade: '#0b5a6b',
      blocks: ['plant', 'towels', 'soap', 'cup'], wall: ['#86e4e0', '#b4f3ef', '#3fb3b5'], splash: 'SPLOOSH!',
    },
    kitchen: {
      name: 'The Kitchen', car: 'pot', raft: 'cookie', seat: 14, wet: '#9a6442', shade: '#7a4a20',
      blocks: ['toaster', 'milk', 'tuna'], wall: ['#ffc9b0', '#ffdccb', '#d98a6a'], splash: 'CHOCO-SPLAT!',
    },
    livingroom: {
      name: 'The Floor Is Lava', car: 'vacuum', raft: 'cushion', seat: 22, wet: '#ff8a3c', shade: '#5a2f1c',
      blocks: ['books', 'lamp', 'cactus', 'plant'], wall: ['#b9a7ee', '#cbbcf7', '#7f68c4'], splash: 'HOT HOT HOT!',
    },
    garden: {
      name: 'The Backyard', car: 'bin', raft: 'lily', seat: 4, wet: '#58c8dc', shade: '#1f5a2c',
      blocks: ['bush', 'gnome', 'mushroom'], wall: ['#a8e4ff', '#c4eeff', '#c98d52'], splash: 'SPLOOSH!',
    },
  };

  const dice = (seed) => Rules.seeded(seed);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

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

  // Each paints one row, 800 units long and 100 tall, that joins up with itself end to end.
  const GROUND = {
    bathroom: {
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
    },
    kitchen: {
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
    },
    livingroom: {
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
    },
    garden: {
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
    },
  };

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

  // ------------------------------------------------------------------ state

  let canvas, ctx;
  let W = 0, H = 0, dpr = 1, tile = 60, u = 1;
  let strips = new Map();
  const cam = { y: -1.2, shake: 0, set: false };
  let bits = [];                // particles
  let words = [];               // BONK!
  let flying = [];              // launched toilets
  let trails = [[], []];
  let picks = ['biscuit', 'mochi'];
  let clock = 0;
  let iris = 1;                 // 1 is wide open, 0 is closed

  function init(el) {
    canvas = el;
    ctx = canvas.getContext('2d');
    resize();
    addEventListener('resize', resize);
  }

  function resize() {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    tile = Math.min(W / 9.3, H / 8.6);
    u = tile / 100;
    Art.setZoom(u * dpr);
    strips.clear();
  }

  function strip(theme, kind, odd = 0) {
    const key = `${theme}/${kind}/${odd}`;
    let s = strips.get(key);
    if (!s) {
      s = document.createElement('canvas');
      const k = u * dpr;
      s.width = Math.round(WIDE * k);
      s.height = Math.ceil((100 + PAD * 2) * k);
      const c = s.getContext('2d');
      c.scale(s.width / WIDE, k);
      c.translate(0, PAD);
      (kind === 'dash' ? dashGround : GROUND[theme][kind])(c, odd);
      strips.set(key, s);
    }
    return s;
  }

  function layStrip(s, y, shift, from, to, overlap) {
    const top = overlap ? PAD : 0;
    const start = Math.floor((from - shift) / WIDE) * WIDE + shift;
    const k = s.height / (100 + PAD * 2);
    for (let x = start; x < to; x += WIDE) {
      ctx.drawImage(s, 0, (PAD - top) * k, s.width, (100 + top * 2) * k, x, y - 50 - top, WIDE + 0.6, 100 + top * 2 + (overlap ? 0 : 0.6));
    }
  }

  // ------------------------------------------------------------------ particles and words

  function burst(x, y, n, make) {
    for (let i = 0; i < n && bits.length < 420; i++) bits.push({ x, y, t: 0, life: 0.9, g: 900, r: 8, spin: 0, turn: 0, shape: 'dot', colour: '#fff', ...make(i) });
  }
  const spray = (speed, up = 0) => {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - up };
  };
  const PARTY = ['#ff5a6e', '#ffd43d', '#49b6ff', '#6bdc6f', '#b98cf5', '#ff9fcb'];
  const confetti = (x, y, n) => burst(x, y, n, () => ({ ...spray(620, 380), shape: 'paper', colour: pick(PARTY), life: 1.7, r: 9, spin: (Math.random() - 0.5) * 14 }));

  function word(text, x, y, { colour = '#fff', size = 46, life = 1 } = {}) {
    words.push({ text, x, y, t: 0, colour, size, life, lean: (Math.random() - 0.5) * 0.24 });
  }

  const place = (p) => { const at = Rules.pose(p); return [at.x * 100, -at.y * 100 - at.lift * 100]; };

  // What each event looks like.
  const SHOW = {
    hop: (e, x, y) => burst(x, y + FEET, 4, () => ({ ...spray(90, 20), colour: 'rgba(255,255,255,.8)', r: 7, life: 0.35, g: 0 })),
    fish(e, x, y) {
      burst(x, y - 20, 9, () => ({ ...spray(260, 120), shape: 'star', colour: '#ffd43d', r: 9, life: 0.6 }));
      word(pick(['yum!', 'nom!', 'crunch!', 'fishy!', 'mine!']), x, y - 130, { size: 32, colour: '#ffe36e', life: 0.7 });
      if (e.full) word('MEGA MEOW READY!', BASKET * 100, y - 210, { size: 50, colour: '#ffd43d', life: 1.6 });
    },
    catnip(e, x, y) { word('ZOOMIES!!!', x, y - 150, { size: 64, colour: '#8cf06a', life: 1.4 }); confetti(x, y - 40, 24); },
    box(e, x, y) { word('IF I FITS, I SITS', x, y - 150, { size: 38, colour: '#f3d9ad', life: 1.4 }); },
    boxpop(e, x, y) {
      word(pick(['MY BOX!', 'BOX DOWN!', 'NOOO, BOXY!']), x, y - 150, { size: 46, colour: '#f3d9ad' });
      burst(x, y - 20, 14, () => ({ ...spray(480, 250), shape: 'paper', colour: pick(['#d49c5b', '#e8bd84', '#b57f42']), r: 15, life: 1.1, spin: 9 }));
    },
    heart(e, x, y) { word('+1 LIFE', x, y - 140, { colour: '#ff8fa6' }); burst(x, y - 30, 10, () => ({ ...spray(240, 200), shape: 'heart', colour: '#ff5a7a', r: 11 })); },
    cucumber(e, x, y) {
      word(pick(['CUCUMBER!!!', 'NOPE NOPE NOPE', 'WHAT IS THAT']), x, y - 130, { size: 56, colour: '#9be27c', life: 1.3 });
      burst(x, y + 10, 16, () => ({ ...spray(420, 160), colour: '#fff', r: 11, life: 0.5, g: 0 }));
      cam.shake = 0.3;
    },
    bonk(e, x, y, world) {
      const roller = world.room.rows[e.p.row].kind === 'dash';
      word(pick(roller ? ['FLATTENED!', 'STEAMROLLED!', 'PANCAKE CAT!'] : ['BONK!', 'BEEP BEEP!', 'MOVE IT, FURBALL!', 'HONK!']), x, y - 130, { size: 62, colour: '#ff7a8c', life: 1.2 });
      burst(x, y - 40, 16, () => ({ ...spray(560, 200), shape: 'star', colour: pick(['#ffd43d', '#fff']), r: 14, life: 0.8 }));
      cam.shake = 0.45;
    },
    splash(e, x, y, world) {
      const th = THEMES[world.room.theme];
      word(th.splash, x, y - 140, { size: 60, colour: world.room.theme === 'livingroom' ? '#ffd43d' : '#c9ecff', life: 1.2 });
      burst(x, y, 34, () => ({ ...spray(420, 420), colour: pick([th.wet, '#fff', th.wet]), r: 12, life: 0.95 }));
    },
    board: (e, x, y, world) => burst(x, y + 26, 8, () => ({ ...spray(170, 120), colour: THEMES[world.room.theme].wet, r: 7, life: 0.45 })),
    skim: (e, x, y, world) => burst(x, y + 20, 10, () => ({ ...spray(260, 180), colour: THEMES[world.room.theme].wet, r: 8, life: 0.5 })),
    mat: (e, x, y) => burst(x, y + 20, 5, () => ({ ...spray(110, 40), colour: '#ffb0ae', r: 8, life: 0.4, g: 100 })),
    leap: (e, x, y) => word(pick(['wheee!', 'yahoo!', 'coming through!', 'scuse me!']), x + 40, y - 230, { size: 34, life: 0.8 }),
    smash(e) {
      flying.push({ x: e.x * 100, y: -e.row * 100, t: 0, vx: (Math.random() - 0.5) * 900, spin: (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 6) });
      burst(e.x * 100, -e.row * 100 - 40, 10, () => ({ ...spray(420, 150), shape: 'star', colour: '#ffd43d', r: 12, life: 0.6 }));
      if (Math.random() < 0.5) word(pick(['AAAAH!', 'MY TOILET!', 'BYE!', 'SORRYYY!']), e.x * 100, -e.row * 100 - 120, { size: 36, life: 0.8 });
    },
    meow: (e, x, y) => word(pick(['mew', 'mrrp?', 'meow', 'prrt!', 'mow', 'MEOW.', 'mrow?', 'blep']), x + 50, y - 140, { size: 36, life: 0.8 }),
    megameow(e, x, y) { word('MEEEOOOWWW!!!', BASKET * 100, y - 190, { size: 92, colour: '#ffd43d', life: 1.7 }); cam.shake = 0.9; },
    clear(e, x, y, world) { confetti(BASKET * 100 - 160, y - 80, 45); confetti(BASKET * 100 + 160, y - 80, 45); },
    bubble: (e, x, y) => word('wait for meee!', x, y - 150, { size: 38, colour: '#c9ecff', life: 1.2 }),
    pop: (e, x, y) => burst(x, y - 50, 14, () => ({ ...spray(300, 0), colour: '#d8f3ff', r: 7, life: 0.4, g: 0 })),
    out: (e, x, y) => word('so sleepy...', x, y - 140, { size: 40 }),
  };

  function on(e, world) {
    const show = SHOW[e.type];
    if (!show) return;
    const [x, y] = e.p ? place(e.p) : [0, 0];
    show(e, x, y, world);
  }

  function enterRoom() { bits = []; words = []; flying = []; trails = [[], []]; cam.set = false; }

  // ------------------------------------------------------------------ drawing the world

  function block(world, look) {
    const list = THEMES[world.room.theme].blocks;
    return list[look % list.length];
  }

  /** The same scenery every time for the same spot. Null for a bare one. */
  function scenery(row, col, chance) {
    const rnd = dice(Math.imul(row + 500, 73856093) ^ Math.imul(col + 500, 19349663));
    return rnd() < chance ? Math.floor(rnd() * 1000) : null;
  }

  function shadow(x, y, rx, k = 1) { oval(ctx, x, y, rx * k, rx * 0.26 * k, 'rgba(20,20,60,.17)'); }

  function drawThing(thing, x, y, col) {
    const wave = Math.sin(clock * 3 + col * 1.7);
    if (thing.kind === 'block') return;
    shadow(x, y + 8, 26, 1 - wave * 0.08);
    if (thing.kind === 'cucumber') return Art.draw(ctx, 'cucumber', x, y + 6, { sx: 1 + wave * 0.02 });
    if (thing.kind === 'fish' || thing.kind === 'heart') {
      oval(ctx, x, y - 22, 38 + wave * 3, 32 + wave * 3, 'rgba(255,255,255,.24)');
      return Art.draw(ctx, thing.kind, x, y - 22 + wave * 5, { turn: wave * 0.08 });
    }
    Art.starPath(ctx, x, y - 32, 56 + wave * 4, 0.72, clock * 0.7, 9);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
    Art.draw(ctx, thing.kind === 'box' ? 'crate' : 'catnip', x, y + 2 + wave * 3, { turn: wave * 0.05 });
  }

  function drawCar(world, row, r, car, i) {
    const x = car.x * 100, y = -r * 100 + 34;
    const high = Rules.carLift(row, car.x);
    const rise = Rules.carLift(row, car.x + row.dir * 0.15) - high;
    shadow(x, y, 74, 1 - high * 0.25);
    if (high < 0.1) {
      for (let k = 0; k < 3; k++) {
        const long = 34 + 22 * Math.sin(clock * 13 + k * 2 + i);
        const bx = x - row.dir * (102 + k * 6), by = y - 74 + k * 24;
        line(ctx, `M${bx},${by} h${-row.dir * long}`, 'rgba(255,255,255,.85)', 7);
      }
    }
    Art.draw(ctx, THEMES[world.room.theme].car, x, y - high * 100 - Math.abs(Math.sin(clock * 11 + i * 2)) * 4, {
      flip: row.dir < 0, turn: -row.dir * rise * 1.1 + Math.sin(clock * 11 + i) * 0.02,
    });
  }

  function drawRaft(world, row, r, raft, busy) {
    const th = THEMES[world.room.theme];
    for (let i = 0; i < raft.len; i++) {
      const x = (raft.x + i) * 100;
      const dip = busy.has(raft) && busy.get(raft).has(i) ? 7 : 0;
      const y = -r * 100 + 24 + Math.sin(clock * 2.6 + i * 1.3 + r) * 3 + dip;
      Art.draw(ctx, th.raft, x, y, { flip: row.dir < 0 });
      if (th.raft === 'duck') {
        for (const [dx, dy, s] of [[-34, 0, 17], [-10, 5, 20], [18, 3, 19], [40, -1, 13]]) oval(ctx, x + dx, y + dy, s, s * 0.52, '#fff');
        oval(ctx, x + 6, y + 9, 40, 5, '#d9ecff');
      }
    }
  }

  function drawDash(world, row, r) {
    const y = -r * 100;
    const roll = row.roller;
    if (roll.kind === 'warn') {
      const on = Math.floor(clock * 8) % 2;
      ctx.fillStyle = on ? 'rgba(255,60,80,.5)' : 'rgba(255,60,80,.2)';
      ctx.fillRect(-3000, y - 34, 7000, 68);
      for (const cx of [0, 4, 8]) {
        const k = 1 + on * 0.16;
        path(ctx, `M${cx * 100},${y - 40 * k} L${cx * 100 + 42 * k},${y + 32 * k} L${cx * 100 - 42 * k},${y + 32 * k}Z`, '#ffd43d', 7);
        line(ctx, `M${cx * 100},${y - 10} v18 M${cx * 100},${y + 21} v1`, INK, 9);
      }
    }
    if (roll.kind !== 'roll') return;
    const x = roll.x * 100;
    if (world.room.theme === 'bathroom') {
      const from = row.dir > 0 ? -1200 : 2000;
      box(ctx, Math.min(from, x), y + 6, Math.abs(x - from), 34, 0, '#fffdf8');
      line(ctx, `M${from},${y + 6} H${x} M${from},${y + 40} H${x}`, INK, 5);
    }
    if (world.room.theme === 'livingroom') line(ctx, `M${row.dir > 0 ? -1200 : 2000},${y + 34} H${x}`, '#7e4fd6', 9);
    shadow(x, y + 38, 86);
    Art.draw(ctx, `roll-${world.room.theme}`, x, y - 58 - Math.abs(Math.sin(x * 0.012)) * 14, { turn: x / 98 });
  }

  function drawPlayer(world, p, still = false) {
    const s = p.state;
    if (s.kind === 'out') return;
    const id = picks[p.seat];
    const at = Rules.pose(p);
    // two cats on one tile budge over so you can see them both
    const snug = world.players.some((q) => q !== p && q.state.kind !== 'out' && Math.hypot(Rules.pose(q).x - at.x, Rules.pose(q).y - at.y) < 0.3);
    const x = at.x * 100 + (snug ? (p.seat ? 26 : -26) : 0);
    const ground = -at.y * 100 + FEET;
    const row = world.room.rows[p.row];
    const theme = THEMES[world.room.theme];

    if (s.kind === 'nap') {
      const breath = Math.sin(clock * 2.4);
      const settle = Math.min(1, world.phase.t * 3);
      Cats.draw(ctx, id, x - 6, ground - 34 - (1 - settle) * 60, { parts: 'head', mood: 'sleep', tilt: 0.2 + breath * 0.02, bob: breath * 5, t: clock });
      return;
    }
    if (s.kind === 'oops') return drawOops(world, p, s, x, ground, id, theme);

    const trail = trails[p.seat];
    if (p.zoom > 0) drawRainbow(trail);

    let mood = 'happy';
    if (Math.sin(clock * 0.9 + p.seat * 2) > 0.985) mood = 'blink';
    if (p.soggy > 0) mood = 'grump';
    if (p.zoom > 0) mood = 'zoom';
    if (p.meow > 0) mood = 'meow';

    let look = p.face, sx = 1, sy = 1, turn = 0, tilt = 0, bob = Math.sin(clock * 3.2 + p.seat) * 2.5;
    let lift = at.lift * 100, stride = 0;
    if (s.kind === 'hop') {
      const stretch = Math.sin(Math.PI * at.k);
      if (s.high > 1) {
        mood = 'shock'; look = 'down'; turn = at.k * Math.PI * 4;
      } else {
        sy = 0.9 + stretch * 0.22; sx = 1.08 - stretch * 0.16;
        stride = stretch * (p.hops % 2 ? 1 : -1);        // left foot, right foot
        if (look === 'up' || look === 'down') turn = stride * 0.09;
      }
      tilt = 0; bob = -stretch * 8;
    } else if (s.kind === 'bubble') {
      look = 'down'; mood = 'joy'; turn = Math.sin(clock * 5) * 0.2;
    } else {
      if (world.phase.kind === 'clear') { look = 'down'; mood = 'joy'; lift += Math.abs(Math.sin(clock * 9)) * 22; }
      else if (p.idle > (still ? 0 : 1.1)) {                        // left alone, a cat turns around and stares at you
        look = 'down';
        tilt = Math.sin(clock * 1.4) * 0.07;
        if (!still && p.idle > 9 && p.meow <= 0) { mood = 'sleep'; tilt = 0.14; }
      }
      const thump = Math.max(0, 1 - p.idle * 9);
      sy *= 1 - thump * 0.13; sx *= 1 + thump * 0.13;
      if (p.zoom > 0) { bob += Math.sin(clock * 40) * 3; tilt += Math.sin(clock * 31) * 0.05; }
    }
    if (p.meow > 0) tilt -= 0.12;
    if (p.ride) lift += theme.seat - Math.sin(clock * 2.6 + p.ride.slot * 1.3 + p.row) * 3;

    if (!p.ride) shadow(x, ground + 2, 36, Math.max(0.45, 1 - at.lift * 0.2));
    const ghost = p.guard > 0 && p.zoom <= 0 && Math.floor(clock * 14) % 2 ? 0.45 : 1;
    Cats.draw(ctx, id, x, ground - lift, {
      look, mood, stride, sx, sy, turn, tilt, bob, boxed: p.box, t: clock, alpha: ghost,
    });

    if (p.soggy > 0 && Math.random() < 0.3) {
      const hot = world.room.theme === 'livingroom';
      burst(x + (Math.random() - 0.5) * 70, ground - lift - 60 - Math.random() * 60, 1, () => (hot
        ? { vx: 0, vy: -90, colour: 'rgba(70,50,60,.55)', r: 13, life: 0.7, g: -60 }
        : { vx: 0, vy: 40, colour: theme.wet, r: 7, life: 0.45, g: 700 }));
    }
    if (s.kind === 'bubble') {
      oval(ctx, x, ground - lift - 72, 96, 96, 'rgba(200,240,255,.3)', 0);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 6; ctx.stroke();
      line(ctx, `M${x - 62},${ground - lift - 110} q12,-30 40,-38`, '#fff', 9);
    }
    if (!still && p.idle > 9 && s.kind === 'sit' && world.phase.kind === 'play') snore(x + 40, ground - 130);
    if (!still && world.players.length > 1) badge(p.seat, x, ground - lift - 178);
  }

  function badge(seat, x, y) {
    path(ctx, `M${x - 11},${y + 14} L${x + 11},${y + 14} L${x},${y + 27}Z`, seat ? '#ff8fc0' : '#49b6ff', 5);
    oval(ctx, x, y, 19, 19, seat ? '#ff8fc0' : '#49b6ff', 6);
    label(String(seat + 1), x, y + 1, 24, '#fff', 0);
  }

  function snore(x, y) {
    for (let i = 0; i < 3; i++) {
      const k = (clock * 0.55 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(k * Math.PI);
      label('z', x + k * 50 + Math.sin(k * 8) * 8, y - k * 90, 26 + k * 26, '#fff', 9);
      ctx.restore();
    }
  }

  function drawRainbow(trail) {
    if (trail.length < 2) return;
    ['#ff5a6e', '#ff9f3d', '#ffe14d', '#6bdc6f', '#49b6ff', '#b98cf5'].forEach((colour, i) => {
      ctx.beginPath();
      trail.forEach(([x, y], n) => ctx[n ? 'lineTo' : 'moveTo'](x, y - 100 + i * 15));
      ctx.strokeStyle = colour; ctx.lineWidth = 16; ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.stroke();
    });
  }

  let glass = null;             // a cat stuck to the inside of the screen, drawn over everything
  function drawOops(world, p, s, x, ground, id, theme) {
    if (s.how === 'bonk') {
      if (s.gag === 0) { glass = { p, s, x, ground, id }; return; }
      const k = s.t / 1.2;                              // spin off over the rooftops
      if (k < 1) Cats.draw(ctx, id, x + k * 260 * (p.seat ? -1 : 1), ground - 40 - Math.sin(k * 2.2) * 720, { look: 'down', mood: 'dizzy', turn: s.t * 15, size: 1 + k * 0.5, t: clock });
      return;
    }
    if (world.room.theme === 'livingroom') {            // the lava launches you
      const k = s.t / 1.35;
      const y = ground - Math.sin(Math.min(1, k) * Math.PI) * 430;
      if (Math.random() < 0.7) burst(x, y, 1, () => ({ ...spray(60), colour: pick(['#ff9a34', 'rgba(70,50,60,.6)', '#ffe14d']), r: 13, life: 0.6, g: -100 }));
      Cats.draw(ctx, id, x, y, { look: 'down', mood: 'shock', turn: Math.sin(s.t * 26) * 0.16, t: clock });
      return;
    }
    if (s.t < 0.25) return;                             // gone under, then a very unhappy head comes up
    const rise = Math.min(1, (s.t - 0.25) * 6) - Math.max(0, s.t - 1.15) * 5;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 200, ground - 400, 400, 402); ctx.clip();
    Cats.draw(ctx, id, x, ground + 88 - rise * 34 + Math.sin(clock * 7) * 3, { parts: 'head', look: 'down', mood: 'grump', t: clock });
    ctx.restore();
    oval(ctx, x, ground + 2, 62, 11, theme.wet); oval(ctx, x, ground, 44, 6, 'rgba(255,255,255,.65)');
  }

  function drawGlass() {
    if (!glass) return;
    const { s, id } = glass;
    const cx = W / 2 + (glass.p.seat ? W * 0.16 : -W * 0.05), big = (Math.min(W, H) / 146) * 0.62;
    const fly = Math.min(1, s.t / 0.22);
    const slide = Math.max(0, s.t - 0.55);
    const flat = s.t > 0.22 ? 1 + 0.35 * Math.exp(-(s.t - 0.22) * 9) * Math.cos((s.t - 0.22) * 40) : 1;
    const y = H * 0.62 + slide * slide * H * 0.95;
    if (slide > 0) {
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      for (const dx of [-0.3, 0.02, 0.33]) ctx.fillRect(cx + dx * big * 100, H * 0.42, big * 12, y - H * 0.55);
    }
    ctx.save();
    ctx.scale(1, 1);
    Cats.draw(ctx, id, cx, y, { look: 'down', mood: 'dizzy', size: 0.4 + (big - 0.4) * fly, turn: (1 - fly) * 9 + Math.sin(s.t * 9) * 0.05, sx: 1.06 * flat, sy: 0.94 / flat, t: clock });
    ctx.restore();
    glass = null;
  }

  function label(text, x, y, size, fill, edge = size * 0.24) {
    ctx.font = `${size}px "Titan One", ui-rounded, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (edge) { ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.strokeText(text, x, y); }
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }

  function drawWall(world, last, from, to) {
    const th = THEMES[world.room.theme];
    const [a, b, c] = th.wall;
    const y = -last * 100 - 50;
    ctx.fillStyle = a; ctx.fillRect(from, y - 1600, to - from, 1600);
    if (world.room.theme === 'garden') {
      for (let x = Math.floor(from / 60) * 60; x < to; x += 60) { path(ctx, `M${x + 3},${y} v-110 l27,-26 l27,26 v110Z`, '#e8b578', 6); }
      line(ctx, `M${from},${y - 34} H${to} M${from},${y - 84} H${to}`, '#c98d52', 9);
      for (const [x, dy] of [[-380, 260], [90, 230], [720, 280], [1240, 240]]) { oval(ctx, x, y - dy, 70, 30, '#fff'); oval(ctx, x + 46, y - dy - 16, 46, 30, '#fff'); oval(ctx, x - 40, y - dy - 6, 40, 24, '#fff'); }
      return;
    }
    if (world.room.theme === 'bathroom') {
      ctx.fillStyle = b;
      for (let x = Math.floor(from / 100) * 100; x < to; x += 100) ctx.fillRect(x + 48, y - 1600, 5, 1600);
      for (let k = 1; k < 16; k++) ctx.fillRect(from, y - k * 100, to - from, 5);
    } else {
      ctx.fillStyle = b;
      for (let x = Math.floor(from / 80) * 80; x < to; x += 80) ctx.fillRect(x, y - 1600, 40, 1600);
    }
    ctx.fillStyle = c; ctx.fillRect(from, y - 14, to - from, 14);
    line(ctx, `M${from},${y - 14} H${to}`, 'rgba(43,18,40,.35)', 4);
    if (world.room.theme === 'bathroom') { for (const x of [120, 690, -480, 1300]) Art.draw(ctx, 'rail', x, y - 120); } else {
      [[110, 7], [690, 10], [-420, 4], [1240, 8]].forEach(([x, i]) => portrait(x, y - 132, Cats.LIST[(i + world.room.number) % Cats.LIST.length].id));
    }
  }

  function portrait(x, y, id) {
    box(ctx, x - 70, y - 72, 140, 150, 10, '#e0a04c', 8);
    box(ctx, x - 54, y - 56, 108, 118, 4, '#fff3dc', 6);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 51, y - 53, 102, 112); ctx.clip();
    Cats.draw(ctx, id, x, y + 82, { look: 'down', mood: 'grump', size: 0.78 });
    ctx.restore();
  }

  function render(world, dt, { title = false } = {}) {
    clock += dt;
    const { rows } = world.room;
    const last = rows.length - 1;
    const tall = H / tile;
    const lead = world.lead();
    const want = Rules.pose(lead).y - tall * (title ? 0.4 : 0.3);
    const high = Math.max(-1.6, last + 2.4 - tall);
    const target = Math.max(title ? -9 : -1.6, Math.min(high, want));
    cam.y = cam.set ? cam.y + (target - cam.y) * Math.min(1, dt * 7) : target;
    cam.set = true;
    cam.shake = Math.max(0, cam.shake - dt);
    const jolt = cam.shake * 26;
    const ox = Math.sin(clock * 91) * jolt, oy = Math.cos(clock * 77) * jolt;

    const k = u * dpr;
    ctx.setTransform(k, 0, 0, k, (W / 2) * dpr - (BASKET * 100 - ox) * k, H * dpr + (cam.y * 100 + oy) * k);
    const half = W / 2 / u;
    const from = BASKET * 100 - half - 30, to = BASKET * 100 + half + 30;
    const r0 = Math.floor(cam.y) - 1, r1 = Math.min(last, Math.ceil(cam.y + tall) + 1);
    const { theme } = world.room;

    // ground
    if (cam.y + tall > last - 1) drawWall(world, last, from, to);
    for (let r = r1; r >= r0; r--) layStrip(strip(theme, 'floor', Math.abs(r) % 2), -r * 100, -50, from, to, false);
    for (let r = r1; r >= Math.max(0, r0); r--) {
      const row = rows[r];
      if (row.kind === 'floor' || row.kind === 'goal') continue;
      const drift = row.kind === 'dash' ? 0 : ((clock * row.dir * row.speed * (row.kind === 'river' ? 100 : 22)) % WIDE);
      layStrip(strip(theme, row.kind), -r * 100, row.kind === 'dash' && row.dir < 0 ? -50 : drift - 50, from, to, true);
      if (row.mats) for (const m of row.mats) Art.draw(ctx, 'mat', m * 100, -r * 100 + 8);
    }
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = THEMES[theme].shade;
    const top = -last * 100 - 50, bottom = -r0 * 100 + 60;
    ctx.fillRect(from, top, -58 - from, bottom - top);
    ctx.fillRect(858, top, to - 858, bottom - top);
    ctx.globalAlpha = 1;

    // everything standing on it, back to front
    const busy = new Map();
    for (const p of world.players) {
      if (p.ride) { if (!busy.has(p.ride.raft)) busy.set(p.ride.raft, new Set()); busy.get(p.ride.raft).add(p.ride.slot); }
      const at = Rules.pose(p);
      const trail = trails[p.seat];
      if (p.zoom > 0) { trail.push([at.x * 100, -at.y * 100 + FEET - at.lift * 100]); if (trail.length > 26) trail.shift(); } else trail.length = 0;
    }
    const c0 = Math.floor(from / 100), c1 = Math.ceil(to / 100);
    const airborne = [];
    for (let r = r1; r >= r0; r--) {
      const row = rows[r];
      const y = -r * 100 + FEET;
      if (!row || row.kind === 'floor' || row.kind === 'goal') {
        for (let c = c0; c <= c1; c++) {
          const inside = c > -1 && c < COLS;
          let look = null;
          if (row && row.kind === 'floor' && inside) { const t = row.things[c]; look = t && t.kind === 'block' ? t.look : null; }
          else if (row && row.kind === 'goal' && inside) look = Math.abs(c - BASKET) > 1.5 ? scenery(r * 31 + world.room.number, c, 0.8) : null;
          else if (c !== -1 && c !== COLS && !(r < 0 && Math.abs(c - BASKET) < 3)) look = scenery(r + world.room.number * 57, c, 0.34);
          if (look === null) continue;
          shadow(c * 100, y, 46);
          Art.draw(ctx, block(world, look), c * 100, y + 2);
        }
      }
      if (row) {
        if (row.kind === 'goal') drawBasket(world, r);
        for (const [c, thing] of Object.entries(row.things)) drawThing(thing, c * 100, y, +c);
        if (row.rafts) for (const raft of row.rafts) drawRaft(world, row, r, raft, busy);
        if (row.cars) row.cars.forEach((car, i) => { if (car.away === null && Rules.carLift(row, car.x) < 0.3) drawCar(world, row, r, car, i); });
      }
      for (const p of world.players) {
        const at = Rules.pose(p);
        if (Math.round(at.y) !== r) continue;
        if (at.lift > 0.7) airborne.push(p); else drawPlayer(world, p, title);
      }
      if (row && row.cars) row.cars.forEach((car, i) => { if (car.away === null && Rules.carLift(row, car.x) >= 0.3) drawCar(world, row, r, car, i); });
      if (row && row.kind === 'dash') drawDash(world, row, r);
    }
    for (const p of airborne) drawPlayer(world, p);

    drawEffects(world, dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawGlass();
    if (iris < 1) drawIris();
  }

  function drawBasket(world, r) {
    const x = BASKET * 100, y = -r * 100 + 34;
    shadow(x, y, 120);
    Art.draw(ctx, 'basket', x, y);
    const napping = world.players.find((p) => p.state.kind === 'nap');
    if (napping) return snore(x + 60, y - 170);
    const beat = 1 + Math.sin(clock * 5) * 0.12;
    for (const side of [-1, 1]) {
      for (const [a, d] of [[-0.62, 162], [-0.22, 168]]) {
        ctx.save();
        ctx.translate(x + side * Math.cos(a) * d * beat, y - 100 + Math.sin(a) * d * 0.8 * beat);
        ctx.rotate(side * a);
        box(ctx, -20, -8, 40, 16, 8, '#ffd91f', 6);
        ctx.restore();
      }
    }
  }

  function drawEffects(world, dt) {
    const car = THEMES[world.room.theme].car;
    for (const w of world.waves) {
      for (let i = 0; i < 4; i++) {
        const r = (w.r - i * 0.55) * 100;
        if (r <= 0) continue;
        ctx.beginPath(); ctx.arc(w.x * 100, -w.row * 100 - 40, r, 0, 7);
        ctx.strokeStyle = i % 2 ? '#ffd43d' : '#fff'; ctx.lineWidth = 20 - i * 3; ctx.globalAlpha = Math.max(0, 1 - w.r / 10); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const f of flying) {
      f.t += dt;
      Art.draw(ctx, car, f.x + f.vx * f.t, f.y - 1150 * f.t + 620 * f.t * f.t, { turn: f.spin * f.t, sx: 1 + f.t * 0.3, sy: 1 + f.t * 0.3 });
    }
    flying = flying.filter((f) => f.t < 2.4);
    for (const b of bits) {
      b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
      const fade = 1 - b.t / b.life;
      if (fade <= 0) continue;
      const r = b.r * (0.4 + fade * 0.6);
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.turn);
      if (b.shape === 'dot') oval(ctx, 0, 0, r, r, b.colour);
      else if (b.shape === 'paper') { ctx.globalAlpha = Math.min(1, fade * 3); ctx.fillStyle = b.colour; ctx.fillRect(-r, -r * 0.6 * Math.cos(b.t * 9), r * 2, r * 1.2 * Math.cos(b.t * 9)); }
      else if (b.shape === 'star') { Art.starPath(ctx, 0, 0, r * 1.3); Art.pen(ctx, b.colour, 3); }
      else path(ctx, `M0,${r} C${-r * 2},${-r * 0.4} ${-r * 0.8},${-r * 1.6} 0,${-r * 0.4} C${r * 0.8},${-r * 1.6} ${r * 2},${-r * 0.4} 0,${r}Z`, b.colour, 3);
      ctx.restore();
    }
    bits = bits.filter((b) => b.t < b.life);
    for (const w of words) {
      w.t += dt;
      const inn = Math.min(1, w.t / 0.13);
      const size = w.size * (0.5 + 0.5 * inn + 0.22 * Math.sin(inn * Math.PI));
      ctx.save();
      ctx.font = `${w.size}px "Titan One", sans-serif`;
      const room = Math.min(1, (W / u - 40) / (ctx.measureText(w.text).width + 20));
      const wide = (ctx.measureText(w.text).width * room) / 2 + 14, edge = W / 2 / u;
      const x = Math.max(BASKET * 100 - edge + wide, Math.min(BASKET * 100 + edge - wide, w.x));
      ctx.globalAlpha = Math.max(0, Math.min(1, (w.life - w.t) * 5));
      ctx.translate(x, w.y - w.t * 46); ctx.rotate(w.lean);
      label(w.text, 0, 0, size * room, w.colour);
      ctx.restore();
    }
    words = words.filter((w) => w.t < w.life);
  }

  /** The room-change wipe: a paw print closing over the screen. */
  function drawIris() {
    const cx = W / 2, cy = H / 2, r = Math.hypot(W, H) * 0.62 * iris;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.rect(0, 0, W, H);
    ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
    if (iris > 0.02) {
      for (const a of [-2.35, -1.85, -1.29, -0.79]) {
        const x = cx + Math.cos(a) * r * 1.42, y = cy + Math.sin(a) * r * 1.42, s = r * 0.34;
        ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, Math.PI * 2, true);
      }
    }
    ctx.fill('evenodd');
  }

  return {
    init, render, on, enterRoom, THEMES,
    setCats(list) { picks = list; },
    setIris(v) { iris = v; },
    party() { confetti(BASKET * 100, -cam.y * 100 - (H / u) * 0.7, 60); },
  };
})();

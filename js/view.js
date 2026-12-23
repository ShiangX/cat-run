/* Draws the world. It reads the rules' state and listens to their events, and never changes them.
 * One tile is 100 units. Row r is centred on y = -100r, so "up the screen" is negative y.
 */
const View = (() => {
  'use strict';

  const { INK, path, line, oval, box } = Art;
  const { COLS, BASKET } = Rules;
  const CIRCLE = 0.8;           // seconds spent getting comfortable
  const FEET = 26;              // how far below the middle of a row things stand
  const { WIDE, PAD } = Stages;

  const dice = (seed) => Rules.seeded(seed);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // ------------------------------------------------------------------ state

  let canvas, ctx;
  let W = 0, H = 0, dpr = 1, tile = 60, u = 1;
  let strips = new Map();
  const cam = { y: -1.2, shake: 0, set: false };
  let bits = [];                // particles
  let words = [];               // BONK!
  let flying = [];              // launched toilets, and furniture that was in Sir Fluffington's way
  let props = [];               // things a super leaves around for a bit: { kind, x, y, t, life }
  let snacks = [];              // fish on their way into a cat
  let cutin = null;             // { cat, seat, t }, the big face when a super goes off
  let beat = 0;                 // traffic's own clock, so it wobbles slower in slow motion
  const wobbles = [0, 0];       // when each cat last got squashed
  let trails = [[], []];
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
      (kind === 'dash' ? Stages.dash : Stages.LIST[theme][kind])(c, odd);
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

  const who = (e) => Cats.byId(e.p.cat);
  const puff = (x, y, n, r) => burst(x, y, n, () => ({ ...spray(120, 0), colour: pick(['rgba(150,220,90,.65)', 'rgba(190,240,120,.6)', 'rgba(120,190,80,.6)']), r: r + Math.random() * r, life: 1.1, g: -60 }));
  const smoke = (x, y) => burst(x, y, 26, () => ({ ...spray(240, 30), colour: pick(['rgba(90,84,120,.75)', 'rgba(140,134,170,.7)', 'rgba(60,54,86,.7)']), r: 30 + Math.random() * 18, life: 0.7, g: -80 }));

  // What each cat kicks up when it hops: how many, which colours, and anything unusual about them.
  const DUST = {
    marshmallow: [6, ['#fff', '#fff6ee'], { r: 11 }],
    midnight: [3, ['rgba(60,54,86,.5)'], { r: 9 }],
    bubbles: [5, ['rgba(216,243,255,.85)', '#fff'], { g: -220, life: 0.7 }],
    toast: [5, ['#c9803a', '#ffe3ad'], { r: 5, g: 700, shape: 'paper', spin: 9 }],
    soggy: [3, ['#ffd43d'], { r: 6, g: 700 }],
    meatball: [8, ['rgba(255,255,255,.8)'], { r: 10 }],
    sprinkles: [6, ['#ff5a8a', '#ffe14d', '#49b6ff', '#6bdc6f'], { shape: 'star', r: 6, life: 0.6, g: 200 }],
    disco: [4, ['#ff4fa0', '#7de9ff', '#ffe14d'], { shape: 'star', r: 6, life: 0.5 }],
  };

  // The moment each super goes off. What it keeps doing afterwards is drawn from the rules' state.
  const SUPER = {
    blast(e, x, y) { word('MEEEOOOWWW!!!', BASKET * 100, y - 190, { size: 92, colour: '#ffd43d', life: 1.7 }); cam.shake = 0.9; },
    giant(e, x, y) { word('FLOOOOF!', x, y - 330, { size: 70, colour: '#ffd6e6', life: 1.4 }); burst(x, y - 40, 26, () => ({ ...spray(460, 60), colour: '#fff', r: 16, life: 0.7, g: 0 })); },
    fly(e, x, y) { word('LIFTOFF!', x, y - 210, { size: 60, colour: '#8fe0ff', life: 1.2 }); burst(x, y + 20, 18, () => ({ ...spray(340, 0), colour: '#fff', r: 11, life: 0.5, g: 0 })); },
    gallop(e, x, y) { word('NEEEIIIGH!', x, y - 180, { size: 68, colour: '#ff9fcb', life: 1.4 }); confetti(x, y - 40, 34); },
    poof(e, x, y) { smoke(x, y - 40); props.push({ kind: 'log', x, y: y + FEET, t: 0, life: 2.6 }); },
    wrap(e, x, y) { word('BLUB BLUB!', x, y - 180, { size: 56, colour: '#d8f3ff', life: 1.2 }); burst(x, y - 60, 34, () => ({ ...spray(420, 60), colour: pick(['#d8f3ff', '#fff', '#aee6ff']), r: 12, life: 1, g: -160 })); },
    plank(e, x, y) { word('WALK THE PLANK!', BASKET * 100, y - 240, { size: 62, colour: '#f3c98b', life: 1.4 }); cam.shake = 0.8; },
    slow: (e, x, y) => word('t h i n k i n g . . .', BASKET * 100, y - 210, { size: 54, colour: '#ffe3ad', life: 2 }),
    toot(e, x, y) { word('PFFFFFFFFFT!', x, y - 170, { size: 78, colour: '#b9f26a', life: 1.6 }); puff(x, y, 24, 26); cam.shake = 0.6; },
    feast: (e, x, y) => word('DINNER IS SERVED!', BASKET * 100, y - 210, { size: 58, colour: '#ffb27d', life: 1.5 }),
    swipe(e, x, y) { props.push({ kind: 'paw', x: 0, y: y - 340, t: -BANNER, life: PAW.life }); word('oh dear, how clumsy of me', BASKET * 100, y - 190, { size: 44, colour: '#dfe4ff', life: 1.8 }); },
    dance: (e, x, y) => word("EVERYBODY DANCE!", BASKET * 100, y - 210, { size: 62, colour: '#ff8ae0', life: 1.6 }),
  };

  const BANNER = 0.5;           // main.js holds the world still for this long too

  // Sir Fluffington's paw crosses from right to left. `when` is how long until it gets to x.
  const PAW = { life: 0.8, from: 1500, to: -1500, at(t) { return this.from + (this.to - this.from) * (t / this.life); }, when(x) { return ((this.from - x) / (this.from - this.to)) * this.life; } };

  // What each event looks like.
  const SHOW = {
    hop(e, x, y) {
      const [n, colours, look] = DUST[e.p.cat] || [4, ['rgba(255,255,255,.8)'], {}];
      burst(x, y + FEET, n, () => ({ ...spray(110, 30), colour: pick(colours), r: 7, life: 0.4, g: 0, ...look }));
      if (e.p.fx.giant || e.p.cat === 'meatball') cam.shake = Math.max(cam.shake, e.p.fx.giant ? 0.22 : 0.08);
      if (e.p.cat === 'toots' && Math.random() < 0.3) puff(x, y + 10, 3, 16);
    },
    fish(e, x, y) {
      const fx = e.from.x * 100, fy = -e.from.row * 100;
      if (Math.hypot(fx - x, fy - y) > 60) snacks.push({ x: fx, y: fy, t: 0, p: e.p });
      burst(fx, fy - 20, 9, () => ({ ...spray(260, 120), shape: 'star', colour: '#ffd43d', r: 9, life: 0.6 }));
      word(e.worth > 1 ? 'x2!' : pick(['yum!', 'nom!', 'crunch!', 'fishy!', 'mine!']), x, y - 130, { size: 32, colour: '#ffe36e', life: 0.7 });
    },
    ready: (e, x, y) => word(`${who(e).power.toUpperCase()} READY!`, x, y - 200, { size: 46, colour: '#ffd43d', life: 1.7 }),
    super(e, x, y, world) {
      cutin = { p: e.p, t: 0 };
      const before = [words.length, bits.length];
      SUPER[e.name](e, x, y, world);
      for (const w of words.slice(before[0])) w.t = -BANNER;          // let the banner go by first
      for (const b of bits.slice(before[1])) b.t = -BANNER;
    },
    burp(e, x, y) { word('BUUURRRP! +1 LIFE', x, y - 160, { size: 46, colour: '#ff8fa6', life: 1.4 }); burst(x, y - 50, 9, () => ({ ...spray(220, 160), shape: 'heart', colour: '#ff5a7a', r: 11 })); },
    boing(e, x, y) { wobbles[e.p.seat] = clock; word('BOING!', x, y - 150, { size: 64, colour: '#ffb6d2', life: 1.1 }); burst(x, y - 40, 14, () => ({ ...spray(320, 80), colour: '#fff', r: 13, life: 0.6, g: 0 })); },
    flat(e, x, y) { wobbles[e.p.seat] = clock; word(pick(['already flat!', 'I am bread', 'nice try']), x, y - 150, { size: 46, colour: '#ffe3ad', life: 1.2 }); },
    unwrap(e, x, y) { word('pop!', x, y - 150, { size: 44, colour: '#d8f3ff' }); burst(x, y - 60, 18, () => ({ ...spray(340, 0), colour: '#d8f3ff', r: 8, life: 0.45, g: 0 })); },
    hover: (e, x, y) => word(pick(['nope nope nope', 'not today!', 'flap flap flap']), x, y - 170, { size: 36, life: 0.9 }),
    swim: (e, x, y, world) => { burst(x, y + 10, 16, () => ({ ...spray(260, 240), colour: Stages.of(world).wet, r: 9, life: 0.6 })); word(pick(['ahhh', 'cannonball!', 'lovely!', 'just right']), x, y - 130, { size: 38, colour: '#d8f3ff' }); },
    shove(e, x, y, world) {
      flying.push({ sprite: block(world, e.look), x: e.x * 100, y: -e.row * 100 + FEET, t: 0, vx: (e.x * 100 - x || 60) * 7, up: 640, spin: 9 });
      word(pick(['oh dear.', 'oopsie.', 'how clumsy', 'it was in my way']), e.x * 100, -e.row * 100 - 130, { size: 36, colour: '#dfe4ff' });
    },
    swept(e, x, y, world) {
      const at = e.x * 100;
      flying.push({ sprite: e.look === undefined ? Stages.of(world).car : block(world, e.look), x: at, y: -e.row * 100 + FEET, t: 0, wait: BANNER + PAW.when(at), vx: -1700, up: 420 + Math.random() * 300, spin: -11 });
    },
    cooked(e) { burst(e.x * 100, -e.row * 100 - 40, 12, () => ({ ...spray(240, 60), colour: pick(['#fff', '#ffe3ad']), r: 16, life: 0.55, g: -100 })); },
    unpoof(e, x, y) { smoke(x, y - 40); word('...', x, y - 140, { size: 48, life: 0.8 }); },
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
      const th = Stages.of(world);
      word(th.splash, x, y - 140, { size: 60, colour: th.dunk === 'sink' ? '#fff' : '#ffd43d', life: 1.2 });
      burst(x, y, 34, () => ({ ...spray(420, 420), colour: pick([th.wet, '#fff', th.wet]), r: 12, life: 0.95 }));
    },
    board: (e, x, y, world) => burst(x, y + 26, 8, () => ({ ...spray(170, 120), colour: Stages.of(world).wet, r: 7, life: 0.45 })),
    skim: (e, x, y, world) => burst(x, y + 20, 10, () => ({ ...spray(260, 180), colour: Stages.of(world).wet, r: 8, life: 0.5 })),
    mat: (e, x, y) => burst(x, y + 20, 5, () => ({ ...spray(110, 40), colour: '#ffb0ae', r: 8, life: 0.4, g: 100 })),
    leap: (e, x, y) => word(pick(['wheee!', 'yahoo!', 'coming through!', 'scuse me!']), x + 40, y - 230, { size: 34, life: 0.8 }),
    smash(e, x, y, world) {
      flying.push({ sprite: Stages.of(world).car, x: e.x * 100, y: -e.row * 100, t: 0, vx: (Math.random() - 0.5) * 900, spin: (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 6) });
      burst(e.x * 100, -e.row * 100 - 40, 10, () => ({ ...spray(420, 150), shape: 'star', colour: '#ffd43d', r: 12, life: 0.6 }));
      if (Math.random() < 0.5) word(pick(['AAAAH!', `MY ${Stages.of(world).ride}!`, 'BYE!', 'SORRYYY!']), e.x * 100, -e.row * 100 - 120, { size: 36, life: 0.8 });
    },
    meow: (e, x, y) => word(pick(who(e).says), x + 40, y - 145, { size: 36, life: 0.9 }),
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

  function enterRoom() { bits = []; words = []; flying = []; props = []; snacks = []; cutin = null; trails = [[], []]; cam.set = false; }

  // ------------------------------------------------------------------ drawing the world

  function block(world, look) {
    const list = Stages.of(world).blocks;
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
    const partying = world.dance > 0;
    shadow(x, y, 74, 1 - high * 0.25);
    if (high < 0.1 && row.pace > 0.6) {
      for (let k = 0; k < 3; k++) {
        const long = 34 + 22 * Math.sin(beat * 13 + k * 2 + i);
        const bx = x - row.dir * (102 + k * 6), by = y - 74 + k * 24;
        line(ctx, `M${bx},${by} h${-row.dir * long}`, 'rgba(255,255,255,.85)', 7);
      }
    }
    const step = clock * 7 + i + r;
    const bounce = partying ? Math.abs(Math.sin(step)) * 30 : Math.abs(Math.sin(beat * 11 + i * 2)) * 4;
    const sway = partying ? Math.sin(step) * 0.26 : Math.sin(beat * 11 + i) * 0.02 + (row.stink > 0 ? Math.sin(clock * 3 + i) * 0.12 : 0);
    Art.draw(ctx, Stages.of(world).car, x, y - high * 100 - bounce, {
      flip: partying ? Math.floor(step / Math.PI) % 2 === 0 : row.dir < 0, turn: -row.dir * rise * 1.1 + sway,
    });
    if (row.stink > 0 && Math.random() < 0.05) puff(x, y - 90, 1, 16);
    if (partying && Math.random() < 0.02) note(x, y - 150);
  }

  const note = (x, y) => word(pick(['♪', '♫', '♪']), x + (Math.random() - 0.5) * 60, y, { size: 44, colour: pick(PARTY), life: 1 });

  function drawPlank(c, r) {
    const x = c * 100, y = -r * 100;
    box(ctx, x - 38, y - 53, 76, 106, 0, '#d9a066');
    line(ctx, `M${x - 38},${y - 53} v106 M${x + 38},${y - 53} v106`, INK, 7);
    line(ctx, `M${x - 14},${y - 48} v96 M${x + 12},${y - 48} v96`, '#b87f45', 4);
    for (const [dx, dy] of [[-25, -38], [25, -38], [-25, 38], [25, 38]]) oval(ctx, x + dx, y + dy, 4, 4, '#7a4d26');
  }

  function drawRaft(world, row, r, raft, busy) {
    const th = Stages.of(world);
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
    const { streak } = Stages.of(world);
    if (streak) {
      const [fill, edge] = streak, from = row.dir > 0 ? -1200 : 2000, wide = edge ? 34 : 9;
      box(ctx, Math.min(from, x), y + 40 - wide, Math.abs(x - from), wide, 0, fill);
      if (edge) line(ctx, `M${from},${y + 6} H${x} M${from},${y + 40} H${x}`, edge, 5);
    }
    shadow(x, y + 38, 86);
    Art.draw(ctx, `roll-${world.room.theme}`, x, y - 58 - Math.abs(Math.sin(x * 0.012)) * 14, { turn: x / 98 });
  }

  function drawPlayer(world, p, still = false) {
    const s = p.state;
    if (s.kind === 'out') return;
    const id = p.cat, self = Cats.byId(id);
    const at = Rules.pose(p);
    // two cats on one tile budge over so you can see them both
    const snug = world.players.some((q) => q !== p && q.state.kind !== 'out' && Math.hypot(Rules.pose(q).x - at.x, Rules.pose(q).y - at.y) < 0.3);
    const x = at.x * 100 + (snug ? (p.seat ? 26 : -26) : 0);
    const ground = -at.y * 100 + FEET;
    const row = world.room.rows[p.row];
    const theme = Stages.of(world);
    const { fx } = p;

    if (s.kind === 'nap') {
      const bed = ground - 74;                             // the cushion in the basket
      const since = world.phase.t;
      if (since < CIRCLE) {                                // every cat turns in a circle before lying down
        const look = ['up', 'right', 'down', 'left', 'up', 'right', 'down'][Math.floor((since / CIRCLE) * 7)];
        Cats.draw(ctx, id, x, bed + 14 - Math.abs(Math.sin(since * 20)) * 9, { look, mood: 'joy', stride: Math.sin(since * 20), t: clock });
      } else {
        const plop = 1 + 0.16 * Math.exp(-(since - CIRCLE) * 9) * Math.cos((since - CIRCLE) * 26);
        ctx.save(); ctx.translate(x, bed + 22); ctx.scale(plop, 2 - plop);
        Cats.nap(ctx, id, 0, 0, { t: clock });
        ctx.restore();
      }
      return;
    }
    if (s.kind === 'oops') return drawOops(world, p, s, x, ground, id, theme);
    if (s.kind === 'poof') {                               // shrinks into its own smoke
      if (s.t < 0.3) Cats.draw(ctx, id, x, ground, { look: 'down', mood: 'blink', sx: 1 - s.t * 3, sy: 1 + s.t, t: clock });
      return;
    }

    const resting = s.kind === 'sit' && !still && world.phase.kind === 'play';
    const planked = row.planks && row.planks.some((c) => Math.abs(c - p.x) < 0.5);
    const wet = s.kind === 'sit' && row.kind === 'river' && !p.ride && !planked;
    const grooving = resting && !wet && (world.dance > 0 || (p.perk.groove && p.idle > 0.8));
    if (resting && p.idle > 9 && !p.ride && !wet && !grooving && p.meow <= 0) {
      shadow(x, ground + 2, 70);
      Cats.nap(ctx, id, x, ground + 4, { t: clock });
      snore(x - 20, ground - 96);
      return;
    }
    if (wet && p.perk.swim && !Rules.has(p, 'dry')) return drawSwim(p, id, x, ground, theme);

    const trail = trails[p.seat];
    if (fx.zoom || fx.gallop) drawRainbow(trail);

    let mood = 'happy', shake = 0;
    if (Math.sin(clock * 0.9 + p.seat * 2) > 0.985) mood = 'blink';
    if (p.soggy > 0) mood = 'grump';
    if (p.soggy > 0 && theme.after === 'shiver') shake = Math.sin(clock * 55) * 3;
    if (fx.zoom) mood = 'zoom';
    if (fx.gallop || fx.fly || fx.giant || grooving) mood = 'joy';
    if (p.hover > 0 && wet) { mood = 'shock'; shake = Math.sin(clock * 60) * 3; }
    if (p.meow > 0) mood = 'meow';

    const [high, squash, lean] = self.hop;
    let look = p.face, sx = 1, sy = 1, turn = 0, tilt = 0, bob = Math.sin(clock * 3.2 + p.seat) * 2.5;
    let lift = at.lift * 100, stride = 0, size = 1;
    if (s.kind === 'hop') {
      const stretch = Math.sin(Math.PI * at.k);
      if (s.rocket) {
        mood = 'joy'; look = 'up'; turn = Math.sin(clock * 40) * 0.09; sy = 1.12; sx = 0.92;
        puff(x, ground - lift + 6, 3, 24);
      } else if (s.high > 1) {
        mood = 'shock'; look = 'down'; turn = at.k * Math.PI * 4;
      } else {
        lift *= high;
        sy = 1 + (stretch * 0.22 - 0.1) * squash; sx = 1 - (stretch * 0.16 - 0.08) * squash;
        stride = stretch * (p.hops % 2 ? 1 : -1);        // left foot, right foot
        turn = stride * 0.09 * lean * (look === 'up' || look === 'down' ? 1 : 0.5);
      }
      bob = -stretch * 8;
    } else if (s.kind === 'bubble') {
      look = 'down'; mood = 'joy'; turn = Math.sin(clock * 5) * 0.2;
    } else {
      if (world.phase.kind === 'clear') { look = 'down'; mood = 'joy'; lift += Math.abs(Math.sin(clock * 9)) * 22; }
      else if (grooving) {
        const step = clock * 7;
        look = ['left', 'down', 'right', 'down'][Math.floor(step / Math.PI) % 4];
        lift += Math.abs(Math.sin(step)) * 20; turn = Math.sin(step) * 0.16; stride = Math.sin(step);
        if (Math.random() < 0.025) note(x, ground - 170);
      } else if (p.idle > (still ? 0 : 1.1)) {            // left alone, a cat turns around and stares at you
        look = 'down';
        tilt = Math.sin(clock * 1.4) * 0.07;
      }
      const thump = Math.max(0, 1 - p.idle * 9) * squash;
      sy *= 1 - thump * 0.13; sx *= 1 + thump * 0.13;
      if (fx.zoom) { bob += Math.sin(clock * 40) * 3; tilt += Math.sin(clock * 31) * 0.05; }
    }
    if (p.meow > 0) tilt -= 0.12;
    if (p.ride) lift += theme.seat - Math.sin(clock * 2.6 + p.ride.slot * 1.3 + p.row) * 3;
    if (fx.fly) {
      lift += 78 * Math.min(1, (Powers.EFFECTS.fly.lasts - fx.fly) * 4, fx.fly * 4) + Math.sin(clock * 6) * 8;
      turn += Math.sin(clock * 4) * 0.08;
      if (Math.random() < 0.25) burst(x + (Math.random() - 0.5) * 60, ground - lift + 10, 1, () => ({ vx: 0, vy: 200, colour: 'rgba(255,255,255,.7)', r: 8, life: 0.35, g: 0 }));
    }
    if (p.hover > 0 && wet) lift += 26 + Math.sin(clock * 30) * 5;
    if (fx.giant) {                                       // puffs up, and wobbles when it's about to run out
      size = 1 + 1.35 * Math.min(1, (Powers.EFFECTS.giant.lasts - fx.giant) * 5, fx.giant * 5);
      if (fx.giant < 1.4) size += Math.sin(clock * 26) * 0.12;
      sx *= 1.12;
    }
    const since = clock - wobbles[p.seat];                // squashed, and springing back
    if (since < 0.9 && clock > 1) { const w = Math.exp(-since * 5) * Math.cos(since * 22); sx *= 1 + w * 0.5; sy *= 1 - w * 0.55; }

    if (!p.ride) shadow(x, ground + 2, 36 * size, Math.max(0.45, 1 - lift * 0.002));
    if (id === 'midnight' && s.kind === 'hop' && s.high < 1) {      // too fast for your eyes
      for (const [back, alpha] of [[0.55, 0.16], [0.28, 0.3]]) {
        const k = Math.max(0, at.k - back);
        Cats.draw(ctx, id, (s.from.x + (s.to.x - s.from.x) * k) * 100, -(s.from.row + (s.to.row - s.from.row) * k) * 100 + FEET - lift * 0.6, { look, sx, sy, alpha, t: clock });
      }
    }
    const safe = Rules.has(p, 'smash') || Rules.has(p, 'over');
    const ghost = p.guard > 0 && !safe && Math.floor(clock * 14) % 2 ? 0.45 : 1;
    Cats.draw(ctx, id, x + shake, ground - lift, {
      look, mood, stride, sx, sy, turn, tilt, bob, size, boxed: p.box, t: fx.fly || p.hover > 0 ? clock * 3 : clock, alpha: ghost,
    });
    if (fx.gallop && Math.random() < 0.6) burst(x, ground - 60, 1, () => ({ ...spray(200, 60), shape: 'star', colour: pick(PARTY), r: 9, life: 0.7 }));

    if (p.soggy > 0 && Math.random() < 0.3) {
      const hot = theme.after === 'smoke';
      burst(x + (Math.random() - 0.5) * 70, ground - lift - 60 - Math.random() * 60, 1, () => (hot
        ? { vx: 0, vy: -90, colour: 'rgba(70,50,60,.55)', r: 13, life: 0.7, g: -60 }
        : { vx: 0, vy: 40, colour: theme.wet, r: 7, life: 0.45, g: 700 }));
    }
    if (s.kind === 'bubble' || p.wrap > 0) bubble(x, ground - lift - 72, s.kind === 'bubble' ? 96 : 92 + Math.sin(clock * 5) * 3);
    for (let i = 0; i < p.wrap; i++) bubble(x + Math.cos(clock * 2 + i * 2.1) * 98, ground - lift - 72 + Math.sin(clock * 2 + i * 2.1) * 84, 15);
    if (!still && world.players.length > 1) badge(p.seat, x, ground - lift - 178 * size);
  }

  function bubble(x, y, r) {
    oval(ctx, x, y, r, r, 'rgba(200,240,255,.26)', 0);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(3, r * 0.06); ctx.stroke();
    line(ctx, `M${x - r * 0.64},${y - r * 0.38} q${r * 0.12},${-r * 0.3} ${r * 0.42},${-r * 0.4}`, '#fff', Math.max(3, r * 0.09));
  }

  /** Bubbles, having a lovely time in whatever this is. */
  function drawSwim(p, id, x, ground, theme) {
    const dip = Math.sin(clock * 3) * 4;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 200, ground - 400, 400, 404); ctx.clip();
    Cats.draw(ctx, id, x, ground + 62 + dip, { look: p.idle > 0.6 ? 'down' : p.face, mood: 'joy', turn: Math.sin(clock * 2) * 0.06, t: clock });
    ctx.restore();
    oval(ctx, x, ground + 4, 66, 12, theme.wet); oval(ctx, x, ground + 2, 50, 7, 'rgba(255,255,255,.7)');
    if (Math.random() < 0.12) burst(x + (Math.random() - 0.5) * 90, ground, 1, () => ({ vx: 0, vy: -70, colour: 'rgba(255,255,255,.85)', r: 9, life: 0.9, g: -40 }));
    if (p.wrap > 0) bubble(x, ground - 60, 92);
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
    if (theme.dunk === 'drift') {                       // nothing under you but stars
      const k = Math.min(1, s.t / 1.35);
      Cats.draw(ctx, id, x + k * 120, ground - k * 170, { look: 'down', mood: 'shock', turn: s.t * 3.4, size: 1 - k * 0.75, t: clock });
      return;
    }
    if (theme.dunk === 'launch') {                      // the lava has opinions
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

  function render(world, dt, { title = false } = {}) {
    clock += dt;
    beat += dt * (world.slow > 0 ? 0.3 : 1);
    const { rows } = world.room;
    const last = rows.length - 1;
    const tall = H / tile;
    const lead = world.lead();
    const want = Rules.pose(lead).y - tall * (title ? 0.4 : 0.3);
    const high = Math.max(-1.6, last + 2.9 - tall);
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
    if (cam.y + tall > last - 1) Stages.of(world).wall(ctx, -last * 100 - 50, from, to, world.room.number);
    for (let r = r1; r >= r0; r--) layStrip(strip(theme, 'floor', Math.abs(r) % 2), -r * 100, -50, from, to, false);
    for (let r = r1; r >= Math.max(0, r0); r--) {
      const row = rows[r];
      if (row.kind === 'floor' || row.kind === 'goal') continue;
      const drift = row.kind === 'dash' ? 0 : (((row.travel || 0) * (row.kind === 'river' ? 100 : 22)) % WIDE);
      layStrip(strip(theme, row.kind), -r * 100, row.kind === 'dash' && row.dir < 0 ? -50 : drift - 50, from, to, true);
      if (row.mats) for (const m of row.mats) if (!(row.planks && row.planks.includes(m))) Art.draw(ctx, 'mat', m * 100, -r * 100 + 8);
    }
    for (let r = r1; r >= Math.max(0, r0); r--) if (rows[r].planks && rows[r].kind !== 'river') for (const c of rows[r].planks) drawPlank(c, r);
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = Stages.LIST[theme].shade;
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
      if (p.fx.zoom || p.fx.gallop) { trail.push([at.x * 100, -at.y * 100 + FEET - at.lift * 100]); if (trail.length > 26) trail.shift(); } else trail.length = 0;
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
        if (row.planks && row.kind === 'river') for (const c of row.planks) drawPlank(c, r);
        for (const it of props) if (it.kind === 'log' && Math.round(-(it.y - FEET) / 100) === r) Art.draw(ctx, 'log', it.x, it.y, { alpha: Math.min(1, (it.life - it.t) * 3) });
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
    if (world.dance > 0) drawDisco(world);
    if (world.slow > 0) drawSlow(world);
    drawGlass();
    if (cutin) drawCutin(dt);
    if (iris < 1) drawIris();
  }

  function drawBasket(world, r) {
    const x = BASKET * 100, y = -r * 100 + 34;
    shadow(x, y, 120);
    Art.draw(ctx, 'basket', x, y);
    const napping = world.players.find((p) => p.state.kind === 'nap');
    if (napping) return world.phase.t > CIRCLE + 0.3 && snore(x - 10, y - 200);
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
      const k = Math.max(0, f.t - (f.wait || 0));
      const grow = f.up ? 1 : 1 + k * 0.3;
      Art.draw(ctx, f.sprite, f.x + f.vx * k, f.y - (f.up || 1150) * k + 620 * k * k * (f.up ? 1.6 : 1), { turn: f.spin * k, sx: grow, sy: grow });
    }
    flying = flying.filter((f) => f.t < 2.6);
    for (const n of snacks) {
      n.t += dt * 5;
      const [px, py] = place(n.p), k = Math.min(1, n.t);
      Art.draw(ctx, 'fish', n.x + (px - n.x) * k, n.y + (py - 60 - n.y) * k - Math.sin(k * Math.PI) * 50, { turn: k * 5, sx: 1 - k * 0.5, sy: 1 - k * 0.5 });
    }
    snacks = snacks.filter((n) => n.t < 1);
    for (const it of props) {
      it.t += dt;
      if (it.kind === 'paw' && it.t > 0) bigPaw(PAW.at(it.t), it.y);
    }
    props = props.filter((it) => it.t < it.life);
    for (const b of bits) {
      b.t += dt;
      if (b.t < 0) continue;
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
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
      if (w.t < 0) continue;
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

  /** A very large, very polite paw. Its fingers are at x and the arm trails off to the right. */
  function bigPaw(x, y) {
    const { fur } = Cats.byId('fluffington');
    const arm = `M${x + 1500},${y} H${x + 90}`;
    line(ctx, arm, INK, 330); line(ctx, arm, fur[1], 304);
    for (let k = 0; k < 4; k++) line(ctx, `M${x + 640 + k * 130},${y - 140} q36,140 0,280`, fur[0], 34);
    box(ctx, x + 380, y - 178, 120, 356, 26, '#fff', 13); oval(ctx, x + 440, y, 22, 22, '#ffd43d', 9);
    path(ctx, `M${x + 370},${y - 165} H${x + 130} C${x - 60},${y - 190} ${x - 60},${y + 190} ${x + 130},${y + 165} H${x + 370}Z`, '#fffaf4', 13);
    line(ctx, `M${x + 6},${y - 58} h104 M${x + 6},${y + 58} h104`, INK, 12);
    for (let k = 0; k < 5; k++) line(ctx, `M${x + 520 + k * 60},${y - 230 + k * 115} h${240 + (k % 2) * 160}`, 'rgba(255,255,255,.8)', 12);
  }

  function drawDisco(world) {
    const inn = Math.min(1, (7 - world.dance) * 3, world.dance * 3);
    ctx.fillStyle = `rgba(40,10,70,${0.2 * inn})`; ctx.fillRect(0, 0, W, H);
    const colours = ['255,90,170', '110,230,255', '255,225,80', '130,255,150', '190,140,255'];
    colours.forEach((c, i) => {
      const a = Math.PI / 2 + Math.sin(clock * 1.7 + i * 1.3) * 0.9, long = Math.hypot(W, H), wide = 0.09;
      ctx.beginPath(); ctx.moveTo(W / 2, -20);
      ctx.lineTo(W / 2 + Math.cos(a - wide) * long, Math.sin(a - wide) * long); ctx.lineTo(W / 2 + Math.cos(a + wide) * long, Math.sin(a + wide) * long);
      ctx.fillStyle = `rgba(${c},${0.3 * inn})`; ctx.fill();
    });
    for (let i = 0; i < 18; i++) {                         // spots of light sliding over the floor
      const x = ((i * 137 + clock * 90) % (W + 80)) - 40, y = (i * 211 + Math.sin(clock + i) * 40) % H;
      ctx.beginPath(); ctx.ellipse(x, y, 13, 9, 0, 0, 7); ctx.fillStyle = `rgba(${colours[i % 5]},${0.4 * inn})`; ctx.fill();
    }
    ctx.save(); ctx.translate(W / 2, -110 + 200 * inn); ctx.scale(tile / 105, tile / 105);
    Art.draw(ctx, 'discoball', 0, 0, { sx: 0.94 + Math.sin(clock * 6) * 0.06 });
    ctx.restore();
  }

  function drawSlow(world) {
    const inn = Math.min(1, (7 - world.slow) * 3, world.slow * 2), r = Math.min(W, H) * 0.34;
    ctx.fillStyle = `rgba(255,196,110,${0.24 * inn})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.3 * inn; ctx.translate(W / 2, H * 0.46);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#7a4a1c'; ctx.fillStyle = 'rgba(255,243,220,.5)';
    ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); ctx.stroke(); }
    for (const [a, long] of [[clock * 0.5, 0.7], [clock * 0.09 + 2, 0.46]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * long, Math.sin(a) * r * long); ctx.stroke(); }
    ctx.restore();
  }

  /** The super move moment: a slanted banner with a very determined face. */
  function drawCutin(dt) {
    cutin.t += dt;
    const { p, t } = cutin;
    const cat = Cats.byId(p.cat), left = p.seat === 0;
    const inn = Math.min(1, t / 0.13), out = Math.max(0, (t - 0.62) / 0.16);
    if (out >= 1) { cutin = null; return; }
    const tall = Math.min(H * 0.3, W * 0.34), slide = (1 - inn) * -W * 1.3 + out * out * W * 1.4;
    ctx.save();
    ctx.translate(W / 2, H * 0.42); ctx.rotate(-0.09); ctx.scale(left ? 1 : -1, 1); ctx.translate(slide, 0);
    const base = cat.fur[1] === 'rainbow' ? '#8a5bff' : cat.scarf[1];
    ctx.fillStyle = INK; ctx.fillRect(-W, -tall / 2 - 9, W * 2, tall + 18);
    ctx.fillStyle = base; ctx.fillRect(-W, -tall / 2, W * 2, tall);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.4)'; const y = -tall / 2 + ((i * 61) % 97) / 97 * tall; ctx.fillRect(((i * 397 - t * 3600) % (W * 2) + W * 2) % (W * 2) - W, y, W * 0.3, 3 + (i % 3) * 2); }
    ctx.save(); ctx.beginPath(); ctx.rect(-W, -tall * 1.2, W * 2, tall * 1.7); ctx.clip();
    Cats.draw(ctx, p.cat, -W * 0.27, tall * 1.02, { look: 'right', mood: 'meow', size: tall / 88, tilt: -0.06, t: clock });
    ctx.restore();
    ctx.scale(left ? 1 : -1, 1);
    const text = `${cat.power.toUpperCase()}!`;
    let size = tall * 0.42;
    ctx.font = `${size}px "Titan One", sans-serif`;
    size *= Math.min(1, (W * 0.5) / ctx.measureText(text).width);
    label(text, (left ? 1 : -1) * W * 0.16, 0, size * (1 + Math.max(0, 0.25 - t) * 1.4), '#fff');
    ctx.restore();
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
    init, render, on, enterRoom, BANNER,
    setIris(v) { iris = v; },
    party() { confetti(BASKET * 100, -cam.y * 100 - (H / u) * 0.7, 60); },
  };
})();

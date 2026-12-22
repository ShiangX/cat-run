/* The rules of Flush Hour. No drawing, no sound, no page: everything the player sees and
 * hears is made from the state in here plus the events it reports. Runs in Node for the tests.
 *
 * Distances are in tiles. Row 0 is where the cats start, and rows count upward to the basket.
 */
(function (root) {
  'use strict';

  const COLS = 9;              // columns a cat can stand on, 0 to 8
  const BASKET = 4;            // the column the basket sits on
  const LOOP_FROM = -10;       // traffic wraps around a loop wider than any screen
  const LOOP = 28;
  const HEARTS = 3;
  const METER = 8;             // fish needed for a MEGA MEOW
  const HOP = 0.15;            // seconds in the air
  const OOPS = { bonk: 1.55, splash: 1.45 };
  const ZOOM = 5;              // seconds of zoomies from one catnip
  const STRAGGLE = 6;          // rows behind before a bubble comes to get you

  const THEMES = ['bathroom', 'kitchen', 'livingroom', 'garden', 'beach', 'snow', 'haunted', 'space'];
  const STEP = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };

  const wrap = (x) => ((x - LOOP_FROM) % LOOP + LOOP) % LOOP + LOOP_FROM;
  const lerp = (a, b, k) => a + (b - a) * k;
  const onBoard = (x) => x > -0.6 && x < COLS - 0.4;

  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------ building a room

  // Hazards come in chunks with a safe floor row between them. `from` is the first room a
  // chunk can show up in, and it always shows up in that room, so each trick gets a debut.
  const CHUNKS = [
    { rows: ['road'], from: 1, weight: 4 },
    { rows: ['river'], from: 1, weight: 3 },
    { rows: ['road', 'road'], from: 3, weight: 4 },
    { rows: ['dash'], from: 2, weight: 2 },
    { rows: ['river', 'river'], from: 4, weight: 3 },
    { rows: ['road', 'dash'], from: 5, weight: 2 },
    { rows: ['road', 'road', 'road'], from: 6, weight: 3 },
    { rows: ['river', 'road'], from: 7, weight: 2 },
  ];

  function plan(n, rand) {
    if (n === 1) return ['road', 'road', 'river', 'road', 'road'].map((k) => [k]);
    const open = CHUNKS.filter((c) => c.from <= n);
    const total = open.reduce((s, c) => s + c.weight, 0);
    const draw = () => {
      let r = rand() * total;
      return open.find((c) => (r -= c.weight) < 0) || open[0];
    };
    const count = Math.min(5 + Math.floor((n - 1) / 2), 9);
    const picks = Array.from({ length: count }, draw);
    open.filter((c) => c.from === n).forEach((c, i) => { picks[1 + i * 2] = c; });
    if (!picks.some((c) => c.rows.includes('river'))) picks[count - 1] = CHUNKS[1];
    return picks.map((c) => c.rows);
  }

  function road(n, rand, pace) {
    const dir = rand() < 0.5 ? 1 : -1;
    const speed = Math.min(1.35 + n * 0.13, 3.3) * (0.8 + rand() * 0.5) * pace;
    const gap = Math.max(6.6 - n * 0.25, 4.3) * (0.9 + rand() * 0.35);
    const count = Math.floor(LOOP / gap);
    const each = LOOP / count;
    const shift = rand() * each;
    const cars = Array.from({ length: count }, (_, i) => ({
      x: wrap(LOOP_FROM + shift + i * each + (rand() - 0.5) * (each - 3.6)),
      away: null,              // or the seconds since something sent it flying
    }));
    const mats = [];
    if (n === 1 || rand() < Math.max(0.3, 1.05 - n * 0.12)) mats.push(2 + Math.floor(rand() * 5));
    return { kind: 'road', dir, speed, cars, mats, things: {} };
  }

  function river(n, rand, pace, dir) {
    const speed = Math.min(0.75 + n * 0.07, 1.8) * (0.85 + rand() * 0.35) * pace;
    const long = n < 3 ? 4 : n < 6 ? 3 : 2;
    const train = [];
    let total = 0;
    while (total < LOOP - 2) {
      const len = long + Math.floor(rand() * 2);
      const gap = 1.6 + rand() * Math.min(0.5 + n * 0.15, 1.4);
      train.push({ len, gap });
      total += len + gap;
    }
    // resize the gaps so the rafts go exactly once around the loop
    const solid = train.reduce((s, r) => s + r.len, 0);
    const stretch = (LOOP - solid) / (total - solid);
    let x = LOOP_FROM;
    const rafts = train.map(({ len, gap }) => {
      const raft = { x, len };
      x += len + gap * stretch;
      return raft;
    });
    return { kind: 'river', dir, speed, rafts, things: {} };
  }

  const dash = (rand, pace) => ({
    kind: 'dash', dir: rand() < 0.5 ? 1 : -1, speed: 13 * pace, things: {}, pause: 2.4 + rand() * 2,
    roller: { kind: 'wait', t: 1 + rand() * 2.5 },
  });

  const floor = () => ({ kind: 'floor', things: {} });

  function buildRoom(n, rand, easy) {
    const pace = easy ? 0.6 : 1;
    const rows = [floor(), floor()];
    for (const chunk of plan(n, rand)) {
      let flow = rand() < 0.5 ? 1 : -1;
      for (const kind of chunk) {
        if (kind === 'road') rows.push(road(n, rand, pace));
        else if (kind === 'dash') rows.push(dash(rand, pace));
        else { rows.push(river(n, rand, pace, flow)); flow = -flow; }   // neighbours flow opposite ways
      }
      rows.push(floor());
    }
    const last = rows.length - 1;
    rows.push({ kind: 'goal', things: {} });
    furnish(rows, last, n, rand);
    return { number: n, theme: THEMES[(n - 1) % THEMES.length], rows };
  }

  function furnish(rows, last, n, rand) {
    const spare = [];
    for (let r = 2; r <= last; r++) {
      const row = rows[r];
      const free = Array.from({ length: COLS }, (_, c) => c).sort(() => rand() - 0.5);
      if (row.kind === 'road') {
        for (const m of row.mats) row.things[m] = { kind: 'fish' };
        continue;
      }
      if (row.kind !== 'floor') continue;
      const blocks = Math.floor(rand() * 3.4);
      for (let i = 0; i < blocks; i++) {
        const c = free.pop();
        if (r === last && Math.abs(c - BASKET) <= 2) continue;       // keep the way to the basket open
        row.things[c] = { kind: 'block', look: Math.floor(rand() * 1000) };
      }
      const line = rows[r - 1].mats && rows[r - 1].mats[0];
      const lure = line !== undefined && !row.things[line] ? line : free.pop();
      row.things[lure] = { kind: 'fish' };
      if (rand() < 0.4) row.things[free.pop()] = { kind: 'fish' };
      spare.push([r, free]);
    }
    const treats = n === 1 ? ['cucumber', 'catnip'] : ['cucumber', 'catnip', 'box'];
    if (n >= 4) treats.push(rand() < 0.5 ? 'cucumber' : 'box');
    if (n % 3 === 0) treats.push('heart');
    for (const kind of treats) {
      // a cucumber flings you forward, so it needs somewhere ahead to land
      const spots = spare.filter(([r, free]) => (kind !== 'cucumber' || r < last)
        && free.some((c) => !rows[r].things[c]));
      if (!spots.length) continue;
      const [r, free] = spots[Math.floor(rand() * spots.length)];
      rows[r].things[free.find((c) => !rows[r].things[c])] = { kind };
      spare.splice(spare.findIndex((s) => s[0] === r), 1);
    }
  }

  // ------------------------------------------------------------------ how traffic behaves

  /** How high a toilet is off the ground. Every fluffy mat is a ramp, so mats are always safe. */
  function carLift(row, x) {
    let high = 0;
    for (const m of row.mats) high = Math.max(high, 1.35 * (1 - ((x - m) / 1.7) ** 2));
    return high;
  }

  function moveRow(row, dt) {
    if (row.kind === 'road') {
      for (const car of row.cars) {
        if (car.away !== null) car.away += dt;
        const next = car.x + row.dir * row.speed * dt;
        car.x = wrap(next);
        if (Math.abs(car.x - next) > 1) car.away = null;     // back around, like nothing happened
      }
    } else if (row.kind === 'river') {
      for (const raft of row.rafts) raft.x = wrap(raft.x + row.dir * row.speed * dt);
    } else if (row.kind === 'dash') {
      const r = row.roller;
      if (r.kind === 'roll') {
        r.x += row.dir * row.speed * dt;
        if (Math.abs(r.x - BASKET) > 13) row.roller = { kind: 'wait', t: row.pause };
      } else if ((r.t -= dt) <= 0) {
        row.roller = r.kind === 'wait' ? { kind: 'warn', t: 1.15 } : { kind: 'roll', x: BASKET - row.dir * 12.5 };
        return row.roller.kind;
      }
    }
    return null;
  }

  function carAt(row, x) {
    return row.cars.find((c) => c.away === null && Math.abs(c.x - x) < 0.92 && carLift(row, c.x) < 0.6);
  }

  function seatNear(row, x, ahead, reach) {
    let best = null;
    for (const raft of row.rafts) {
      for (let i = 0; i < raft.len; i++) {
        const at = raft.x + i + row.dir * row.speed * ahead;
        const d = Math.abs(at - x);
        if (d < reach && onBoard(at) && (!best || d < best.d)) best = { raft, slot: i, x: at, d };
      }
    }
    return best;
  }

  // ------------------------------------------------------------------ the world

  class World {
    constructor({ seats = 1, easy = false, room = 1, seed = Date.now() } = {}) {
      this.rand = seeded(seed);
      this.easy = easy;
      this.events = [];
      this.time = 0;
      this.steps = 0;            // the score: new rows reached, over the whole run
      this.fish = 0;
      this.meter = 0;
      this.tally = { bonk: 0, splash: 0, meow: 0, smash: 0 };
      this.players = Array.from({ length: seats }, (_, seat) => ({ seat, hearts: HEARTS }));
      this.enter(room);
    }

    enter(number) {
      this.room = buildRoom(number, this.rand, this.easy);
      this.phase = { kind: 'play' };
      this.waves = [];
      this.far = 0;
      const n = this.players.length;
      for (const p of this.players) {
        const x = n === 1 ? BASKET : BASKET - 1 + p.seat * 2;
        Object.assign(p, {
          row: 0, x, face: 'up', state: { kind: 'sit' }, safe: { row: 0, x },
          ride: null, box: false, zoom: 0, guard: 0, soggy: 0, idle: 0, meow: 0, next: null, hops: 0,
          hearts: Math.min(HEARTS, p.hearts + 1),
        });
      }
    }

    nextRoom() { this.enter(this.room.number + 1); }

    say(type, detail) { this.events.push({ type, ...detail }); }

    /** Everything that happened since the last call. */
    drain() { const e = this.events; this.events = []; return e; }

    lead() {
      const up = this.players.filter((p) => p.state.kind !== 'out');
      return (up.length ? up : this.players).reduce((a, b) => (b.row > a.row ? b : a));
    }

    // ---- what a player can do

    hop(seat, dir) {
      const p = this.players[seat];
      if (!p || this.phase.kind !== 'play') return;
      if (p.state.kind === 'sit') this.startHop(p, dir);
      else if (p.state.kind === 'hop') p.next = dir;
    }

    startHop(p, dir) {
      const [dx, dy] = STEP[dir];
      const to = { row: p.row + dy, x: p.x + dx };
      const row = this.room.rows[to.row];
      const dur = p.zoom > 0 ? HOP * 0.6 : HOP;
      p.face = dir;
      p.idle = 0;
      let seat = null;
      if (!row) return this.bump(p);
      if (row.kind === 'goal') {
        if (Math.abs(to.x - BASKET) > 1.5) return this.bump(p);
        to.x = BASKET;
      } else if (row.kind === 'river') {
        if (!onBoard(to.x)) return this.bump(p);
        seat = seatNear(row, to.x, dur, 0.72);
        if (seat) to.x = seat.x;
      } else {
        const x = this.openSpot(row, to.x);
        if (x === null) return this.bump(p);
        to.x = x;
      }
      p.ride = null;
      p.hops++;
      p.state = { kind: 'hop', t: 0, dur, from: { row: p.row, x: p.x }, to, seat, high: 0.38 };
      this.say('hop', { p });
    }

    /** The nearest column to stand on. Coming off a raft you may be between two, so try both. */
    openSpot(row, x) {
      const near = Math.round(x);
      const other = near + (x > near ? 1 : -1);
      const ok = (c) => c >= 0 && c < COLS && !(row.things[c] && row.things[c].kind === 'block');
      if (ok(near)) return near;
      return Math.abs(x - near) > 0.2 && ok(other) ? other : null;
    }

    bump(p) { p.next = null; this.say('bump', { p }); }

    meow(seat) {
      const p = this.players[seat];
      if (!p || this.phase.kind !== 'play' || !['sit', 'hop'].includes(p.state.kind)) return;
      this.tally.meow++;
      if (this.meter < METER) {
        p.meow = 0.45;
        return this.say('meow', { p });
      }
      this.meter = 0;
      for (const q of this.players) {
        if (q.state.kind === 'out') continue;
        q.meow = 1.1;
        this.waves.push({ x: q.x, row: q.row, r: 0 });
      }
      this.say('megameow', { p });
    }

    // ---- time

    step(dt) {
      this.time += dt;
      for (const [r, row] of this.room.rows.entries()) {
        const news = moveRow(row, dt);
        if (news) this.say(news, { row: r, dir: row.dir });
      }
      for (const w of this.waves) {
        w.r += 15 * dt;
        for (const [r, row] of this.room.rows.entries()) {
          if (row.kind !== 'road') continue;
          for (const car of row.cars) {
            if (car.away === null && Math.hypot(car.x - w.x, r - w.row) < w.r) this.launch(car, r);
          }
        }
      }
      this.waves = this.waves.filter((w) => w.r < 10);
      if (this.phase.kind === 'clear') this.phase.t += dt;
      for (const p of this.players) this.stepPlayer(p, dt);
      if (this.phase.kind === 'play' && this.players.every((p) => p.state.kind === 'out')) {
        this.phase = { kind: 'over' };
        this.say('over');
      }
    }

    launch(car, r) {
      car.away = 0;
      this.tally.smash++;
      this.say('smash', { row: r, x: car.x });
    }

    stepPlayer(p, dt) {
      const s = p.state;
      const row = this.room.rows[p.row];
      p.guard = Math.max(0, p.guard - dt);
      p.soggy = Math.max(0, p.soggy - dt);
      p.meow = Math.max(0, p.meow - dt);
      // zoomies wait for dry land before they run out
      const overWater = row.kind === 'river' && !p.ride;
      if (p.zoom > 0) p.zoom = Math.max(overWater ? 0.3 : 0, p.zoom - dt);

      if (s.kind === 'sit') {
        p.idle += dt;
        if (p.ride) {
          p.x = p.ride.raft.x + p.ride.slot;
          if (!onBoard(p.x)) return this.oops(p, 'splash');
        }
        this.checkTraffic(p, row, dt);
        this.checkStraggler(p);
      } else if (s.kind === 'hop') {
        s.t += dt / s.dur;
        const k = Math.min(1, s.t);
        p.x = lerp(s.from.x, s.to.x, k);
        if (k >= 0.5) p.row = s.to.row;
        if (s.high < 1) this.checkTraffic(p, this.room.rows[p.row], dt);
        if (k > 0.9999 && p.state === s) this.land(p, s);
      } else if (s.kind === 'oops') {
        s.t += dt;
        if (s.t >= OOPS[s.how]) this.recover(p, s);
      } else if (s.kind === 'bubble') {
        s.t += dt / s.dur;
        p.x = lerp(s.from.x, s.to.x, Math.min(1, s.t));
        if (s.t >= 1) {
          p.row = s.to.row; p.x = s.to.x; p.safe = { ...s.to }; p.guard = 1.5;
          p.state = { kind: 'sit' };
          this.say('pop', { p });
        }
      }
    }

    checkTraffic(p, row, dt) {
      if (row.kind === 'road') {
        const car = carAt(row, p.x);
        if (car && p.zoom > 0) return this.launch(car, p.row);
        if (car && p.guard <= 0) {
          if (p.box) { this.launch(car, p.row); }
          return this.oops(p, 'bonk');
        }
        const step = row.dir * row.speed * dt;
        for (const c of row.cars) {
          if (c.away === null && (c.x - p.x) * (c.x - step - p.x) <= 0 && carLift(row, c.x) >= 0.6) this.say('leap', { p });
        }
      } else if (row.kind === 'dash' && row.roller.kind === 'roll') {
        if (Math.abs(row.roller.x - p.x) < 1.05 && p.guard <= 0 && p.zoom <= 0) this.oops(p, 'bonk');
      }
    }

    checkStraggler(p) {
      const lead = this.lead();
      if (lead === p || lead.row - p.row < STRAGGLE || lead.safe.row <= p.row) return;
      p.ride = null;
      p.state = { kind: 'bubble', t: 0, dur: 1.4, from: { row: p.row, x: p.x }, to: { ...lead.safe } };
      this.say('bubble', { p });
    }

    land(p, s) {
      const row = this.room.rows[p.row];
      p.state = { kind: 'sit' };
      if (p.row > this.far) {
        this.steps += p.row - this.far;
        this.far = p.row;
        this.say('step', { p });
      }
      if (row.kind === 'goal') return this.arrive(p);
      if (row.kind === 'river') {
        if (s.seat) {
          p.ride = { raft: s.seat.raft, slot: s.seat.slot };
          this.say('board', { p });
        } else if (p.zoom > 0) this.say('skim', { p });
        else return this.oops(p, 'splash');
      } else {
        const col = Math.round(p.x);
        const onMat = row.kind === 'road' && row.mats.includes(col);
        if (row.kind === 'floor' || onMat) p.safe = { row: p.row, x: col };
        if (onMat) this.say('mat', { p });
        const thing = row.things[col];
        if (thing && thing.kind !== 'block') this.take(p, row, col, thing);
      }
      if (p.next && p.state.kind === 'sit') {
        const dir = p.next;
        p.next = null;
        this.startHop(p, dir);
      }
    }

    take(p, row, col, thing) {
      if (thing.kind === 'cucumber') return this.panic(p);       // it stays put, ready for next time
      delete row.things[col];
      if (thing.kind === 'fish') {
        this.fish++;
        this.meter = Math.min(METER, this.meter + 1);
      } else if (thing.kind === 'catnip') p.zoom = ZOOM;
      else if (thing.kind === 'box') p.box = true;
      else if (thing.kind === 'heart') p.hearts = Math.min(HEARTS, p.hearts + 1);
      this.say(thing.kind, { p, full: thing.kind === 'fish' && this.meter === METER });
    }

    /** Cats and cucumbers do not mix. Fling the cat to a safe floor row up ahead. */
    panic(p) {
      const rows = this.room.rows;
      const clear = (r, c) => c >= 0 && c < COLS && !['block', 'cucumber'].includes((rows[r].things[c] || {}).kind);
      let to = null;
      for (let r = p.row + 1; r < rows.length; r++) {
        if (rows[r].kind !== 'floor' || (to && r > p.row + 4)) continue;
        const near = [0, 1, -1, 2, -2, 3, -3, 4, -4].map((d) => Math.round(p.x) + d).find((c) => clear(r, c));
        if (near !== undefined) to = { row: r, x: near };
      }
      if (!to) return;
      p.next = null;
      p.face = 'down';
      p.state = { kind: 'hop', t: 0, dur: 0.95, from: { row: p.row, x: p.x }, to, seat: null, high: 3.4 };
      this.say('cucumber', { p });
    }

    arrive(p) {
      if (this.phase.kind !== 'play') return;
      p.state = { kind: 'nap' };
      this.phase = { kind: 'clear', t: 0 };
      this.say('clear', { p });
    }

    oops(p, how) {
      if (this.phase.kind !== 'play') { p.state = { kind: 'sit' }; p.guard = 9; return; }
      const saved = p.box;
      p.box = false;
      p.ride = null;
      p.next = null;
      this.tally[how]++;
      if (saved) this.say('boxpop', { p });
      if (saved && how === 'bonk') { p.guard = 1.4; return; }
      if (!saved && !this.easy) p.hearts--;
      p.state = { kind: 'oops', how, t: 0, gag: Math.floor(this.rand() * 2) };
      this.say(how, { p });
    }

    recover(p, s) {
      if (p.hearts <= 0) { p.state = { kind: 'out' }; return this.say('out', { p }); }
      p.row = p.safe.row;
      p.x = p.safe.x;
      p.face = 'down';
      p.idle = 0;
      p.guard = 1.8;
      p.zoom = 0;
      p.soggy = s.how === 'splash' ? 4 : 0;
      p.state = { kind: 'sit' };
      this.say('back', { p });
    }
  }

  /** Where a cat is right now, for drawing: tiles across, rows up, and height off the ground. */
  function pose(p) {
    const s = p.state;
    if (s.kind === 'hop' || s.kind === 'bubble') {
      const k = Math.min(1, s.t);
      return {
        x: p.x, y: lerp(s.from.row, s.to.row, k),
        lift: s.kind === 'hop' ? Math.sin(Math.PI * k) * s.high : Math.sin(Math.PI * k) * 0.8 + 0.2, k,
      };
    }
    return { x: p.x, y: p.row, lift: 0, k: 0 };
  }

  const api = { World, buildRoom, seeded, moveRow, carAt, carLift, seatNear, pose, COLS, BASKET, HEARTS, METER, ZOOM, OOPS, THEMES };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rules = api;
})(typeof window === 'undefined' ? globalThis : window);

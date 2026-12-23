/* node --test
 *
 * The big one is `solve`: it searches for a way through a room, then plays those exact key
 * presses on a real World. If a room can't be finished without getting hit, that shows up here
 * and not on somebody's iPad.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/world.js');
const { CATS, SUPERS } = require('../js/powers.js');

const DT = 0.05;
const HOP_TICKS = 3;
const DIRS = { up: [0, 1], left: [-1, 0], right: [1, 0], down: [0, -1] };

/** Breadth-first search over (tick, place). Returns [[tick, dir], ...] or null.
 *  Steers around catnip too: zoomies hop faster, which would throw the timing off. */
function solve(room, limit = 2400) {
  const film = [];
  const rows = structuredClone(room.rows);
  for (let i = 0; i < limit; i++) {
    rows.forEach((row) => R.moveRow(row, DT));
    film.push(structuredClone(rows));
  }
  const at = (tick, s) => (s.raft === undefined ? s.x : film[tick][s.row].rafts[s.raft].x + s.slot);
  const safe = (tick, row, x) => {
    const lane = film[tick][row];
    if (lane.kind === 'road') return !R.carAt(lane, x) && !R.carAt(lane, x - lane.dir * 0.15) && !R.carAt(lane, x + lane.dir * 0.15);
    if (lane.kind === 'dash') return lane.roller.kind !== 'roll' || Math.abs(lane.roller.x - x) > 1.9;
    return x > -0.4 && x < 8.4;
  };
  const start = { row: 0, x: R.BASKET, tick: 0, path: null };
  const seen = new Set();
  let edge = [start];
  while (edge.length) {
    const next = [];
    for (const s of edge) {
      if (s.tick + HOP_TICKS + 1 >= limit) continue;
      const push = (n) => {
        const key = `${n.tick}|${n.row}|${n.raft ?? 'x'}|${n.slot ?? n.x}`;
        if (!seen.has(key)) { seen.add(key); next.push(n); }
      };
      let still = true;
      for (let i = 1; i <= HOP_TICKS; i++) still = still && safe(s.tick + i, s.row, at(s.tick + i, s));
      if (still) push({ ...s, tick: s.tick + HOP_TICKS });
      for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
        const row = s.row + dy;
        const from = at(s.tick, s);
        const lane = room.rows[row];
        if (!lane) continue;
        const path = { tick: s.tick, dir, prev: s.path };
        const land = { row, tick: s.tick + HOP_TICKS, path };
        if (lane.kind === 'goal') {
          if (Math.abs(from + dx - R.BASKET) <= 1.5 && safe(s.tick + 1, s.row, from)) {
            const keys = [];
            for (let p = path; p; p = p.prev) keys.unshift([p.tick, p.dir]);
            return keys;
          }
          continue;
        }
        if (lane.kind === 'river') {
          const seat = R.seatNear(film[s.tick][row], from + dx, 0.15, 0.6);
          if (!seat) continue;
          push({ ...land, raft: film[s.tick][row].rafts.indexOf(seat.raft), slot: seat.slot });
          continue;
        }
        const x = Math.round(from + dx);
        const thing = lane.things[x];
        if (x < 0 || x > 8 || (thing && ['block', 'cucumber', 'catnip'].includes(thing.kind))) continue;
        if (Math.abs(x - (from + dx)) > 0.45) continue;
        let clear = true;
        for (let i = 1; i <= HOP_TICKS; i++) {
          clear = clear && safe(s.tick + i, i * 2 < HOP_TICKS ? s.row : row, from + (x - from) * (i / HOP_TICKS));
        }
        if (clear) push({ ...land, x });
      }
    }
    edge = next;
  }
  return null;
}

function play(world, keys) {
  const bad = [];
  let tick = 0;
  const run = (until) => {
    while (tick < until) {
      world.step(DT);
      tick++;
      bad.push(...world.drain().filter((e) => ['bonk', 'splash'].includes(e.type)));
    }
  };
  for (const [when, dir] of keys) { run(when + 1); world.hop(0, dir); }
  run(tick + 6);
  return bad;
}

test('every room can be finished without getting hit once', () => {
  let rooms = 0;
  for (let number = 1; number <= 16; number++) {
    for (let seed = 1; seed <= 6; seed++) {
      const world = new R.World({ seed: seed * 100 + number });
      world.enter(number);
      const keys = solve(world.room);
      assert.ok(keys, `room ${number}, seed ${seed} has no way through`);
      const bad = play(world, keys);
      assert.deepEqual(bad.map((e) => e.type), [], `room ${number}, seed ${seed}`);
      assert.equal(world.phase.kind, 'clear', `room ${number}, seed ${seed} never reached the basket`);
      rooms++;
    }
  }
  assert.equal(rooms, 96);
});

/** A world with one lane of our choosing between two floors. */
function lane(row, opts) {
  const w = new R.World({ seed: 1, ...opts });
  const floor = () => ({ kind: 'floor', things: {} });
  w.room.rows = [floor(), { things: {}, ...row }, floor(), floor(), { kind: 'goal', things: {} }];
  return w;
}
const run = (w, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) w.step(1 / 60); return w.drain().map((e) => e.type); };
const toilet = (x, mats = []) => ({ kind: 'road', dir: 1, speed: 2, mats, cars: [{ x, away: null }] });

test('a toilet costs a heart and puts you back where you were safe', () => {
  const w = lane(toilet(2.5));
  w.hop(0, 'up');
  assert.ok(run(w, 1).includes('bonk'));
  assert.equal(w.players[0].hearts, R.HEARTS - 1);
  run(w, 1.5);
  assert.deepEqual([w.players[0].row, w.players[0].x, w.players[0].state.kind], [0, 4, 'sit']);
});

test('kitten mode never takes a heart', () => {
  const w = lane(toilet(2.5), { easy: true });
  w.hop(0, 'up');
  assert.ok(run(w, 1).includes('bonk'));
  assert.equal(w.players[0].hearts, R.HEARTS);
});

test('a toilet leaps over a cat on a fluffy mat', () => {
  const w = lane(toilet(-2, [4]));
  w.hop(0, 'up');
  const seen = run(w, 5);
  assert.ok(seen.includes('leap'));
  assert.ok(!seen.includes('bonk'));
});

test('missing the duck is a splash, landing on it carries you along', () => {
  const pond = (x) => ({ kind: 'river', dir: 1, speed: 1, rafts: [{ x, len: 3 }] });
  const miss = lane(pond(-6));
  miss.hop(0, 'up');
  assert.ok(run(miss, 0.5).includes('splash'));
  const ride = lane(pond(3));
  ride.hop(0, 'up');
  run(ride, 1.15);
  assert.equal(ride.players[0].state.kind, 'sit');
  assert.ok(ride.players[0].x > 4.8, `carried to ${ride.players[0].x}`);
});

test('a cardboard box takes the hit instead of a heart', () => {
  const w = lane(toilet(2.5));
  w.players[0].box = true;
  w.hop(0, 'up');
  assert.ok(run(w, 1).includes('boxpop'));
  assert.equal(w.players[0].hearts, R.HEARTS);
  assert.equal(w.players[0].box, false);
});

test('zoomies knock toilets away', () => {
  const w = lane(toilet(2.5));
  w.players[0].fx.zoom = 5;
  w.hop(0, 'up');
  const seen = run(w, 1);
  assert.ok(seen.includes('smash') && !seen.includes('bonk'));
});

test('a launched toilet is launched once, and stays gone until it comes back around', () => {
  const w = lane(toilet(-1.37));
  w.players[0].meter = CATS.biscuit.need;
  w.meow(0);
  assert.equal(run(w, 1.5).filter((e) => e === 'smash').length, 1);
  assert.notEqual(w.room.rows[1].cars[0].away, null);
  run(w, 9);                                                  // far enough to go off one end
  assert.equal(w.room.rows[1].cars[0].away, null);
});

test('mashing random keys never puts a cat somewhere impossible', () => {
  const rand = R.seeded(77);
  for (let seed = 0; seed < 24; seed++) {
    const names = Object.keys(CATS);
    const w = new R.World({ cats: seed % 2 ? [names[seed % 12], names[(seed + 5) % 12]] : [names[seed % 12]], easy: true, seed });
    for (let i = 0; i < 60 * 90; i++) {
      if (rand() < 0.14) w.hop(Math.floor(rand() * 2), ['up', 'up', 'up', 'left', 'right', 'down'][Math.floor(rand() * 6)]);
      if (rand() < 0.01) w.meow(0);
      w.step(1 / 60);
      w.drain();
      for (const p of w.players) {
        assert.ok(p.x > -1.6 && p.x < R.COLS + 0.6 && w.room.rows[p.row], `x ${p.x}, row ${p.row}`);
        if (p.state.kind !== 'sit') continue;
        const row = w.room.rows[p.row];
        const under = row.things[Math.round(p.x)];
        assert.ok(row.kind === 'river' || !under || under.kind !== 'block' || R.has(p, 'over'), 'standing inside the furniture');
      }
      if (w.phase.kind === 'clear' && w.phase.t > 0.5) w.nextRoom();
    }
    assert.ok(w.room.number > 1, `seed ${seed} never got out of room 1`);
  }
});

test('a cucumber flings the cat forward to a safe floor', () => {
  const w = lane(toilet(-8));
  w.room.rows[0].things[3] = { kind: 'cucumber' };
  w.hop(0, 'left');
  const seen = run(w, 1.4);
  assert.ok(seen.includes('cucumber'));
  assert.ok(w.players[0].row >= 2);
  assert.equal(w.room.rows[w.players[0].row].kind, 'floor');
});

test('you cannot hop through a potted plant or off the edge', () => {
  const w = lane(toilet(-8));
  w.room.rows[0].things[3] = { kind: 'block', look: 0 };
  w.hop(0, 'left');
  assert.deepEqual(run(w, 0.3), ['bump']);
  w.hop(0, 'down');
  assert.deepEqual(run(w, 0.3), ['bump']);
  assert.equal(w.players[0].x, 4);
});

test('with two cats the run ends only when both are out, and a new room brings one back', () => {
  const w = new R.World({ cats: ['biscuit', 'mochi'], seed: 3 });
  w.players[0].hearts = 0;
  w.players[0].state = { kind: 'out' };
  run(w, 0.1);
  assert.equal(w.phase.kind, 'play');
  w.nextRoom();
  assert.equal(w.players[0].hearts, 1);
  for (const p of w.players) p.state = { kind: 'out' };
  assert.ok(run(w, 0.1).includes('over'));
});

test('a cat left far behind gets a bubble ride to the front', () => {
  const w = new R.World({ cats: ['biscuit', 'mochi'], seed: 3 });
  const [slow, fast] = w.players;
  fast.row = 9; fast.x = 4; fast.safe = { row: 9, x: 4 };
  assert.ok(run(w, 2).includes('bubble'));
  assert.equal(slow.row, 9);
});

test('every stage in the running order has all of its art', () => {
  const read = (f) => require('node:fs').readFileSync(require('node:path').join(__dirname, '../js', f), 'utf8');
  const Art = new Function(`${read('art.js')}; return Art;`)();
  const Stages = new Function('Art', 'Rules', `${read('stages.js')}; return Stages;`)(Art, R);
  for (const theme of R.THEMES) {
    const stage = Stages.LIST[theme];
    assert.ok(stage, `${theme} has no entry in stages.js`);
    for (const sprite of [stage.car, stage.raft, `roll-${theme}`, ...stage.blocks]) assert.ok(Art.names.has(sprite), `${theme} needs a drawing called ${sprite}`);
    for (const paint of ['floor', 'road', 'river', 'wall']) assert.equal(typeof stage[paint], 'function', `${theme} can't paint its ${paint}`);
    assert.ok(['sink', 'launch', 'drift'].includes(stage.dunk) && ['drip', 'smoke', 'shiver'].includes(stage.after), `${theme}: dunk or after`);
  }
  assert.equal(new Set(R.THEMES).size, 8);
});

// ---------------------------------------------------------------- twelve cats, twelve ways to play

/** Two roads, a river and another road, with a cat about to cross them. */
function course(cat, { ready = true, extra } = {}) {
  const w = new R.World({ cats: [cat], seed: 5 });
  const floor = () => ({ kind: 'floor', things: {} });
  const cars = (...xs) => ({ kind: 'road', dir: 1, speed: 2, mats: [], things: {}, cars: xs.map((x) => ({ x, away: null })) });
  w.room.rows = [floor(), cars(1, 7), floor(), { kind: 'river', dir: 1, speed: 1, rafts: [{ x: -8, len: 2 }], things: {} }, floor(), cars(4), floor(), { kind: 'goal', things: {} }];
  if (extra) extra(w.room.rows);
  if (ready) w.players[0].meter = CATS[cat].need;
  return [w, w.players[0]];
}
const cross = (w, hops, gap = 0.3) => { const seen = []; for (const dir of hops) { w.hop(0, dir); seen.push(...run(w, gap)); } return seen; };
const hurt = (seen) => seen.filter((e) => e === 'bonk' || e === 'splash');

test('every cat has a super that exists, and no two share one', () => {
  const supers = Object.values(CATS).map((c) => c.super);
  assert.equal(new Set(supers).size, 12);
  for (const s of supers) assert.equal(typeof SUPERS[s], 'function', s);
});

test('the meow button is only a meow until the fish are in', () => {
  const [w, p] = course('biscuit', { ready: false });
  w.meow(0);
  assert.deepEqual(run(w, 0.1), ['meow']);
  p.meter = CATS.biscuit.need;
  w.meow(0);
  assert.ok(run(w, 0.6).includes('smash'));
  assert.equal(p.meter, 0);
});

test('Biscuit pulls in fish from the next tile over', () => {
  const eats = (cat) => { const [w, p] = course(cat, { ready: false, extra: (rows) => { rows[0].things[2] = { kind: 'fish' }; } }); w.hop(0, 'left'); run(w, 0.3); return p.meter; };
  assert.equal(eats('biscuit'), 1);
  assert.equal(eats('mochi'), 0);
});

test('Mochi flies over traffic and water, and hangs in the air a moment without it', () => {
  const [w] = course('mochi', { extra: (rows) => { rows[1].cars = [3, 4, 5].map((x) => ({ x, away: null })); } });
  w.meow(0);
  assert.deepEqual(hurt(cross(w, ['up', 'up', 'up', 'up'])), []);
  const [v, p] = course('mochi', { ready: false });
  p.row = 2;
  v.hop(0, 'up');
  assert.deepEqual(hurt(run(v, 1)), []);
  assert.deepEqual(hurt(run(v, 1)), ['splash']);
});

test('Marshmallow shrugs off the first bonk of the room, and flattens traffic when giant', () => {
  const crash = (w) => { w.room.rows[1].cars = [{ x: 3.6, away: null }]; w.players[0].guard = 0; return run(w, 0.4); };
  const [w, p] = course('marshmallow', { ready: false });
  p.row = 1;
  assert.ok(crash(w).includes('boing'));
  assert.equal(p.hearts, R.HEARTS);
  assert.deepEqual(hurt(crash(w)), ['bonk']);
  const [v, q] = course('marshmallow');
  v.meow(0);
  q.row = 1;
  assert.ok(crash(v).includes('smash'));
  assert.equal(q.soft, true, 'being giant should not use up the free one');
});

test('Midnight vanishes and turns up on a safe floor ahead, or in the basket', () => {
  const [w, p] = course('midnight');
  w.meow(0);
  assert.deepEqual(hurt(run(w, 0.7)), []);
  assert.equal(p.row, 4);
  p.row = 6; p.meter = 99;
  w.meow(0);
  run(w, 0.7);
  assert.equal(w.phase.kind, 'clear');
});

test('Bubbles can swim, and her bubbles save everybody from three mistakes', () => {
  const [w, p] = course('bubbles', { ready: false });
  p.row = 2;
  w.hop(0, 'up');
  assert.deepEqual(hurt(run(w, 6)), []);
  assert.equal(p.row, 3);
  const two = new R.World({ cats: ['bubbles', 'soggy'], seed: 3 });
  two.players[0].meter = 99;
  two.meow(0);
  assert.deepEqual(two.players.map((q) => q.wrap), [3, 3]);
  two.oops(two.players[1], 'bonk');
  assert.deepEqual([two.players[1].wrap, two.players[1].hearts], [2, R.HEARTS]);
});

test('Professor Toast slows the world down, and is already flat', () => {
  const far = (slow) => { const [w] = course('toast'); if (slow) w.meow(0); run(w, 1); return w.room.rows[1].travel; };
  assert.ok(far(true) < far(false) * 0.4);
  const roll = (cat) => {
    const [w, p] = course(cat, { ready: false, extra: (rows) => { rows[1] = { kind: 'dash', dir: 1, speed: 13, mats: [], things: {}, pause: 3, roller: { kind: 'roll', x: 0 } }; } });
    p.row = 1;
    return hurt(run(w, 0.6));
  };
  assert.deepEqual([roll('toast'), roll('biscuit')], [[], ['bonk']]);
});

test('Captain Soggy walks his plank straight across everything', () => {
  const [w, p] = course('soggy', { extra: (rows) => { rows[2].things[4] = { kind: 'block', look: 1 }; } });
  w.meow(0);
  assert.deepEqual(hurt(cross(w, ['up', 'up', 'up', 'up', 'up', 'up'], 0.8)), []);
  assert.equal(p.row, 6);
  assert.equal(CATS.soggy.worth, 2);
});

test('Princess Toots rockets ahead, and traffic keeps its distance', () => {
  const [w, p] = course('toots');
  w.meow(0);
  assert.deepEqual(hurt(run(w, 1.1)), []);
  assert.equal(p.row, 6);
  const travel = (cat) => { const [v] = course(cat, { ready: false }); run(v, 1); return v.room.rows[1].travel; };
  assert.ok(Math.abs(travel('toots') - travel('biscuit') / 2) < 0.05);
});

test('Chef Meatball turns traffic into fish, and fish into hearts', () => {
  const [w, p] = course('meatball');
  w.meow(0);
  assert.deepEqual(Object.keys(w.room.rows[1].things), ['1', '7']);
  assert.ok(w.room.rows[1].cars.every((c) => c.away !== null));
  p.hearts = 1;
  for (let i = 0; i < CATS.meatball.heals; i++) w.eat(p, { x: 4, row: 0 });
  assert.equal(p.hearts, 2);
});

test('Sir Fluffington knocks furniture over, and his paw clears the way ahead', () => {
  const clutter = (rows) => { rows[0].things[3] = { kind: 'block', look: 1 }; rows[2].things[4] = { kind: 'block', look: 2 }; };
  const [w, p] = course('fluffington', { extra: clutter });
  w.hop(0, 'left');
  assert.ok(run(w, 0.3).includes('shove'));
  assert.equal(p.x, 3);
  w.meow(0);
  assert.equal(w.room.rows[2].things[4], undefined);
  assert.ok(w.room.rows[5].cars.every((c) => c.away !== null));
});

test('Sprinkles gets extra treats in every room, and gallops straight through traffic for fish', () => {
  const treats = (cat) => { let n = 0; for (let seed = 1; seed < 9; seed++) for (const row of new R.World({ cats: [cat], room: 4, seed }).room.rows) n += Object.values(row.things).filter((t) => ['catnip', 'box', 'heart'].includes(t.kind)).length; return n; };
  assert.ok(treats('sprinkles') > treats('biscuit'));
  const [w, p] = course('sprinkles');
  w.meow(0);
  w.room.rows[1].cars = [{ x: 4, away: null }];
  const seen = cross(w, ['up']);
  assert.ok(seen.includes('smash') && seen.includes('fish'));
  assert.deepEqual(hurt(seen), []);
  assert.equal(p.hearts, R.HEARTS);
});

test('Disco Dave stops traffic, and dancing on the spot charges him up', () => {
  const [w, p] = course('disco');
  w.meow(0);
  w.room.rows[1].cars = [{ x: 4, away: null }];
  const seen = cross(w, ['up']);
  assert.deepEqual(hurt(seen), []);
  assert.equal(w.room.rows[1].cars[0].x, 4);
  p.meter = 0;
  run(w, 3);
  assert.ok(p.meter > 1);
});

test('every cat has its powers, its story, and something to see and hear when its super goes off', () => {
  const read = (f) => require('node:fs').readFileSync(require('node:path').join(__dirname, '../js', f), 'utf8');
  global.Path2D = class {};
  const Art = new Function(`${read('art.js')}; return Art;`)();
  const { LIST } = new Function('Art', `${read('cats.js')}; return Cats;`)(Art);
  assert.deepEqual(LIST.map((c) => c.id).sort(), Object.keys(CATS).sort());
  for (const cat of LIST) {
    for (const field of ['name', 'line', 'power', 'does', 'quirk']) assert.ok(cat[field], `${cat.id} has no ${field}`);
    assert.ok(cat.says.length > 2, `${cat.id} needs more to say`);
    const name = CATS[cat.id].super;
    for (const file of ['view.js', 'sound.js', 'main.js']) assert.match(read(file), new RegExp(`\\n    ${name}[(:]`), `${file} does nothing for ${name}`);
  }
});

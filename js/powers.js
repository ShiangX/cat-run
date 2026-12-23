/* What makes each cat play differently. Rules only: names and descriptions are in cats.js, what a
 * power looks like is in view.js, and what it sounds like is in sound.js.
 *
 * Every cat has a super, charged by eating `need` fish, and a quirk that is always on.
 */
(function (root) {
  'use strict';

  const CATS = {
    biscuit:     { super: 'blast', need: 6, magnet: 1.5 },    // fish this close jump into his mouth
    mochi:       { super: 'fly', need: 6, hover: 1.2 },       // seconds of hanging in the air over water
    marshmallow: { super: 'giant', need: 6, soft: true },     // the first bonk in every room bounces off
    midnight:    { super: 'poof', need: 4, quick: 0.65 },     // hops take this much of the usual time
    bubbles:     { super: 'wrap', need: 5, swim: true },
    toast:       { super: 'slow', need: 5, flat: true },      // the giant rolling things can't flatten bread
    soggy:       { super: 'plank', need: 8, worth: 2 },       // every fish counts twice
    toots:       { super: 'toot', need: 4, stink: 0.5 },      // traffic near her slows to this
    meatball:    { super: 'feast', need: 6, heals: 5 },       // this many fish heal a heart
    fluffington: { super: 'swipe', need: 6, shove: true },    // furniture doesn't stop him
    sprinkles:   { super: 'gallop', need: 7, lucky: 2 },      // extra treats in every room
    disco:       { super: 'dance', need: 8, groove: 0.6 },    // fish worth of charge per second of standing around
  };

  // Things a cat can be for a while. The rules ask about the traits, never the names.
  //   quick  hop time    smash  sends traffic flying    dry  can't fall in
  //   over   passes above traffic and furniture         shove  knocks furniture away    loot  a fish for every smash
  const EFFECTS = {
    zoom:   { lasts: 5, quick: 0.6, smash: true, dry: true },
    gallop: { lasts: 8, quick: 0.5, smash: true, dry: true, loot: true },
    giant:  { lasts: 6, smash: true, dry: true, shove: true },
    fly:    { lasts: 6, quick: 0.8, dry: true, over: true },
  };

  const REACH = 6;             // rows ahead that the long-range supers cover

  /** Rows in front of a cat, up to the last floor before the basket. */
  function ahead(world, p, reach = REACH) {
    const rows = world.room.rows;
    const out = [];
    for (let r = p.row + 1; r <= Math.min(p.row + reach, rows.length - 2); r++) out.push([rows[r], r]);
    return out;
  }

  const SUPERS = {
    /** A meow so loud it has a shockwave. */
    blast(world, p) { world.waves.push({ x: p.x, row: p.row, r: 0 }); },

    fly(world, p) { p.fx.fly = EFFECTS.fly.lasts; p.ride = null; },
    giant(world, p) { p.fx.giant = EFFECTS.giant.lasts; },
    gallop(world, p) { p.fx.gallop = EFFECTS.gallop.lasts; },

    /** Gone. Then not gone, but further ahead. */
    poof(world, p) {
      p.state = { kind: 'poof', t: 0, dur: 0.5, from: { row: p.row, x: p.x }, to: world.landing(p, 5, true) };
      p.ride = null;
    },

    /** Everyone still playing gets three bubbles to spend on mistakes. */
    wrap(world) { for (const q of world.players) if (q.state.kind !== 'out') q.wrap = 3; },

    slow(world) { world.slow = 7; },

    /** Lay a plank straight ahead. It bridges water, clears furniture, and traffic takes it as a ramp. */
    plank(world, p) {
      const col = Math.max(0, Math.min(8, Math.round(p.x)));
      for (const [row] of ahead(world, p, 8)) {
        const thing = row.things[col];
        if (thing && thing.kind !== 'fish') delete row.things[col];
        row.planks = [...(row.planks || []), col];
        if (row.mats) row.mats.push(col);
      }
    },

    /** Excuse her. */
    toot(world, p) {
      const to = world.landing(p, REACH, true);
      for (let r = p.row; r < to.row; r++) world.room.rows[r].stink = 7;
      p.state = { kind: 'hop', t: 0, dur: 0.9, from: { row: p.row, x: p.x }, to, seat: null, high: 1.5, rocket: true };
      p.ride = null;
      p.next = null;
      p.face = 'up';
    },

    /** Turn the traffic into dinner. */
    feast(world, p) {
      for (const [row, r] of ahead(world, p)) {
        if (row.kind !== 'road') continue;
        for (const car of row.cars) {
          const col = Math.round(car.x);
          if (car.away !== null || col < 0 || col > 8) continue;
          car.away = 0;
          if (!row.things[col]) row.things[col] = { kind: 'fish' };
          world.say('cooked', { x: car.x, row: r });
        }
      }
    },

    /** One big paw, one clean table. */
    swipe(world, p) {
      for (const [row, r] of ahead(world, p)) {
        if (row.roller) row.roller = { kind: 'wait', t: 6 };
        if (row.cars) for (const car of row.cars) if (car.away === null) { car.away = 0; world.say('swept', { x: car.x, row: r }); }
        for (const [c, thing] of Object.entries(row.things)) {
          if (thing.kind !== 'block') continue;
          delete row.things[c];
          world.say('swept', { x: +c, row: r, look: thing.look });
        }
      }
    },

    /** Nobody can drive to this song. */
    dance(world) { world.dance = 7; },
  };

  const api = { CATS, EFFECTS, SUPERS };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Powers = api;
})(typeof window === 'undefined' ? globalThis : window);

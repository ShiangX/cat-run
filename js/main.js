/* Ties it together: keys and fingers in, screens and saving out, and the clock. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const BOX_PRICE = 20;
  const TICK = 1 / 120;

  // ------------------------------------------------------------------ what's remembered between visits

  const KEY = 'cat-run', OLD_KEY = 'flush-hour';      // the game's first name, so nobody loses their cats
  const save = { best: 0, bank: 0, cats: ['biscuit', 'mochi'], picks: ['biscuit', 'mochi'], seats: 1, reached: 1, easy: false, music: true, sfx: true };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY))); } catch { /* first visit, or storage is off */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* play on without it */ } };

  // ------------------------------------------------------------------ where we are

  let world;
  let mode = 'title';            // title, play, paused, over
  let wipe = null;               // { t, then }, the paw print between rooms
  let last = 0, owed = 0;

  let from = 1;                  // the room this run started in

  const screens = ['title', 'over', 'paused', 'rooms', 'closet', 'prize'];
  const show = (...open) => { for (const s of screens) $(s).hidden = !open.includes(s); };

  function fresh() {
    world = new Rules.World({ cats: save.picks.slice(0, save.seats), easy: save.easy, room: from });
    View.enterRoom();
    paintSeats();
    paintSupers();
    paintHud();
  }

  function home() {
    mode = 'title';
    from = 1;
    fresh();
    $('hud').hidden = true;
    show('title');
    paintTitle();
  }

  function start(room = from) {
    if (mode !== 'title' || room !== from) { from = room; fresh(); }
    mode = 'play';
    $('hud').hidden = false;
    show();
    announce();
    document.activeElement?.blur();
  }

  function announce() {
    const { number, theme } = world.room;
    const sign = $('sign');
    sign.querySelector('h2').textContent = Stages.LIST[theme].name;
    sign.querySelector('p').textContent = number === 1 ? 'Get to the basket!' : `Room ${number}`;
    sign.classList.remove('show');
    void sign.offsetWidth;                                  // restart the animation
    sign.classList.add('show');
  }

  function pause() {
    if (mode !== 'play') return;
    mode = 'paused';
    show('paused');
    paintToggles();
  }
  function resume() { mode = 'play'; show(); }

  const ENDINGS = [
    ['Flushed!', 'You had nine lives. You only packed three.'],
    ['Cat overboard!', 'The toilets would like a rematch.'],
    ['Hiss-terical!', 'Please do not lick the bathroom floor.'],
    ['Me-owch!', 'You will land on your feet next time. Probably.'],
    ['Nap time!', 'That was exhausting. Sixteen hour nap?'],
    ['Cat-astrophe!', 'Somebody call a plumber.'],
  ];

  let overAt = 0;                // so a kid still mashing keys sees the score before it restarts
  function finish() {
    mode = 'over';
    const record = world.steps > save.best;
    save.best = Math.max(save.best, world.steps);
    keep();
    const [title, line] = record ? ['New record!', 'The other cats are very impressed.'] : ENDINGS[Math.floor(Math.random() * ENDINGS.length)];
    $('overTitle').textContent = title;
    $('overLine').textContent = line;
    const { bonk, splash, meow, smash } = world.tally;
    const some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    $('overTally').textContent = `${some(bonk, 'bonk', 'bonks')}, ${some(splash, 'bath', 'baths')}, ${some(meow, 'meow', 'meows')}, ${some(smash, 'toilet launched', 'toilets launched')}.`;
    $('overSteps').textContent = world.steps;
    $('overBest').textContent = save.best;
    $('overFish').textContent = save.bank;
    $('overStepsBox').className = record ? 'record' : '';
    $('overBox').textContent = canOpen() ? 'Open a mystery box!' : 'Cat closet';
    setTimeout(() => { if (mode === 'over') { show('over'); overAt = performance.now(); if (record) View.party(); } }, 650);
  }

  // ------------------------------------------------------------------ what's on screen around the game

  function paintSeats() {
    $('seats').innerHTML = world.players.map((p) => `<div class="hearts">${
      world.players.length > 1 ? `<b class="${p.seat ? 'two' : ''}">${p.seat + 1}</b>` : ''
    }${'<img src="art/heart.png" alt="">'.repeat(Rules.HEARTS)}</div>`).join('');
  }

  const touchy = matchMedia('(pointer: coarse)').matches;

  /** A button per cat. With two playing, each sits on its own player's side of the screen. */
  function paintSupers() {
    const pair = world.players.length > 1;
    $('supers').replaceChildren(...world.players.map((p) => {
      const b = document.createElement('button');
      b.className = `super ${pair && p.seat === 0 ? 'on-left' : 'on-right'}`;
      b.style.position = 'absolute';
      b.innerHTML = `<canvas width="200" height="200"></canvas><span class="inked num"></span><i></i>`;
      b.setAttribute('aria-label', `${Cats.byId(p.cat).name}: meow`);
      const c = b.firstChild.getContext('2d');
      Cats.draw(c, p.cat, 100, 232, { parts: 'head', look: 'down', size: 1.62 });
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); Sound.wake(); if (mode === 'play') world.meow(p.seat); });
      return b;
    }));
    shown = '';
  }

  let shown = '';
  function paintHud() {
    const now = `${world.steps}|${save.bank}|${world.players.map((p) => `${p.hearts},${p.meter.toFixed(1)}`)}`;
    if (now === shown) return;
    shown = now;
    $('steps').textContent = world.steps;
    $('fish').textContent = save.bank;
    world.players.forEach((p, i) => {
      [...$('seats').children[i].querySelectorAll('img')].forEach((h, n) => h.classList.toggle('gone', n >= p.hearts));
      const b = $('supers').children[i], { need } = p.perk, ready = p.meter >= need;
      const button = world.players.length === 1 || p.seat === 1 ? 'Space' : 'Enter';
      b.style.setProperty('--full', p.meter / need);
      b.classList.toggle('ready', ready);
      b.children[1].textContent = ready ? `${Cats.byId(p.cat).power}!` : '';
      b.children[2].textContent = ready && !touchy ? button : `${Math.floor(p.meter)} / ${need} fish`;
    });
  }

  function paintTitle() {
    paintToggles();
    $('how').textContent = save.seats === 1
      ? `${touchy ? 'Tap to hop. Swipe to go sideways or back.' : 'Arrow keys to hop. Space to meow.'} Eat fish to charge ${Cats.byId(save.picks[0]).power}!`
      : (touchy ? 'Player 1 taps the left half. Player 2 taps the right half.' : 'Player 1: arrow keys, Enter to meow. Player 2: W A S D, Space to meow.');
  }
  function paintToggles() {
    const press = (id, on) => $(id).setAttribute('aria-pressed', on);
    press('two', save.seats === 2); press('kitten', save.easy);
    press('music', save.music); press('pMusic', save.music);
    press('sfx', save.sfx); press('pSfx', save.sfx);
    Sound.set(save);
  }

  // ------------------------------------------------------------------ picking a room

  function openRooms() {
    show('rooms');
    $('roomList').replaceChildren(...Rules.THEMES.map((theme, i) => {
      const number = i + 1, stage = Stages.LIST[theme], open = number <= save.reached;
      const b = document.createElement('button');
      b.className = `cat ${open ? '' : 'shy'}`;
      b.innerHTML = `<canvas width="330" height="240"></canvas><span class="name">${open ? stage.name : `Room ${number}`}</span>`;
      const c = b.firstChild.getContext('2d');
      c.scale(1.2, 1.2);
      if (open) for (const [kind, y] of [['floor', 0], ['floor', 150], ['road', 80]]) { c.save(); c.translate(-60, y); stage[kind](c, 0); c.restore(); }
      Art.draw(c, stage.car, 132, 172, { sx: 0.86, sy: 0.86 });
      b.onclick = () => {
        Sound.wake();
        if (open) { Sound.play('click'); start(number); } else { Sound.play('bump'); $('roomsLine').textContent = `Nap in the basket in room ${number - 1} to open this one.`; }
      };
      return b;
    }));
  }

  // ------------------------------------------------------------------ the cat closet

  let seat = 0;                  // whose cat is being picked
  const locked = () => Cats.LIST.filter((c) => !save.cats.includes(c.id));
  const canOpen = () => save.bank >= BOX_PRICE && locked().length > 0;

  function openCloset() {
    show('closet');
    if (save.seats === 1) seat = 0;
    paintCloset();
  }

  function paintCloset(say) {
    $('bank').textContent = save.bank;
    $('whose').hidden = save.seats === 1;
    [0, 1].forEach((n) => $(`seat${n}`).setAttribute('aria-pressed', seat === n));
    const mine = Cats.byId(save.picks[seat]);
    $('starName').textContent = mine.name;
    $('starLine').textContent = mine.line;
    $('starPower').textContent = `${mine.power}.`;
    $('starDoes').textContent = `${mine.does} (${Powers.CATS[mine.id].need} fish)`;
    $('starQuirk').textContent = mine.quirk;
    $('cats').replaceChildren(...Cats.LIST.map((cat) => {
      const have = save.cats.includes(cat.id);
      const b = document.createElement('button');
      b.className = `cat ${have ? '' : 'shy'} ${mine.id === cat.id ? 'mine' : ''}`;
      b.innerHTML = `<canvas width="220" height="220"></canvas><span class="name">${have ? cat.name : '???'}</span>${
        save.picks.slice(0, save.seats).map((id, n) => (id === cat.id && save.seats > 1 ? `<span class="on ${n ? 'two' : 'one'}">${n + 1}</span>` : '')).join('')}`;
      const c = b.firstChild.getContext('2d');
      c.scale(1.14, 1.14);
      Cats.draw(c, cat.id, 97, 184, { look: 'down', mood: have ? 'happy' : 'blink', t: 0.1 });
      b.onclick = () => { if (have) choose(cat); else { Sound.play('bump'); paintCloset(`Somebody shy. All we know is they can do something called "${cat.power}".`); } };
      return b;
    }));
    $('tagline').textContent = say || (locked().length ? `${locked().length} more cats are hiding in mystery boxes.` : 'Every single cat is here.');
    const o = $('openBox');
    o.disabled = !canOpen();
    o.style.background = canOpen() ? '' : '#e8dfe9';
    o.textContent = !locked().length ? 'You found every cat!' : canOpen() ? `Open a mystery box: ${BOX_PRICE} fish` : `Mystery box: ${save.bank} of ${BOX_PRICE} fish`;
  }

  function choose(cat) {
    const other = 1 - seat;
    if (save.picks[other] === cat.id) save.picks[other] = save.picks[seat];      // no twins: taking theirs swaps
    save.picks[seat] = cat.id;
    keep();
    star.t = 0;
    Sound.play('meow', { p: { cat: cat.id } });
    paintCloset();
  }

  // The picked cat acts out its super, over and over. `k` runs 0 to 1 through the act.
  const star = { t: 0 };
  const swell = (k) => Math.sin(Math.PI * k);
  const ACTS = {
    blast: (c, k) => { for (let i = 0; i < 3; i++) { const r = ((k * 1.6 + i / 3) % 1) * 130; c.globalAlpha = 1 - r / 130; c.beginPath(); c.arc(0, -70, r, 0, 7); c.lineWidth = 12; c.strokeStyle = i % 2 ? '#fff' : '#ffd43d'; c.stroke(); } c.globalAlpha = 1; return { mood: 'meow' }; },
    fly: (c, k) => ({ y: -34 * swell(k) - Math.sin(k * 40) * 3 * swell(k), mood: 'joy', fast: 3 }),
    giant: (c, k) => ({ size: 1 + 0.42 * Math.min(1, swell(k) * 1.6), mood: 'joy' }),
    poof: (c, k) => { const gone = k > 0.3 && k < 0.62; if (gone) Art.draw(c, 'log', -38, 0); if (Math.abs(k - 0.3) < 0.1 || Math.abs(k - 0.62) < 0.1) for (let i = 0; i < 7; i++) Art.oval(c, (k < 0.45 ? -38 : 38) + Math.cos(i * 0.9) * 34, -56 + Math.sin(i * 0.9) * 42, 24, 24, 'rgba(90,84,120,.7)'); return { x: k < 0.45 ? -38 : 38, hide: gone, mood: 'happy' }; },
    wrap: (c, k) => ({ mood: 'joy', after: () => { c.beginPath(); c.arc(0, -72, 88 * Math.min(1, swell(k) * 2), 0, 7); c.fillStyle = 'rgba(200,240,255,.4)'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(); } }),
    slow: (c, k) => { c.save(); c.translate(0, -84); c.globalAlpha = 0.45 * swell(k); c.lineWidth = 9; c.strokeStyle = '#7a4a1c'; c.beginPath(); c.arc(0, 0, 92, 0, 7); c.moveTo(0, 0); c.lineTo(Math.cos(k * 3) * 60, Math.sin(k * 3) * 60); c.moveTo(0, 0); c.lineTo(24, -34); c.stroke(); c.restore(); return { mood: 'blink', tilt: Math.sin(k * 6) * 0.1 }; },
    plank: (c, k) => { const long = 190 * Math.min(1, k * 3); Art.box(c, -34, 12 - long, 68, long + 20, 0, '#d9a066', 6); return { look: 'up', y: -110 * Math.max(0, k - 0.35) * 1.3, size: 1 - Math.max(0, k - 0.35) * 0.5 }; },
    toot: (c, k) => { for (let i = 0; i < 9; i++) { const a = (k * 2.4 + i / 9) % 1; Art.oval(c, Math.sin(i * 7) * 34 * a, 6 + a * 34, 12 + a * 18, 10 + a * 14, `rgba(150,220,90,${0.8 - a * 0.8})`); } return { y: -46 * swell(k), mood: 'joy', turn: Math.sin(k * 90) * 0.05 }; },
    feast: (c, k) => { for (let i = 0; i < 3; i++) { const a = (k * 1.5 + i / 3) % 1; Art.draw(c, 'fish', (i - 1) * 70 * (1 - a), -150 + a * 84, { sx: 1 - a * 0.6, sy: 1 - a * 0.6, turn: a * 3 }); } return { mood: Math.sin(k * 40) > 0 ? 'joy' : 'happy' }; },
    swipe: (c, k) => ({ x: -42, look: 'right', stride: swell(k), after: () => { const a = Math.max(0, k - 0.35) * 2; Art.draw(c, 'cup', 52 + a * 90, 6 + a * a * 120 - Math.min(a, 0.4) * 60, { turn: a * 5 }); } }),
    gallop: (c, k) => { ['#ff5a6e', '#ff9f3d', '#ffe14d', '#6bdc6f', '#49b6ff', '#b98cf5'].forEach((f, i) => { c.fillStyle = f; c.fillRect(-130, -112 + i * 13, 130, 13); }); return { look: 'right', stride: Math.sin(k * 50), y: -Math.abs(Math.sin(k * 25)) * 14, mood: 'joy' }; },
    dance: (c, k) => { const s = k * 26; ['#ff5a96', '#49e0ff', '#ffe14d'].forEach((f, i) => { c.globalAlpha = 0.4; c.fillStyle = f; c.beginPath(); c.moveTo((i - 1) * 70, -190); const at = Math.sin(s / 3 + i * 2) * 60; c.lineTo(at - 34, 20); c.lineTo(at + 34, 20); c.fill(); c.globalAlpha = 1; }); return { look: ['left', 'down', 'right', 'down'][Math.floor(s / Math.PI) % 4], y: -Math.abs(Math.sin(s)) * 14, turn: Math.sin(s) * 0.15, stride: Math.sin(s), mood: 'joy' }; },
  };
  function drawStar(dt) {
    star.t += dt;
    const cat = Cats.byId(save.picks[seat]), k = (star.t % 3.4) / 2.4;
    const c = $('starCat').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = cat.scarf[2]; c.fillRect(0, 0, 420, 420);
    c.globalAlpha = 0.35; c.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) c.fillRect(((i * 90 + star.t * 26) % 540) - 90, 0, 44, 420);
    c.globalAlpha = 1;
    c.translate(210, 356); c.scale(1.72, 1.72);
    Art.oval(c, 0, 4, 48, 11, 'rgba(43,18,40,.16)');
    const { x = 0, y = 0, hide, after, fast = 1, ...pose } = k < 1 ? ACTS[Powers.CATS[cat.id].super](c, k) : { mood: 'happy' };
    if (!hide) Cats.draw(c, cat.id, x, y, { look: 'down', t: star.t * fast, ...pose });
    if (after) after();
  }

  let opening = null;            // { cat, t, burst }
  function openBox() {
    if (!canOpen()) return;
    const shy = locked();
    const cat = shy[Math.floor(Math.random() * shy.length)];
    save.bank -= BOX_PRICE;
    save.cats.push(cat.id);
    save.picks[seat] = cat.id;
    keep();
    opening = { cat, t: 0, burst: false, knocks: 0 };
    $('prizeName').textContent = 'What is in there?';
    $('prizeLine').textContent = 'It is purring.';
    $('prizePower').textContent = '';
    $('prizeOk').hidden = true;
    show('prize');
  }

  function drawPrize(dt) {
    const o = opening;
    o.t += dt;
    const c = $('prize').querySelector('canvas').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 600, 600);
    c.translate(300, 300);
    if (o.t < 1.9) {
      const knock = Math.floor(o.t / 0.42);
      if (knock > o.knocks) { o.knocks = knock; Sound.play('shake'); }
      const heat = o.t / 1.9;
      c.scale(3.6, 3.6);
      Art.draw(c, 'crate', 0, 48 - Math.abs(Math.sin(o.t * 7.5)) * 16 * heat, { turn: Math.sin(o.t * 34) * 0.16 * heat, sx: 1 + Math.sin(o.t * 15) * 0.08 * heat });
      return;
    }
    if (!o.burst) {
      o.burst = true;
      Sound.play('prize');
      $('prizeName').textContent = o.cat.name;
      $('prizeLine').textContent = o.cat.line;
      $('prizePower').textContent = `${o.cat.power}: ${o.cat.does}`;
      $('prizeOk').hidden = false;
    }
    const t = o.t - 1.9, pop = Math.min(1, t * 4);
    c.save();
    c.rotate(t * 0.4);
    for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-44, -330 * pop); c.lineTo(44, -330 * pop); c.fillStyle = i % 2 ? '#ffe98a' : '#fff1b8'; c.fill(); }
    c.restore();
    c.scale(3, 3);
    Cats.draw(c, o.cat.id, 0, 78 - Math.abs(Math.sin(t * 5)) * 12, { look: 'down', mood: Math.sin(t * 2.5) > 0 ? 'joy' : 'happy', sx: pop, sy: pop, tilt: Math.sin(t * 5) * 0.08, t });
  }

  // ------------------------------------------------------------------ keys and fingers

  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const LETTERS = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };

  addEventListener('keydown', (e) => {
    Sound.wake();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (mode === 'play') {
      const pair = world.players.length > 1;
      const dir = ARROWS[e.code] || LETTERS[e.code];
      if (dir) world.hop(pair && LETTERS[e.code] ? 1 : 0, dir);
      else if (e.code === 'Space' || e.code === 'Enter') { if (!e.repeat) world.meow(pair && e.code === 'Space' ? 1 : 0); }
      else if (e.code === 'Escape' || e.code === 'KeyP') pause();
      else return;
      e.preventDefault();
      return;
    }
    if (e.repeat || !['Space', 'Enter', 'Escape', 'ArrowUp'].includes(e.code)) return;
    if (document.activeElement?.tagName === 'BUTTON' && e.code !== 'Escape' && e.code !== 'ArrowUp') return;   // the button handles it
    const go = {
      title: start, paused: resume, over: () => { if (!$('over').hidden && performance.now() - overAt > 900) (e.code === 'Escape' ? home : start)(); },
    };
    if (!$('closet').hidden || !$('rooms').hidden) { if (e.code === 'Escape') home(); } else if ($('prize').hidden) go[mode]();
    e.preventDefault();
  });

  const fingers = new Map();
  const canvas = $('game');
  canvas.addEventListener('pointerdown', (e) => {
    Sound.wake();
    if (mode === 'title') return start();
    if (mode !== 'play') return;
    const who = world.players.length > 1 && e.clientX > innerWidth / 2 ? 1 : 0;
    fingers.set(e.pointerId, { who, x: e.clientX, y: e.clientY, swiped: false });
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f || mode !== 'play') return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < (f.swiped ? 52 : 26)) return;      // keep dragging to keep hopping
    world.hop(f.who, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    Object.assign(f, { x: e.clientX, y: e.clientY, swiped: true });
  });
  const lift = (e) => {
    Sound.wake();                 // Safari only counts lifting a finger as permission to make noise
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (f && !f.swiped && e.type === 'pointerup' && mode === 'play') world.hop(f.who, 'up');
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  for (const type of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(type, (e) => e.preventDefault());

  const click = (id, fn) => { $(id).onclick = () => { Sound.wake(); Sound.play('click'); fn(); }; };
  const flip = (id, key, then = () => {}) => click(id, () => { save[key] = !save[key]; keep(); paintToggles(); then(); });
  click('play', start);
  click('again', start);
  click('overHome', home);
  click('overBox', () => { home(); openCloset(); });
  click('resume', resume);
  click('quit', home);
  click('pause', pause);
  click('roomsBtn', openRooms);
  click('roomsDone', home);
  click('closetBtn', openCloset);
  click('closetDone', home);
  click('openBox', openBox);
  click('prizeOk', () => { opening = null; openCloset(); });
  click('seat0', () => { seat = 0; paintCloset(); });
  click('seat1', () => { seat = 1; paintCloset(); });
  click('two', () => { save.seats = 3 - save.seats; keep(); home(); });
  flip('kitten', 'easy', home);
  flip('music', 'music'); flip('pMusic', 'music');
  flip('sfx', 'sfx'); flip('pSfx', 'sfx');
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ------------------------------------------------------------------ the clock

  let hold = 0;                  // the world waits while a super's banner goes by

  function hear(e) {
    if (e.type === 'fish') { save.bank += e.worth; keep(); }
    if (e.type === 'super') hold = View.BANNER;
    if (e.type === 'over') finish();
    View.on(e, world);
    if (mode !== 'title') Sound.play(e.type, e, Stages.of(world));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (hold > 0) hold -= dt;
    else if (mode !== 'paused') {
      owed += dt;
      while (owed >= TICK) { world.step(TICK); owed -= TICK; }
      world.drain().forEach(hear);
    }
    if (mode === 'play') {
      if (world.phase.kind === 'clear' && world.phase.t > 3 && !wipe) wipe = { t: 0, turned: false };
      paintHud();
    }
    if (wipe) {
      wipe.t += dt;
      View.setIris(Math.min(1, Math.abs(wipe.t / 0.45 - 1)));
      if (wipe.t >= 0.45 && !wipe.turned) {
        wipe.turned = true;
        if (world.phase.kind === 'clear') {
          world.nextRoom();
          save.reached = Math.max(save.reached, world.room.number);
          keep();
          View.enterRoom();
          announce();
        }
      }
      if (wipe.t >= 0.9) { wipe = null; View.setIris(1); }
    }
    View.render(world, mode === 'paused' ? 0 : dt, { title: mode === 'title' });
    if (opening) drawPrize(dt);
    if (!$('closet').hidden) drawStar(dt);
    Sound.band(Stages.of(world).music, mode === 'paused' ? 0.7 : world.slow > 0 ? 0.55 : world.dance > 0 ? 1.12 : world.players.some((p) => p.fx.zoom || p.fx.gallop) ? 1.5 : 1, world.dance > 0);
  }

  // The C and the T wear ears and the N has a tail. Each is part of its letter, so they wiggle together.
  const ear = (side) => `<svg class="ear ${side}" viewBox="0 0 100 92"><path d="M10,92 C2,50 10,14 28,8 C52,16 82,50 96,92Z" fill="#fff" stroke="${Art.INK}" stroke-width="22" stroke-linejoin="round" paint-order="stroke"/><path d="M27,84 C22,58 26,38 34,31 C48,40 64,60 72,84Z" fill="#ff9aa4"/></svg>`;
  const tail = `<svg class="tail" viewBox="0 0 150 150"><g fill="none" stroke-linecap="round"><path d="M10,120 C70,142 118,104 108,58 C104,38 112,24 128,22" stroke="${Art.INK}" stroke-width="54"/><path d="M10,120 C70,142 118,104 108,58 C104,38 112,24 128,22" stroke="#ffd43d" stroke-width="28"/><path d="M109,46 C110,32 116,24 128,22" stroke="#fff" stroke-width="28"/></g></svg>`;
  const letter = (l, i, extra = '') => `<span class="${i < 3 ? 'top-word' : 'low-word'}" style="--i:${i}">${l}${extra}</span>`;
  document.querySelector('.logo').innerHTML = `${letter('C', 0, ear('left'))}${letter('A', 1)}${letter('T', 2, ear('right'))}<br>${
    letter('R', 3)}${letter('U', 4)}${letter('N', 5, tail)}<em>Dodge the toilets. Find the basket. Take a nap.</em>`;

  Promise.all([Art.load(), document.fonts.load('40px "Titan One"')]).then(() => {
    View.init(canvas);
    home();
    window.CatRun = { get world() { return world; }, save };     // for poking at from the console
    requestAnimationFrame(frame);
  });
})();

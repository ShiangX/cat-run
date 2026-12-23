/* Everything with an outline: the sprites cut from the picture, and the ones drawn in code to
 * match them. Units are hundredths of a tile, with each sprite standing on 0,0.
 */
const Art = (() => {
  'use strict';

  const INK = '#2b1228';

  // ------------------------------------------------------------------ pens

  function pen(c, fill, width = 6) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (width) { c.strokeStyle = INK; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
  }
  function path(c, d, fill, width) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (width) { c.strokeStyle = INK; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
  }
  function line(c, d, colour, width) {
    c.strokeStyle = colour; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.stroke(new Path2D(d));
  }
  function oval(c, x, y, rx, ry, fill, width, turn = 0) {
    c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); pen(c, fill, width || 0);
  }
  function box(c, x, y, w, h, r, fill, width) {
    c.beginPath(); c.roundRect(x, y, w, h, r); pen(c, fill, width || 0);
  }
  function starPath(c, x, y, r, inner = 0.5, turn = -Math.PI / 2, points = 5) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = turn + (i * Math.PI) / points;
      const d = i % 2 ? r * inner : r;
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
  }
  function wheel(c, x, y, r = 15) {
    oval(c, x, y, r, r, '#f0343c', 7);
    oval(c, x, y, r * 0.42, r * 0.42, '#d9d3dc', 4);
  }

  // ------------------------------------------------------------------ sprites from the picture

  // w is the drawn width in units. ax and ay say which point of the picture stands on 0,0.
  const PICTURES = {
    toilet: { w: 176, ax: 0.53, ay: 0.97 },
    duck: { w: 112, ax: 0.5, ay: 0.95 },
    fish: { w: 58, ax: 0.5, ay: 0.5 },
    heart: { w: 50, ax: 0.5, ay: 0.5 },
    mat: { w: 158, ax: 0.5, ay: 0.5 },
    basket: { w: 250, ax: 0.5, ay: 0.94 },
    soap: { w: 62, ax: 0.5, ay: 0.96 },
    cup: { w: 70, ax: 0.5, ay: 0.96 },
    plant: { w: 118, ax: 0.42, ay: 0.95 },
    towels: { w: 96, ax: 0.5, ay: 0.96 },
    rail: { w: 210, ax: 0.5, ay: 0.5 },
  };
  const pictures = {};

  function fetchPicture(key, src) {
    return new Promise((done, fail) => {
      const im = new Image();
      im.onload = () => { pictures[key] = im; done(); };
      im.onerror = () => fail(new Error(`could not load ${src}`));
      im.src = src;
    });
  }
  const DRIVERS = ['lime', 'cyan', 'gold', 'blue', 'orange', 'violet', 'red'].map((colour) => `driver-${colour}`);
  const load = () => Promise.all([...Object.keys(PICTURES), ...DRIVERS].map((n) => fetchPicture(n, `art/${n}.png`)));

  // ------------------------------------------------------------------ sprites drawn in code

  const driver = (c, colour, y) => {
    const im = pictures[`driver-${colour}`];
    c.drawImage(im, -58, y - 101, 116, 101);
  };

  // name: [left, top, right, bottom, draw]
  const DRAWN = {
    // ---- things cats drive when there's no toilet handy
    pot: [-100, -176, 100, 18, (c) => {
      box(c, -92, -66, 30, 24, 10, '#2f6fc4', 7);
      box(c, 62, -66, 30, 24, 10, '#2f6fc4', 7);
      oval(c, 0, -76, 68, 14, '#24427a', 7);
      driver(c, 'lime', -68);
      path(c, 'M-68,-76 C-60,-60 60,-60 68,-76 L64,-34 C60,-12 40,-6 0,-6 C-40,-6 -60,-12 -64,-34Z', '#4c9bf5', 7);
      path(c, 'M-54,-56 C-54,-36 -50,-24 -38,-18 C-46,-30 -46,-44 -44,-54Z', '#a9d3ff');
      starPath(c, 34, -36, 13, 0.4, -Math.PI / 2, 4); pen(c, '#ffe14d', 0);
      wheel(c, -36, -4); wheel(c, 36, -4);
    }],
    vacuum: [-104, -146, 104, 18, (c) => {
      wheel(c, -48, -6, 11); wheel(c, 48, -6, 11);
      path(c, 'M-94,-36 L-94,-24 C-94,4 94,4 94,-24 L94,-36Z', '#59607d', 7);
      path(c, 'M20,-4 C64,-6 92,-14 93,-26 L93,-34 C80,-20 50,-14 20,-14Z', '#ff6f91');
      oval(c, 0, -38, 94, 26, '#e9ecf8', 7);
      oval(c, 0, -38, 70, 17, '#c9cfe6');
      oval(c, 74, -34, 7, 4, '#4dff9d', 3);
      driver(c, 'cyan', -30);
      line(c, 'M-34,-31 C-20,-26 20,-26 34,-31', INK, 6);
    }],
    bin: [-90, -192, 90, 18, (c) => {
      oval(c, 0, -88, 60, 13, '#2d5a45', 7);
      driver(c, 'gold', -80);
      path(c, 'M-62,-90 C-50,-74 50,-74 62,-90 L52,-12 C40,-3 -40,-3 -52,-12Z', '#5cc48a', 7);
      line(c, 'M-26,-68 L-22,-16 M0,-66 L0,-14 M26,-68 L22,-16', '#3b9a68', 6);
      path(c, 'M20,-84 C34,-90 50,-84 48,-70 C46,-56 54,-50 60,-46 C48,-40 38,-48 36,-60 C32,-48 24,-42 14,-44 C24,-54 18,-70 20,-84Z', '#ffe14d', 5);
      wheel(c, -34, -4); wheel(c, 34, -4);
    }],

    flamingo: [-108, -190, 136, 18, (c) => {
      wheel(c, -44, -4, 13); wheel(c, 44, -4, 13);
      path(c, 'M-76,-56 C-106,-70 -108,-94 -98,-106 C-86,-96 -66,-86 -54,-66Z', '#ff9cc2', 7);
      oval(c, 0, -48, 86, 28, '#ff9cc2', 7);
      oval(c, 0, -54, 54, 13, '#b83c74', 6);
      driver(c, 'blue', -46);
      path(c, 'M-86,-50 C-88,-4 88,-4 86,-50 C70,-34 40,-28 0,-28 C-40,-28 -70,-34 -86,-50Z', '#ff7fb0', 7);
      line(c, 'M-66,-28 C-40,-16 0,-14 26,-15', '#ffc4da', 7);
      const neck = 'M78,-42 C116,-56 112,-92 96,-108 C82,-122 88,-150 106,-150';
      line(c, neck, INK, 32); line(c, neck, '#ff8fb8', 18);
      path(c, 'M118,-160 C136,-154 134,-132 124,-122 C122,-134 114,-138 104,-140Z', '#fff', 6);
      path(c, 'M130,-146 C134,-136 130,-126 124,-122 C123,-130 121,-134 117,-137Z', INK);
      oval(c, 104, -152, 19, 17, '#ff8fb8', 7); oval(c, 107, -155, 3.6, 4.6, INK);
    }],
    sleigh: [-108, -204, 116, 14, (c) => {
      line(c, 'M-84,-2 L72,-2 C104,-2 110,-32 88,-38', INK, 17); line(c, 'M-84,-2 L72,-2 C104,-2 110,-32 88,-38', '#ffd43d', 6);
      line(c, 'M-44,-10 v-16 M36,-10 v-16', INK, 13);
      oval(c, 0, -80, 64, 12, '#7a1526', 7);
      driver(c, 'orange', -72);
      c.save(); c.translate(1, 9);
      path(c, 'M-20,-164 C-14,-196 22,-206 44,-190 C52,-184 54,-176 50,-170 C40,-176 32,-174 30,-158Z', '#e8354a', 6);
      line(c, 'M-22,-160 L32,-154', INK, 19); line(c, 'M-22,-160 L32,-154', '#fff', 9); oval(c, 51, -168, 9, 9, '#fff', 5);
      c.restore();
      path(c, 'M-90,-112 C-74,-104 -70,-84 -60,-78 C-40,-66 40,-66 62,-80 C70,-98 90,-98 94,-84 C96,-52 72,-20 40,-20 L-50,-20 C-80,-20 -90,-76 -90,-112Z', '#e8354a', 7);
      line(c, 'M-68,-46 C-36,-32 32,-32 72,-50', '#ffd43d', 7);
      starPath(c, 4, -52, 10, 0.45); pen(c, '#ffd43d', 0);
    }],
    pumpkin: [-92, -214, 92, 18, (c) => {
      driver(c, 'violet', -78);
      path(c, 'M-30,-164 C-6,-154 26,-150 46,-156 C34,-162 28,-166 26,-172 C24,-190 28,-202 40,-208 C16,-208 -4,-192 -8,-172 C-14,-170 -22,-168 -30,-164Z', '#6a4bb8', 6);
      line(c, 'M-7,-172 C4,-166 16,-165 26,-169', '#ffb62e', 7);
      oval(c, -40, -46, 40, 42, '#f57c14', 7); oval(c, 40, -46, 40, 42, '#f57c14', 7);
      oval(c, 0, -44, 46, 46, '#ff9d33', 7);
      line(c, 'M-24,-78 C-34,-60 -34,-32 -24,-14 M24,-78 C34,-60 34,-32 24,-14', '#e8790f', 5);
      path(c, 'M-30,-52 L-16,-70 L-4,-52Z M30,-52 L16,-70 L4,-52Z', '#ffe96b', 5);
      path(c, 'M-34,-38 L-20,-32 L-12,-40 L0,-32 L12,-40 L20,-32 L34,-38 C28,-14 -28,-14 -34,-38Z', '#ffe96b', 5);
      wheel(c, -38, -4); wheel(c, 38, -4);
    }],
    ufo: [-108, -182, 108, 26, (c) => {
      path(c, 'M-44,-20 L-64,20 L64,20 L44,-20Z', 'rgba(150,255,200,.5)');
      driver(c, 'red', -46);
      path(c, 'M-74,-44 C-88,-188 88,-188 74,-44Z', 'rgba(190,235,255,.3)', 7);
      line(c, 'M-56,-92 C-54,-124 -40,-142 -22,-148', '#fff', 8);
      path(c, 'M-98,-36 C-98,-56 -76,-54 -66,-54 C-40,-40 40,-40 66,-54 C76,-54 98,-56 98,-36 C98,-4 -98,-4 -98,-36Z', '#8f7bf0', 7);
      line(c, 'M-78,-42 C-50,-30 50,-30 78,-42', '#c6baff', 6);
      ['#ff5a8a', '#ffe14d', '#6bdc6f', '#ffe14d', '#ff5a8a'].forEach((f, i) => oval(c, (i - 2) * 33, -23 + Math.abs(i - 2) * -2.6, 8, 7, f, 4));
    }],

    // ---- giant things that roll through on the warning lanes (centred on 0,0)
    'roll-bathroom': [-108, -108, 108, 108, (c) => {
      oval(c, 0, 0, 98, 98, '#fffdf8', 8);
      line(c, 'M0,-74 A74,74 0 1 1 -64,-37 M0,-56 A56,56 0 1 0 48,-28', '#ddd3e4', 5);
      oval(c, 0, 0, 36, 36, '#c99a68', 7);
      oval(c, 0, 0, 24, 24, '#6d4630', 5);
      path(c, 'M70,-68 C84,-54 92,-38 96,-18 L78,-14 C76,-30 68,-46 58,-56Z', '#efe8f5');
    }],
    'roll-kitchen': [-108, -108, 108, 108, (c) => {
      oval(c, 0, 0, 98, 98, '#e8ae66', 8);
      path(c, 'M0,-84 C24,-92 40,-72 58,-62 C84,-50 78,-24 84,0 C90,26 68,36 60,56 C48,82 22,74 0,82 C-24,90 -38,68 -58,60 C-84,48 -76,22 -84,0 C-90,-26 -66,-36 -60,-56 C-48,-82 -22,-74 0,-84Z', '#ff8fc0', 5);
      oval(c, 0, 0, 28, 28, '#c4823c', 7);
      const dots = [[-50, -28, '#fff'], [-20, -60, '#ffe14d'], [30, -56, '#6fd6ff'], [58, -16, '#fff'], [50, 30, '#ffe14d'], [12, 58, '#fff'], [-32, 50, '#6fd6ff'], [-60, 14, '#ffe14d'], [-36, -44, '#6fd6ff'], [34, 48, '#ff5a8a'], [48, -38, '#ff5a8a'], [-46, 32, '#fff']];
      dots.forEach(([x, y, f], i) => { c.save(); c.translate(x, y); c.rotate(i * 1.3); box(c, -9, -3.5, 18, 7, 3.5, f); c.restore(); });
    }],
    'roll-livingroom': [-108, -108, 108, 108, (c) => {
      oval(c, 0, 0, 98, 98, '#a77bf3', 8);
      c.save(); c.beginPath(); c.arc(0, 0, 94, 0, 7); c.clip();
      for (let i = -4; i < 5; i++) line(c, `M${-110},${i * 24 - 20} Q0,${i * 24 + 40} 110,${i * 24 - 30}`, '#7e4fd6', 6);
      for (let i = -1; i < 4; i++) line(c, `M${i * 26 - 30},-110 Q${i * 26 + 50},0 ${i * 26 - 20},110`, '#d0b4ff', 7);
      c.restore();
      oval(c, 0, 0, 98, 98, null, 8);
    }],
    'roll-garden': [-108, -108, 108, 108, (c) => {
      oval(c, 0, 0, 98, 98, '#57bd5a', 8);
      c.save(); c.beginPath(); c.arc(0, 0, 94, 0, 7); c.clip();
      for (const x of [-78, -40, 0, 40, 78]) line(c, `M${x},-104 q-14,17 0,34 q14,17 0,34 q-14,17 0,34 q14,17 0,34 q-14,17 0,34 q14,17 0,34`, '#2c8840', 15);
      c.restore();
      line(c, 'M-62,-54 C-50,-68 -34,-76 -20,-79', '#b6eeb0', 9);
      oval(c, 0, 0, 98, 98, null, 8);
    }],
    'roll-snow': [-126, -116, 126, 108, (c) => {
      line(c, 'M88,-34 L118,-62 M106,-50 L122,-44', '#7a4a2a', 9);
      oval(c, 0, 0, 98, 98, '#fff', 8);
      path(c, 'M-86,30 C-50,84 50,84 86,30 C70,94 -70,94 -86,30Z', '#d8eaf9');
      oval(c, -30, -26, 11, 13, INK); oval(c, 34, -26, 11, 13, INK); oval(c, -34, -31, 4, 4, '#fff'); oval(c, 30, -31, 4, 4, '#fff');
      path(c, 'M-4,-8 L62,10 L-2,16Z', '#ff9330', 6);
      [[-40, 28], [-22, 42], [2, 48], [26, 43], [44, 32]].forEach(([x, y]) => oval(c, x, y, 6, 6, INK));
    }],
    'roll-haunted': [-108, -108, 108, 108, (c) => {
      oval(c, 0, 0, 98, 98, '#fffaf4', 8);
      line(c, 'M-90,-20 q20,-4 30,8 M-84,34 q16,-10 26,-2 M-40,86 q0,-20 12,-28 M36,86 q-4,-16 -16,-22 M88,24 q-18,-6 -26,4 M80,-44 q-16,2 -20,14 M-30,-90 q6,16 0,28 M30,-90 q-10,12 -4,26', '#ff7a7a', 5);
      oval(c, 0, 0, 48, 48, '#5fd06a', 7);
      oval(c, 0, 0, 25, 25, INK); oval(c, -13, -15, 11, 11, '#fff'); oval(c, 14, 15, 5, 5, '#fff');
    }],
    'roll-space': [-108, -108, 108, 108, (c) => {
      oval(c, 0, 0, 98, 98, '#ffdc5e', 8);
      [[-44, -40, 22], [36, -52, 15], [54, 14, 24], [-18, 22, 17], [-60, 28, 12], [10, 66, 18], [2, -20, 9], [-36, 66, 9]].forEach(([x, y, r]) => { oval(c, x, y, r, r, '#e9a92c', 5); oval(c, x + 2, y + 3, r * 0.7, r * 0.66, '#f6c445'); });
    }],
    'roll-beach': [-108, -108, 108, 108, (c) => {
      const colours = ['#ff5a6e', '#fff7ec', '#ffc83d', '#fff7ec', '#49b6ff', '#fff7ec'];
      colours.forEach((f, i) => {
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 98, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3); c.closePath(); pen(c, f, 5);
      });
      oval(c, 0, 0, 98, 98, null, 8);
      oval(c, 0, 0, 17, 17, '#fff7ec', 6);
    }],

    // ---- things to ride on
    cookie: [-60, -48, 60, 30, (c) => {
      path(c, 'M-54,-16 L-54,-4 C-50,28 50,28 54,-4 L54,-16Z', '#b9773b', 6);
      oval(c, 0, -16, 54, 26, '#e5aa61', 6);
      [[-28, -20, 9], [2, -28, 7], [26, -18, 9], [-8, -8, 8], [16, -4, 6], [-38, -8, 5]].forEach(([x, y, r]) => oval(c, x, y, r, r * 0.62, '#5d3320'));
    }],
    cushion: [-62, -56, 62, 26, (c) => {
      path(c, 'M-52,-34 C-30,-42 30,-42 52,-34 C60,-20 58,2 52,14 C30,22 -30,22 -52,14 C-58,2 -60,-20 -52,-34Z', '#58b7ff', 6);
      path(c, 'M-46,-28 C-26,-35 26,-35 46,-28 C40,-8 -40,-8 -46,-28Z', '#93d3ff');
      line(c, 'M-20,-12 L20,-12', '#2f8de0', 5);
      oval(c, 0, -12, 7, 5, '#ffe14d', 4);
      [[-54, -34], [54, -34], [-54, 14], [54, 14]].forEach(([x, y]) => oval(c, x, y, 7, 7, '#ffe14d', 4));
    }],
    lily: [-62, -44, 62, 28, (c) => {
      path(c, 'M6,-8 L50,-26 C66,-8 50,20 0,20 C-60,20 -68,-34 -10,-34 C10,-35 28,-34 38,-30Z', '#4fbf5b', 6);
      line(c, 'M0,-8 L-42,-20 M0,-6 L-46,2 M0,-5 L-20,13 M2,-5 L22,13 M4,-6 L44,-2', '#3a9d4c', 4);
    }],

    turtle: [-60, -50, 78, 34, (c) => {
      oval(c, 30, 10, 20, 9, '#7fe0a0', 5, 0.5); oval(c, -32, 10, 18, 8, '#7fe0a0', 5, -0.5);
      oval(c, 56, -14, 17, 15, '#7fe0a0', 6); oval(c, 60, -18, 3, 4, INK); line(c, 'M58,-7 q5,3 9,-2', INK, 3.5);
      path(c, 'M-48,-2 C-50,-48 46,-48 46,-2 C40,16 -42,16 -48,-2Z', '#3fa56f', 6);
      path(c, 'M-14,-26 L10,-26 L20,-10 L8,4 L-12,4 L-22,-10Z', '#83dba0', 5);
      line(c, 'M-22,-10 L-44,-10 M20,-10 L42,-10 M-14,-26 L-20,-34 M10,-26 L16,-34', '#2b7d52', 4);
    }],
    floe: [-62, -48, 62, 32, (c) => {
      path(c, 'M-54,-18 L-34,-34 L16,-38 L50,-22 L54,0 L30,18 L-24,20 L-54,4Z', '#8fcdf2', 6);
      path(c, 'M-54,-18 L-34,-34 L16,-38 L50,-22 L28,-4 L-22,-2Z', '#f6fcff', 5);
      line(c, 'M-24,-22 L-2,-26 M8,-14 L22,-18', '#c4e4f8', 5);
    }],
    ghost: [-62, -62, 62, 34, (c) => {
      path(c, 'M-52,10 C-62,-32 -38,-54 0,-54 C38,-54 62,-32 52,10 C44,24 34,8 24,16 C14,26 8,10 0,16 C-10,26 -16,10 -26,16 C-36,24 -44,18 -52,10Z', '#fbf7ff', 6);
      path(c, 'M34,-36 C48,-22 48,-2 44,8 C38,8 34,6 30,8 C38,-8 40,-22 34,-36Z', '#d9cdf3');
      oval(c, -14, -12, 6, 8, INK); oval(c, 12, -12, 6, 8, INK); oval(c, -1, 1, 5, 6, '#8a2140', 3);
      oval(c, -28, -2, 7, 4, '#ffb3c6'); oval(c, 26, -2, 7, 4, '#ffb3c6');
    }],
    rock: [-62, -48, 62, 34, (c) => {
      path(c, 'M-52,-12 C-50,-34 -26,-40 -2,-38 C28,-42 54,-28 54,-8 C56,10 36,20 18,20 C-4,26 -52,20 -52,-12Z', '#b7a9ea', 6);
      path(c, 'M-46,2 C-30,18 24,18 50,2 C46,16 28,18 18,18 C-4,24 -38,18 -46,2Z', '#8f7fcb');
      [[-22, -20, 12, 6], [16, -26, 9, 4.5], [28, -8, 13, 6.5], [-6, -4, 8, 4]].forEach(([x, y, a, b]) => oval(c, x, y, a, b, '#9384d2', 4));
    }],

    // ---- furniture that gets in the way
    toaster: [-56, -112, 56, 8, (c) => {
      path(c, 'M-26,-66 L-26,-96 C-34,-106 -2,-108 -6,-96 L-6,-66Z M8,-66 L8,-100 C0,-110 32,-112 28,-100 L28,-66Z', '#eab368', 6);
      box(c, -48, -72, 96, 68, 20, '#ff7f8f', 7);
      box(c, -38, -62, 34, 14, 7, '#ffc0c8');
      box(c, -30, -76, 62, 9, 4, '#7c2a45');
      line(c, 'M-14,-30 q14,14 28,0', INK, 5); oval(c, -20, -40, 5, 6, INK); oval(c, 20, -40, 5, 6, INK);
      oval(c, -30, -30, 6, 4, '#ffb4c0'); oval(c, 30, -30, 6, 4, '#ffb4c0');
    }],
    milk: [-40, -132, 40, 8, (c) => {
      path(c, 'M-32,-84 L-18,-112 L18,-112 L32,-84Z', '#d9ecff', 7);
      box(c, -20, -126, 40, 15, 4, '#fff', 6);
      box(c, -32, -84, 64, 82, 5, '#fff', 7);
      path(c, 'M-29,-40 C-16,-52 -6,-30 8,-40 C16,-46 24,-42 29,-38 L29,-6 L-29,-6Z', '#69b7ff');
      oval(c, -11, -60, 4, 5, INK); oval(c, 11, -60, 4, 5, INK); line(c, 'M-6,-51 q6,6 12,0', INK, 4);
    }],
    tuna: [-52, -78, 52, 8, (c) => {
      path(c, 'M-44,-56 L-44,-14 C-40,6 40,6 44,-14 L44,-56Z', '#ff9a3d', 7);
      path(c, 'M-41,-42 L-41,-24 C-30,-10 30,-10 41,-24 L41,-42 C30,-28 -30,-28 -41,-42Z', '#fff3dc');
      path(c, 'M-18,-24 q14,-12 26,0 l10,-8 l0,16 l-10,-8 q-12,12 -26,0Z', '#3e8fe0');
      oval(c, 0, -56, 44, 15, '#dfe4ee', 7); oval(c, 0, -57, 30, 8, '#b9c1d3');
      oval(c, 8, -60, 12, 5, null, 4);
    }],
    books: [-56, -98, 56, 8, (c) => {
      box(c, -48, -28, 96, 26, 5, '#ff6b7d', 7); box(c, 30, -24, 14, 18, 2, '#fff3dc');
      box(c, -40, -54, 86, 26, 5, '#4db6ff', 7); box(c, -36, -50, 12, 18, 2, '#fff3dc');
      box(c, -46, -80, 82, 26, 5, '#ffc83d', 7); box(c, 18, -76, 14, 18, 2, '#fff3dc');
      line(c, 'M-28,-15 L14,-15 M-14,-41 L30,-41 M-30,-67 L4,-67', 'rgba(43,18,40,.35)', 4);
    }],
    lamp: [-52, -148, 52, 8, (c) => {
      box(c, -6, -74, 12, 62, 4, '#c98f4c', 6);
      path(c, 'M-30,-4 C-30,-20 30,-20 30,-4Z', '#e0aa62', 7);
      path(c, 'M-26,-134 L26,-134 L44,-72 C20,-62 -20,-62 -44,-72Z', '#ffd95c', 7);
      path(c, 'M-20,-126 L-6,-126 L-14,-74 L-32,-78Z', '#fff1b5');
    }],
    cactus: [-50, -128, 50, 8, (c) => {
      path(c, 'M-40,-86 C-40,-98 -24,-98 -24,-86 L-24,-72 L-14,-70 L-14,-54 L-28,-56 C-38,-58 -40,-64 -40,-72Z', '#59c46d', 6);
      path(c, 'M40,-98 C40,-110 24,-110 24,-98 L24,-84 L14,-80 L14,-64 L28,-68 C38,-70 40,-76 40,-84Z', '#59c46d', 6);
      path(c, 'M-18,-36 L-18,-100 C-18,-124 18,-124 18,-100 L18,-36Z', '#6dd67f', 7);
      line(c, 'M-6,-104 L-6,-48 M7,-104 L7,-48', '#3fa655', 4);
      path(c, 'M0,-122 l6,-8 l3,9 l10,1 l-7,7 l3,9 l-11,-3 l-9,5 l0,-10 l-8,-6 l10,-3Z', '#ff8fc0', 4);
      path(c, 'M-34,-42 L34,-42 L26,-3 L-26,-3Z', '#ff9a5c', 7);
      box(c, -38, -46, 76, 14, 5, '#ffb27d', 6);
    }],
    bush: [-62, -100, 62, 8, (c) => {
      path(c, 'M-48,-4 C-66,-16 -60,-44 -42,-46 C-46,-74 -14,-84 -2,-72 C14,-92 48,-78 42,-52 C64,-48 64,-14 46,-4Z', '#4cb85a', 7);
      path(c, 'M-34,-44 C-34,-62 -14,-68 -4,-60 M10,-62 C22,-70 34,-62 32,-52', null, 0);
      line(c, 'M-32,-44 C-32,-58 -16,-64 -6,-58 M12,-60 C22,-66 32,-60 31,-50', '#86df7f', 7);
      [[-26, -22], [8, -34], [30, -20], [-6, -10]].forEach(([x, y]) => { oval(c, x, y, 8, 8, '#ff5a7a', 4); oval(c, x - 2, y - 3, 2.4, 2.4, '#ffd0da'); });
    }],
    gnome: [-46, -138, 46, 8, (c) => {
      path(c, 'M-32,-4 C-36,-42 -20,-52 0,-52 C20,-52 36,-42 32,-4Z', '#4c8df0', 7);
      path(c, 'M-32,-64 C-34,-30 -10,-20 0,-14 C10,-20 34,-30 32,-64Z', '#fff', 6);
      oval(c, 0, -70, 25, 18, '#ffcfa8', 6);
      path(c, 'M-34,-76 C-20,-86 20,-86 34,-76 C26,-104 12,-118 4,-132 C-10,-120 -28,-102 -34,-76Z', '#ff4d5e', 7);
      oval(c, -9, -70, 3.4, 4.4, INK); oval(c, 9, -70, 3.4, 4.4, INK); oval(c, 0, -62, 8, 6.5, '#ff9f8f', 4);
      line(c, 'M-10,-46 q10,9 20,0', INK, 4);
    }],
    mushroom: [-54, -100, 54, 8, (c) => {
      path(c, 'M-18,-46 C-16,-20 -26,-6 -20,-3 L20,-3 C26,-6 16,-20 18,-46Z', '#fff3dc', 7);
      path(c, 'M-48,-44 C-50,-104 50,-104 48,-44 C30,-34 -30,-34 -48,-44Z', '#ff5a5f', 7);
      oval(c, -20, -66, 10, 9, '#fff'); oval(c, 14, -74, 11, 9, '#fff'); oval(c, 32, -52, 7, 6, '#fff'); oval(c, -2, -50, 6, 5, '#fff');
      oval(c, -7, -22, 3.4, 4.6, INK); oval(c, 7, -22, 3.4, 4.6, INK); line(c, 'M-4,-14 q4,4 8,0', INK, 3.5);
    }],

    umbrella: [-68, -156, 68, 8, (c) => {
      line(c, 'M0,-120 L0,-6', INK, 15); line(c, 'M0,-120 L0,-6', '#fff0cf', 5);
      path(c, 'M-60,-84 C-54,-164 54,-164 60,-84 C50,-94 36,-94 24,-84 C12,-94 -12,-94 -24,-84 C-36,-94 -50,-94 -60,-84Z', '#ff5a6e', 7);
      path(c, 'M-24,-84 C-24,-116 -10,-138 0,-143 C10,-138 24,-116 24,-84 C12,-94 -12,-94 -24,-84Z', '#fff', 6);
      oval(c, 0, -146, 6, 6, '#ffd43d', 5);
      oval(c, 0, -3, 24, 7, '#eabf76', 5);
    }],
    sandcastle: [-58, -124, 58, 8, (c) => {
      path(c, 'M-50,-4 L-46,-66 h10 v9 h9 v-9 h9 v9 h36 v-9 h9 v9 h9 v-9 h10 L50,-4Z', '#f3c274', 7);
      path(c, 'M-22,-50 L-20,-92 h9 v8 h7 v-8 h8 v8 h7 v-8 h9 L22,-50Z', '#ffd78f', 7);
      path(c, 'M-13,-4 V-24 C-13,-40 13,-40 13,-24 V-4Z', '#a8743a', 6);
      line(c, 'M0,-92 V-116', INK, 6); path(c, 'M1,-118 L24,-110 L1,-101Z', '#49b6ff', 5);
      line(c, 'M-38,-34 h12 M28,-24 h12 M-36,-16 h9', '#d79f4f', 5);
    }],
    palm: [-72, -168, 72, 8, (c) => {
      path(c, 'M-14,-4 C-10,-50 -6,-84 6,-122 L20,-118 C12,-82 10,-48 16,-4Z', '#c98f52', 7);
      line(c, 'M-10,-26 q12,6 24,0 M-7,-50 q10,6 19,0 M-3,-74 q9,5 17,0 M3,-98 q7,4 13,0', '#8f5f30', 5);
      const leaf = (d, f) => path(c, d, f, 6);
      leaf('M10,-122 C-18,-152 -52,-144 -64,-112 C-42,-122 -20,-120 10,-116Z', '#4cb85a');
      leaf('M12,-122 C36,-156 62,-142 68,-108 C48,-120 34,-120 12,-116Z', '#4cb85a');
      leaf('M10,-120 C-16,-126 -40,-108 -42,-80 C-26,-96 -8,-104 12,-114Z', '#6bd06f');
      leaf('M12,-120 C38,-122 52,-100 50,-76 C40,-94 28,-102 12,-114Z', '#6bd06f');
      leaf('M10,-120 C-4,-150 8,-162 26,-160 C20,-148 20,-136 14,-118Z', '#6bd06f');
      oval(c, 3, -112, 9, 9, '#8a5a34', 5); oval(c, 19, -109, 9, 9, '#8a5a34', 5);
    }],
    snowman: [-54, -138, 54, 8, (c) => {
      line(c, 'M-28,-52 L-48,-72 M28,-52 L48,-72', '#7a4a2a', 7);
      oval(c, 0, -28, 36, 27, '#fff', 7); oval(c, 0, -76, 27, 25, '#fff', 7);
      path(c, 'M-26,-60 C-12,-50 12,-50 26,-60 L27,-50 C14,-40 -14,-40 -27,-50Z M12,-46 L24,-46 L22,-24 L10,-26Z', '#ff5a6e', 5);
      oval(c, -9, -82, 3.6, 4.4, INK); oval(c, 9, -82, 3.6, 4.4, INK); path(c, 'M-2,-76 L22,-70 L-2,-67Z', '#ff9330', 4);
      oval(c, -4, -30, 3.6, 3.6, INK); oval(c, -4, -16, 3.6, 3.6, INK);
      path(c, 'M-20,-98 L-18,-128 L18,-128 L20,-98Z', '#352c48', 6); line(c, 'M-32,-98 H32', INK, 10); line(c, 'M-17,-106 H17', '#ff5a6e', 7);
    }],
    pine: [-56, -160, 56, 8, (c) => {
      box(c, -9, -24, 18, 20, 3, '#8a5a34', 6);
      path(c, 'M0,-88 L48,-24 C30,-14 -30,-14 -48,-24Z', '#3a9a63', 7);
      path(c, 'M0,-122 L38,-62 C22,-54 -22,-54 -38,-62Z', '#46ad70', 7);
      path(c, 'M0,-146 L27,-98 C16,-92 -16,-92 -27,-98Z', '#55c181', 7);
      line(c, 'M-42,-27 q10,8 20,2 q12,8 24,1 M-32,-65 q10,8 20,1 q8,6 16,2 M-21,-101 q9,7 19,1', '#fff', 8);
      [[22, -34, '#ff5a6e'], [-14, -42, '#ffd43d'], [12, -74, '#49b6ff'], [-6, -108, '#ff5a6e']].forEach(([x, y, f]) => oval(c, x, y, 5.5, 5.5, f, 4));
      starPath(c, 0, -146, 13, 0.48); pen(c, '#ffd43d', 5);
    }],
    present: [-48, -92, 48, 8, (c) => {
      box(c, -36, -48, 72, 45, 4, '#49b6ff', 7); box(c, -42, -62, 84, 19, 5, '#7dcbff', 7);
      box(c, -9, -60, 18, 56, 0, '#ff5a6e', 5);
      path(c, 'M0,-62 C-28,-92 -42,-74 -30,-66 C-22,-60 -10,-60 0,-62 C28,-92 42,-74 30,-66 C22,-60 10,-60 0,-62Z', '#ff5a6e', 6);
    }],
    tomb: [-48, -110, 48, 8, (c) => {
      path(c, 'M-36,-4 V-66 C-36,-112 36,-112 36,-66 V-4Z', '#b3adc9', 7);
      path(c, 'M20,-92 C32,-82 30,-60 30,-8 L36,-8 V-66 C36,-80 30,-88 20,-92Z', '#8f88ad');
      path(c, 'M-17,-60 q13,-12 25,0 l10,-8 v16 l-10,-8 q-12,12 -25,0Z', '#79719a');
      oval(c, -8, -63, 2.4, 2.4, '#b3adc9'); line(c, 'M-16,-38 h30 M-11,-26 h20', '#79719a', 5);
      line(c, 'M-40,-3 l-4,-11 m4,11 l3,-14 M34,-3 l-3,-13 m4,13 l6,-10', '#5cb84a', 5);
    }],
    candles: [-48, -122, 48, 8, (c) => {
      oval(c, 0, -8, 42, 9, '#6d5a9c', 6);
      for (const [x, h] of [[-23, 46], [2, 74], [25, 34]]) {
        path(c, `M${x},${-h - 14} C${x - 13},${-h - 24} ${x - 4},${-h - 34} ${x},${-h - 44} C${x + 4},${-h - 34} ${x + 13},${-h - 24} ${x},${-h - 14}Z`, '#ffc62e', 5);
        line(c, `M${x},${-h - 12} v8`, INK, 5);
        path(c, `M${x - 11},-9 V${-h} C${x - 6},${-h - 6} ${x + 6},${-h - 6} ${x + 11},${-h} V-9Z`, '#fff3dc', 6);
        line(c, `M${x - 5},${-h + 2} v13`, '#e8d3ae', 5);
      }
    }],
    potion: [-44, -108, 44, 8, (c) => {
      path(c, 'M-11,-84 V-60 C-42,-50 -44,-4 -20,-4 H20 C44,-4 42,-50 11,-60 V-84Z', '#e7dcff', 7);
      path(c, 'M-33,-32 C-20,-40 -8,-24 8,-32 C18,-38 28,-34 33,-30 C36,-12 28,-8 20,-8 H-20 C-28,-8 -36,-14 -33,-32Z', '#86ea4a');
      oval(c, -8, -20, 5, 5, '#d1ffae'); oval(c, 12, -16, 4, 4, '#d1ffae'); oval(c, 3, -44, 4, 4, '#86ea4a');
      box(c, -14, -100, 28, 19, 5, '#b97a45', 6); line(c, 'M-15,-82 H15', INK, 7);
    }],
    rocket: [-50, -158, 50, 8, (c) => {
      path(c, 'M-22,-58 C-46,-48 -46,-20 -40,-8 L-20,-24Z M22,-58 C46,-48 46,-20 40,-8 L20,-24Z', '#ff5a6e', 7);
      path(c, 'M-13,-20 L-9,-2 L9,-2 L13,-20Z', '#59607d', 6);
      path(c, 'M-26,-24 C-36,-86 -18,-126 0,-150 C18,-126 36,-86 26,-24 C10,-16 -10,-16 -26,-24Z', '#f4f1ff', 7);
      path(c, 'M-20,-112 C-14,-130 -6,-142 0,-150 C6,-142 14,-130 20,-112 C8,-106 -8,-106 -20,-112Z', '#ff5a6e', 6);
      oval(c, 0, -80, 14, 14, '#49b6ff', 6); line(c, 'M-6,-84 l5,-4', '#fff', 4); line(c, 'M-18,-38 q18,7 36,0', '#c9c2e6', 5);
    }],
    alien: [-50, -120, 50, 8, (c) => {
      line(c, 'M-13,-88 L-22,-108 M13,-88 L22,-108', INK, 6); oval(c, -23, -110, 6.5, 6.5, '#ffe14d', 5); oval(c, 23, -110, 6.5, 6.5, '#ffe14d', 5);
      line(c, 'M27,-34 C38,-40 42,-52 40,-62', INK, 17); line(c, 'M27,-34 C38,-40 42,-52 40,-62', '#7be06a', 6);
      path(c, 'M-26,-4 C-34,-34 -20,-44 0,-44 C20,-44 34,-34 26,-4 C16,2 8,-6 0,-3 C-8,-6 -16,2 -26,-4Z', '#7be06a', 7);
      oval(c, 0, -66, 36, 27, '#7be06a', 7);
      oval(c, -17, -69, 8, 10, '#fff', 4); oval(c, 0, -74, 8, 10, '#fff', 4); oval(c, 17, -69, 8, 10, '#fff', 4);
      oval(c, -16, -67, 3.4, 4.4, INK); oval(c, 1, -72, 3.4, 4.4, INK); oval(c, 18, -67, 3.4, 4.4, INK);
      line(c, 'M-9,-52 q9,8 18,0', INK, 5);
    }],
    flag: [-34, -138, 62, 8, (c) => {
      oval(c, -14, -6, 18, 7, '#aaa3cd', 5);
      line(c, 'M-14,-126 L-14,-8', INK, 14); line(c, 'M-14,-126 L-14,-8', '#dfe4ee', 4);
      path(c, 'M-10,-124 C8,-134 26,-114 54,-124 L54,-74 C26,-64 8,-84 -10,-74Z', '#ff8fc0', 7);
      paw(c, 22, -98, 0.95, '#fff');
    }],

    // ---- props for the supers
    log: [-52, -96, 52, 10, (c) => {
      path(c, 'M-32,-70 L-32,-8 C-26,6 26,6 32,-8 L32,-70Z', '#a8713f', 7);
      line(c, 'M-20,-52 V-12 M-4,-46 V-6 M12,-54 V-16 M23,-40 V-10', '#7f5029', 5);
      oval(c, 0, -70, 32, 14, '#efcf9c', 7); oval(c, 0, -70, 19, 8, null, 4); oval(c, 0, -70, 8, 3.4, '#c99a62', 3);
      path(c, 'M32,-44 L48,-54 L46,-40 L32,-32Z', '#a8713f', 6); oval(c, 48, -60, 9, 6, '#6bdc6f', 4, -0.5);
    }],
    discoball: [-74, -260, 74, 74, (c) => {
      line(c, 'M0,-260 V-66', INK, 9);
      oval(c, 0, 0, 66, 66, '#c9d3f2', 8);
      c.save(); c.beginPath(); c.arc(0, 0, 62, 0, 7); c.clip();
      const shades = ['#fff', '#a9b8ea', '#ffb3dc', '#8fe0ff', '#dfe6ff', '#c7a9ff'];
      for (let y = -3; y < 4; y++) for (let x = -4; x < 5; x++) { const w = Math.cos((y * 18) / 66) * 16; box(c, x * w - w / 2, y * 18 - 8, w - 2, 16, 2, shades[Math.abs(x * 5 + y * 3) % 6]); }
      c.restore();
      oval(c, 0, 0, 66, 66, null, 8); oval(c, -24, -26, 11, 8, '#fff', 0, -0.6);
    }],

    // ---- things to pick up
    cucumber: [-52, -46, 52, 14, (c) => {
      c.rotate(-0.16);
      path(c, 'M-40,-26 C-26,-34 26,-34 40,-26 C52,-18 50,0 38,4 C22,10 -24,10 -38,4 C-50,0 -52,-18 -40,-26Z', '#4fb34a', 7);
      path(c, 'M-34,-22 C-20,-28 20,-28 34,-22 C20,-18 -20,-18 -34,-22Z', '#9be27c');
      [[-26, -8], [-8, -3], [10, -10], [28, -5], [-14, -15], [22, -16]].forEach(([x, y]) => oval(c, x, y, 3.2, 2.6, '#2d7d35'));
      oval(c, 44, -12, 5, 6, '#ffe14d', 4);
    }],
    catnip: [-40, -78, 40, 10, (c) => {
      path(c, 'M-28,-50 C-36,-20 -34,-2 -24,2 L24,2 C34,-2 36,-20 28,-50Z', '#b98cf5', 7);
      path(c, 'M-28,-50 L-20,-64 L-8,-54 L0,-68 L8,-54 L20,-64 L28,-50 C10,-42 -10,-42 -28,-50Z', '#d9bcff', 6);
      path(c, 'M0,-6 C-22,-14 -16,-34 0,-38 C16,-34 22,-14 0,-6Z', '#6bdc6f', 5);
      line(c, 'M0,-8 L0,-28 M0,-18 L7,-24 M0,-15 L-7,-21', '#2f8f45', 3.5);
    }],
    crate: [-52, -76, 52, 10, (c) => {
      path(c, 'M-36,-46 L-50,-62 L-14,-66 L0,-46Z M36,-46 L50,-62 L14,-66 L0,-46Z', '#e8bd84', 6);
      box(c, -38, -46, 76, 48, 4, '#d49c5b', 7);
      box(c, -8, -46, 16, 20, 0, '#f3d9ad');
      paw(c, 18, -14, 0.5, '#9a6530');
    }],
  };

  function paw(c, x, y, k, colour) {
    oval(c, x, y + 4 * k, 13 * k, 10 * k, colour);
    [[-15, -6], [-6, -15], [6, -15], [15, -6]].forEach(([dx, dy]) => oval(c, x + dx * k, y + dy * k, 5.4 * k, 6.6 * k, colour));
  }

  // Code-drawn sprites are drawn once per zoom level, then stamped.
  let zoom = 1;
  const stamps = new Map();
  function setZoom(pixelsPerUnit) {
    if (Math.abs(pixelsPerUnit - zoom) < 0.001) return;
    zoom = pixelsPerUnit;
    stamps.clear();
  }
  function stamp(name) {
    let s = stamps.get(name);
    if (!s) {
      const [l, t, r, b, draw] = DRAWN[name];
      s = document.createElement('canvas');
      s.width = Math.ceil((r - l) * zoom);
      s.height = Math.ceil((b - t) * zoom);
      const c = s.getContext('2d');
      c.scale(zoom, zoom);
      c.translate(-l, -t);
      draw(c);
      stamps.set(name, s);
    }
    return s;
  }

  /** Stand a sprite on x,y. `flip` mirrors it, `sx`/`sy` squash it, `turn` spins it. */
  function draw(c, name, x, y, { flip = false, sx = 1, sy = 1, turn = 0, alpha = 1 } = {}) {
    c.save();
    c.translate(x, y);
    if (turn) c.rotate(turn);
    c.scale(flip ? -sx : sx, sy);
    if (alpha !== 1) c.globalAlpha *= alpha;
    const p = PICTURES[name];
    if (p) {
      const im = pictures[name];
      const h = (p.w * im.height) / im.width;
      c.drawImage(im, -p.w * p.ax, -h * p.ay, p.w, h);
    } else {
      const [l, t, r, b] = DRAWN[name];
      c.drawImage(stamp(name), l, t, r - l, b - t);
    }
    c.restore();
  }

  const names = new Set([...Object.keys(PICTURES), ...Object.keys(DRAWN)]);

  return { INK, names, load, draw, setZoom, pen, path, line, oval, box, starPath, paw };
})();

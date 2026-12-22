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
    'driver-lime': { w: 116, ax: 0.5, ay: 1 },
    'driver-cyan': { w: 116, ax: 0.5, ay: 1 },
    'driver-gold': { w: 116, ax: 0.5, ay: 1 },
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
  const load = () => Promise.all(Object.keys(PICTURES).map((n) => fetchPicture(n, `art/${n}.png`)));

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

  return { INK, load, draw, setZoom, pen, path, line, oval, box, starPath, paw };
})();

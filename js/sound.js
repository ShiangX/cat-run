/* Every sound is made here on the spot. There are no audio files. */
const Sound = (() => {
  'use strict';

  let ac = null, out = null, tunes = null, hiss = null;
  let sfxOn = true, musicOn = true;

  /** Browsers stay silent until the first tap or key press, so this gets called from one. */
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      const squash = ac.createDynamicsCompressor();
      squash.connect(ac.destination);
      out = ac.createGain(); out.gain.value = 0.95; out.connect(squash);
      tunes = ac.createGain(); tunes.gain.value = 0.24; tunes.connect(squash);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
  }

  // slide is a list of [seconds, hertz]; loud is the peak volume
  function tone(slide, { type = 'triangle', loud = 0.3, after = 0, to = out, wobble = 0, wobbleRate = 22, through = [] } = {}) {
    const t0 = ac.currentTime + after;
    const o = ac.createOscillator();
    const g = ac.createGain();
    const end = slide[slide.length - 1][0];
    o.type = type;
    slide.forEach(([t, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, t0 + t) : o.frequency.setValueAtTime(f, t0)));
    if (wobble) {
      const l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = wobbleRate; lg.gain.value = wobble; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + end + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(loud, t0 + Math.min(0.02, end * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
    let last = o;
    for (const f of through) { last.connect(f); last = f; }
    last.connect(g).connect(to);
    o.start(t0); o.stop(t0 + end + 0.05);
  }

  function noise(seconds, freqs, { loud = 0.3, after = 0, q = 1, type = 'bandpass', to = out } = {}) {
    const t0 = ac.currentTime + after;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = hiss; s.loop = true;
    f.type = type; f.Q.value = q;
    freqs.forEach((hz, i) => (i ? f.frequency.exponentialRampToValueAtTime(hz, t0 + (seconds * i) / (freqs.length - 1)) : f.frequency.setValueAtTime(hz, t0)));
    g.gain.setValueAtTime(loud, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    s.connect(f).connect(g).connect(to);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + seconds + 0.05);
  }

  /** A meow is a buzzy throat with a mouth that opens and closes around it. */
  function meow(pitch = 1, long = 0.5, loud = 0.5, after = 0) {
    const t0 = ac.currentTime + after;
    const throat = ac.createOscillator(), g = ac.createGain();
    throat.type = 'sawtooth';
    const f = throat.frequency;
    f.setValueAtTime(390 * pitch, t0);
    f.exponentialRampToValueAtTime(680 * pitch, t0 + long * 0.28);
    f.exponentialRampToValueAtTime(620 * pitch, t0 + long * 0.55);
    f.exponentialRampToValueAtTime(330 * pitch, t0 + long);
    for (const [a, b, c, q, k] of [[420, 1150, 480, 5, 1], [1300, 2300, 1000, 7, 0.55], [2900, 3400, 2700, 8, 0.2]]) {
      const m = ac.createBiquadFilter(), v = ac.createGain();
      m.type = 'bandpass'; m.Q.value = q; v.gain.value = k;
      m.frequency.setValueAtTime(a, t0);
      m.frequency.linearRampToValueAtTime(b, t0 + long * 0.38);
      m.frequency.linearRampToValueAtTime(c, t0 + long);
      throat.connect(m).connect(v).connect(g);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(loud, t0 + long * 0.16);
    g.gain.setValueAtTime(loud, t0 + long * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + long);
    g.connect(out);
    throat.start(t0); throat.stop(t0 + long + 0.05);
  }

  const quack = (after = 0) => {
    for (const d of [0, 0.13]) {
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 3;
      tone([[0, 330], [0.03, 390], [0.1, 250]], { type: 'sawtooth', loud: 0.42 - d, after: after + d, through: [f] });
    }
  };
  const flush = (after = 0) => {
    noise(1.5, [500, 2600, 900, 240], { loud: 0.42, after, q: 0.7 });
    tone([[0, 190], [1.3, 70]], { type: 'sine', loud: 0.18, after: after + 0.15, wobble: 40, wobbleRate: 11 });
  };
  const chord = (notes, gap, opts) => notes.forEach((n, i) => tone([[0, hz(n)], [0.22, hz(n)]], { after: i * gap, ...opts }));
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const some = (a, b) => a + Math.random() * (b - a);

  let streak = 0, lastFish = 0;
  const PLAY = {
    hop: () => tone([[0, some(330, 380)], [0.09, some(620, 720)]], { type: 'sine', loud: 0.14 }),
    bump: () => tone([[0, 160], [0.1, 90]], { type: 'square', loud: 0.09 }),
    fish() {
      streak = ac.currentTime - lastFish < 2.5 ? Math.min(streak + 1, 10) : 0;    // quick snacks climb the scale
      lastFish = ac.currentTime;
      const n = 76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][streak];
      tone([[0, hz(n)], [0.08, hz(n)]], { type: 'square', loud: 0.11 });
      tone([[0, hz(n + 7)], [0.16, hz(n + 7)]], { type: 'square', loud: 0.1, after: 0.07 });
      noise(0.06, [3000, 5000], { loud: 0.14 });
    },
    charged: () => chord([72, 76, 79, 84, 88], 0.06, { type: 'square', loud: 0.1 }),
    catnip() { chord([72, 74, 76, 77, 79, 81, 83, 84, 86, 88], 0.035, { type: 'square', loud: 0.1 }); meow(1.7, 0.3, 0.4, 0.3); },
    box: () => { noise(0.12, [900, 400], { loud: 0.4 }); tone([[0, 240], [0.12, 330]], { after: 0.1, loud: 0.25 }); },
    boxpop: () => { noise(0.25, [2500, 500], { loud: 0.5 }); tone([[0, 500], [0.3, 110]], { type: 'square', loud: 0.12 }); },
    heart: () => chord([76, 80, 83, 88], 0.09, { type: 'triangle', loud: 0.25 }),
    cucumber() { meow(2.1, 0.75, 0.6); tone([[0, 180], [0.4, 1300], [0.9, 260]], { type: 'sine', loud: 0.22, wobble: 30 }); },
    bonk(e) {
      tone([[0, 210], [0.18, 60]], { type: 'square', loud: 0.3 });
      noise(0.12, [1800, 300], { loud: 0.5 });
      tone([[0, 440], [0.14, 440]], { type: 'square', loud: 0.12, after: 0.12 });
      tone([[0, 350], [0.24, 350]], { type: 'square', loud: 0.12, after: 0.28 });
      if (e.p.state.gag === 0) {                                                  // face, meet glass
        noise(0.09, [700, 200], { loud: 0.7, after: 0.22 });
        tone([[0, 900], [0.35, 1250], [0.6, 760], [0.85, 980]], { type: 'sine', loud: 0.13, after: 0.6, wobble: 45, wobbleRate: 17 });
      } else meow(1.5, 0.8, 0.4, 0.15);
    },
    splash() { noise(0.55, [500, 2200, 600], { loud: 0.6, q: 0.6 }); meow(0.75, 0.55, 0.45, 0.45); },
    board: (e, stage) => (stage.raft === 'duck' ? quack() : tone([[0, 200], [0.09, 330], [0.16, 260]], { type: 'sine', loud: 0.22 })),
    skim: () => noise(0.12, [1500, 3000], { loud: 0.22 }),
    mat: () => noise(0.1, [700, 400], { loud: 0.2, type: 'lowpass' }),
    leap: () => tone([[0, 420], [0.22, 1150], [0.5, 520]], { type: 'triangle', loud: 0.16, wobble: 14 }),
    smash() { noise(0.18, [1400, 300], { loud: 0.4 }); tone([[0, 300], [0.5, 1900]], { type: 'sine', loud: 0.13 }); if (Math.random() < 0.3) flush(0.15); },
    warn: () => { for (let i = 0; i < 4; i++) tone([[0, i % 2 ? 988 : 784], [0.11, i % 2 ? 988 : 784]], { type: 'square', loud: 0.09, after: i * 0.15 }); },
    roll: () => noise(1.3, [120, 420, 110], { loud: 0.85, type: 'lowpass' }),
    meow: () => meow(some(0.8, 1.6), some(0.22, 0.6)),
    megameow() { meow(0.62, 1.5, 0.95); meow(0.93, 1.45, 0.6, 0.03); meow(0.46, 1.6, 0.6, 0.02); noise(1.2, [200, 900, 150], { loud: 0.4 }); },
    clear() { chord([72, 76, 79, 84, 79, 84, 88], 0.09, { type: 'square', loud: 0.12 }); for (let i = 0; i < 26; i++) noise(0.05, [130, 90], { loud: 0.45, after: 0.9 + i * 0.045 + Math.floor(i / 13) * 0.25, type: 'lowpass' }); },
    bubble: () => tone([[0, 300], [0.3, 900]], { type: 'sine', loud: 0.2, wobble: 20 }),
    pop: () => tone([[0, 1100], [0.05, 400]], { type: 'sine', loud: 0.35 }),
    out: () => meow(0.6, 0.9, 0.35),
    over: () => { chord([67, 64, 60, 55], 0.2, { type: 'triangle', loud: 0.28 }); flush(0.75); },
    click: () => tone([[0, 520], [0.06, 780]], { type: 'sine', loud: 0.2 }),
    shake: () => noise(0.09, [500, 900], { loud: 0.35 }),
    prize() { chord([72, 76, 79, 84, 88, 91, 96], 0.07, { type: 'square', loud: 0.12 }); meow(1.2, 0.5, 0.5, 0.5); },
  };

  function play(name, e, stage) {
    if (!sfxOn || !ac || ac.state !== 'running' || !PLAY[name]) return;
    PLAY[name](e, stage);
    if (name === 'fish' && e.full) PLAY.charged();
  }

  // ------------------------------------------------------------------ the band
  // Eight bars of tiptoe music: tuba on the beat, plucks off it, a nosy little tune on top.

  const BASS = [48, 43, 45, 40, 41, 48, 43, 43];
  const CHORDS = [[64, 67, 72], [62, 67, 71], [64, 69, 72], [64, 67, 71], [65, 69, 72], [64, 67, 72], [62, 65, 71], [62, 65, 71]];
  const TUNE = [
    [76, 0, 79, 0, 76, 0, 72, 74], [74, 0, 71, 0, 67, 0, 0, 0], [72, 0, 76, 0, 81, 0, 79, 76], [79, 0, 0, 78, 79, 0, 0, 0],
    [77, 0, 81, 0, 77, 0, 74, 72], [76, 0, 79, 0, 84, 0, 0, 0], [83, 0, 81, 0, 79, 77, 74, 71], [72, 0, 0, 0, 0, 71, 72, 74],
  ];
  let step = 0, nextAt = 0;

  /** Call every frame. Books notes a little ahead, so a slow frame never makes the band stumble. */
  function band({ key, lead, minor }, tempo = 1) {
    // spooky rooms play the same tune with the happy notes taken down a step
    const mood = (n) => n - (minor && [4, 9].includes(n % 12) ? 1 : 0);
    const note = (n) => hz(mood(n) + key);
    if (!ac || ac.state !== 'running' || !musicOn) { nextAt = 0; return; }
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
    while (nextAt < ac.currentTime + 0.14) {
      const bar = Math.floor(step / 8) % 8, beat = step % 8;
      const after = nextAt - ac.currentTime;
      if (beat % 4 === 0) {
        const n = hz(mood(BASS[bar]) + (key > 6 ? key - 12 : key) + (beat ? 7 : 0));
        tone([[0, n], [0.24, n * 0.985]], { type: 'triangle', loud: 0.95, after, to: tunes });
      }
      if (beat % 4 === 2) for (const n of CHORDS[bar]) tone([[0, note(n)], [0.09, note(n)]], { type: 'triangle', loud: 0.28, after, to: tunes });
      const n = TUNE[bar][beat];
      if (n) tone([[0, note(n)], [0.17, note(n)]], { type: lead, loud: lead === 'triangle' ? 0.6 : 0.2, after, to: tunes });
      if (beat % 2) noise(0.035, [7000, 6000], { loud: 0.12, after, to: tunes });
      step++;
      nextAt += (step % 2 ? 0.185 : 0.145) / tempo;       // a bit of swing
    }
  }

  return {
    wake, play, band,
    set({ sfx, music }) { sfxOn = sfx; musicOn = music; },
  };
})();

// Dead Run - sound. Every sound is a recording (CC0, see the credits screen); nothing is synthesised.
const SND = [...'12345'].flatMap(n => ['carpet', 'concrete', 'wood', 'slam', 'tom'].map(k => k + n)).concat([...'123'].flatMap(n => ['tin', 'plank', 'soft', 'plate', 'stab', 'rasp', 'creak', 'shut', 'clang', 'hiss', 'breath', 'page', 'cloth', 'chop', 'unlock'].map(k => k + n)),
  'open1 open2 latch tick lever1 lever2 chain1 chain2 heart thunder splash1 splash2 splash3 wave flap1 flap2 leaf1 leaf2 leaf3 porc1 porc2 plas1 plas2 l_rain scream1 scream2 scream3 scdrown scdoll scwood scmoth scmany shriek1 shriek2 glass1 glass2 clink1 clink2 throw1 throw2 coin1 coin2 cash1 blade1 scrape1 stomp1 lunge1 lunge2 drag1 drag2 gasp1 gasp3 twig1 twig2 squish1 squish2 drip1 drip2 drip3 bell ding wrench type1 type2 switch1 ring l_fire l_wind l_hum l_gen l_clock'.split(' '));
const fam = (k, n) => pick([...Array(n)].map((_, i) => k + (i + 1)));
const A = {
  on: false, vol: .9, raw: {}, buf: {}, L: {}, chase: 0, beatT: 0, s16: 0,
  init() {
    if (this.on) { this.c.resume && this.c.resume(); return; }
    try {
      const X = window.AudioContext || window.webkitAudioContext; if (!X) return; const c = this.c = new X(); c.resume && c.resume();
      this.out = c.createGain(); this.out.gain.value = this.vol; const k = c.createDynamicsCompressor(); k.threshold.value = -12; k.ratio.value = 4; k.attack.value = .004; this.out.connect(k); k.connect(c.destination); this.hot = c.createGain(); this.hot.gain.value = this.vol; const lm = c.createDynamicsCompressor(); lm.threshold.value = -2; lm.ratio.value = 20; lm.attack.value = .001; lm.release.value = .06; this.hot.connect(lm); lm.connect(c.destination);
      const n = c.sampleRate * 1.9 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let q = 0; q < 2; q++) { const e = ir.getChannelData(q); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.5 - t * .4); e[i] = lp * (1 - t) ** 2.6; } }
      this.rev = c.createConvolver(); this.rev.buffer = ir; const g = c.createGain(); g.gain.value = .9; this.rev.connect(g); g.connect(this.out); this.on = true;
      for (const k in this.raw) Promise.resolve(bytes(this.raw[k]).buffer).then(b => new Promise((y, z) => { const p = c.decodeAudioData(b, y, z); p && p.catch && p.catch(() => { }); })).then(b => { if (!b) return; this.buf[k] = b; if (k.startsWith('l_')) this.startLoop(k.slice(2), b); }).catch(() => { });
    } catch (e) { this.on = false; }
  },
  setVol(v) { this.vol = v; if (this.on) { this.out.gain.value = v; this.hot.gain.value = v; } },
  // screams skip the mixer, so nothing turns them down, and everything else drops out from under them
  yell(n, v = 1, r = 1) { const b = this.on && this.buf[n]; if (!b) return; this.cutYell(); const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g); g.connect(this.hot); s.start(); this.Y = { s, g }; },
  cutYell() { const y = this.Y; if (!y) return; this.Y = null; const t = this.c.currentTime; y.g.gain.setTargetAtTime(0, t, .006); try { y.s.stop(t + .06); } catch (e) { } },
  cutAll() { this.chase = 0; if (!this.on) return; const t = this.c.currentTime, g = this.out.gain; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.setValueAtTime(this.vol, t + .1); },
  // n: recording, v: volume, r: playback rate, pan, wet: room echo, at: delay, lp/hp: muffling, d: cut short
  p(n, v = 1, o = {}) {
    const b = this.on && this.buf[n]; if (!b || v < .004) return; const c = this.c, t = c.currentTime + (o.at || 0), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = (o.r || 1) * (o.x ? 1 : rnd(.95, 1.05)); let e = s;
    for (const [k, ty] of [['lp', 'lowpass'], ['hp', 'highpass']]) if (o[k]) { const f = c.createBiquadFilter(); f.type = ty; f.frequency.value = o[k]; e.connect(f); e = f; }
    g.gain.setValueAtTime(o.a ? .0001 : v, t); if (o.a) g.gain.linearRampToValueAtTime(v, t + o.a); if (o.d) { g.gain.setValueAtTime(v, t + o.d * .7); g.gain.linearRampToValueAtTime(.0001, t + o.d); } e.connect(g); e = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); e.connect(p); e = p; } e.connect(o.hot ? this.hot : this.out); const w = c.createGain(); w.gain.value = o.wet ?? .35; e.connect(w); w.connect(this.rev); s.start(t); if (o.d) s.stop(t + o.d + .02);
  },
  startLoop(k, b) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = b.duration - .5; g.gain.value = 0; s.connect(g); g.connect(p); p.connect(this.out); const w = c.createGain(); w.gain.value = .3; p.connect(w); w.connect(this.rev); s.start(0, .5); this.L[k] = { s, g, p }; if (this.want && this.want[k]) this.lp(k, this.want[k]); },
  lp(k, v, pan = 0, r) { const l = this.L[k]; if (!l) return; l.g.gain.setTargetAtTime(v, this.c.currentTime, .3); if (l.p.pan) l.p.pan.setTargetAtTime(clamp(pan, -1, 1), this.c.currentTime, .1); if (r) l.s.playbackRate.setTargetAtTime(r, this.c.currentTime, .3); },
  amb(o) { this.want = o; if (this.on) for (const k in this.L) this.lp(k, o[k] || 0, 0, k === 'wind' ? .8 : 1); },
  tick(dt, fear) { // heart, breath and, in a chase, drums
    if (!this.on) return; if (this.want) { const w = (this.want.wind || 0) + fear * .05; this.lp('wind', w, 0, .8); } this.beatT -= dt; if (this.beatT > 0) return;
    if (this.chase) {
      const s = this.s16++ % 16, bar = this.s16 >> 4; this.beatT = .128; if ([0, 3, 6, 8, 11, 14].includes(s)) this.p('tom' + (s % 8 ? 3 : 5), s % 8 ? .5 : .85, { wet: .12 }); if (bar > 1 && [4, 7, 12, 15].includes(s)) this.p('tom' + (s & 1 ? 2 : 1), .3, { wet: .3, pan: s & 1 ? .3 : -.3 }); if (bar > 2 && s % 4 === 2) this.p('plank1', .16, { r: 1.6, wet: .2 });
      if (s === 0 && bar % 2 === 0) this.p('slam3', .35, { r: .5, wet: .9 }); if (s === 5 || s === 13) this.p(pick(['breath1', 'breath2']), .3, { wet: .1 });
    } else if (fear > .12) { this.beatT = lerp(1.35, .66, fear); this.p('heart', .35 + .65 * fear, { d: .55, r: 1 + fear * .4, wet: .05, x: 1 }); if (fear > .5 && Math.random() < .4) this.p(fam('breath', 2), .3 * fear, { wet: .1, at: .3 }); } else this.beatT = .4;
  },
  step(f, run) { if (f === 'water') { this.p(fam('splash', 3), run ? .6 : .3, { r: run ? 1 : .75, wet: .6 }); return; } if (f === 'moss') { this.p(fam('leaf', 3), run ? .5 : .22, { wet: .15 }); } const k = /carpet/.test(f) ? 'carpet' : f === 'metal' ? 'concrete' : f === 'wood' ? 'wood' : 'concrete', v = run ? .5 : .28; this.p(fam(k, 5), v, { wet: .2, r: f === 'marble' ? 1.15 : 1 }); if (f === 'metal') this.p(fam('tin', 3), v * .3, { r: .7, wet: .5 }); if (run && Math.random() < .25) this.p(fam('cloth', 3), .12, { wet: .05 }); },
  mstep(v, pan, lp) { this.p(fam('wood', 5), v, { r: .56, pan, wet: .8, lp }); this.p(fam('soft', 3), v * .7, { r: .5, pan, wet: .4, lp }); if (Math.random() < .3) this.p('tick', v * .3, { r: .7, pan, wet: .8 }); },
  bang(v = .9, pan = 0) { this.p(fam('slam', 5), v, { r: .7, pan, wet: .9 }); this.p(fam('shut', 3), v * .8, { r: .6, pan, wet: .9 }); },
  scream() { if (this.sT > this.c?.currentTime) return; this.sT = (this.c?.currentTime || 0) + .6; this.p(fam('stab', 3), 1, { x: 1, wet: .25 }); this.yell(fam('shriek', 2), .95); }, // the hit when he is on you: noise and impact, no pitched note
  sting() { this.p(fam('lunge', 2), .8, { x: 1, wet: .4 }); this.yell(fam('shriek', 2), .5); this.p('gasp1', .45, { at: .3, wet: .1 }); },
  crunch() { ['twig1', 'chop1', 'twig2', 'squish1', 'chop2', 'twig1', 'squish2', 'chop3'].forEach((n, i) => this.p(n, .75, { at: i * .19 + rnd(.05), r: rnd(.6, .85), pan: rnd(-.3, .3), wet: .2 })); this.p('soft1', 1, { r: .5, at: .1 }); },
  door(v = .5, pan = 0) { this.p(fam('open', 2), v, { pan, wet: .5 }); this.p(fam('creak', 3), v * .4, { pan, at: .15, r: 1, wet: .4 }); },
  knob(put) { this.p(put ? 'latch' : 'tick', .8, { wet: .3 }); this.p(put ? 'open1' : 'shut1', .55, { at: .12, wet: .6 }); if (!put) this.p('latch', .5, { at: .05, r: .8 }); },
  click() { this.p('tick', .4, { wet: .15 }); }, locked() { this.p('latch', .6, { r: .8, wet: .3 }); this.p('latch', .5, { r: .75, at: .16, wet: .3 }); }, ui() { this.p('switch1', .25, { wet: 0 }); },
  good() { this.p('unlock3', .7, { wet: .35 }); }, take() { this.p(fam('cloth', 3), .5, { wet: .1 }); this.p('tick', .3, { at: .1 }); }, page() { this.p(fam('page', 3), .7, { wet: .1 }); }, bell() { this.p('bell', .6, { wet: .7, x: 1 }); }, gasp() { this.p('gasp1', .6, { wet: .15 }); },
  ring(v, pan) { this.p('ring', v * .8, { pan, wet: .6, x: 1, lp: 900 + 7000 * v }); }, steam(v = .3, pan) { this.p(fam('hiss', 3), Math.min(1, v * 2.4), { pan, wet: .3, r: .8 }); },
  sob(v, pan) { this.p('gasp3', v, { pan, r: 1.12, lp: 1500, wet: .8 }); this.p('breath3', v * .8, { pan, at: .9, lp: 1500, wet: .8 }); }, roar(v) { this.lp('fire', Math.min(1, v * 7)); },
  growl(v = .6, pan) { this.p(fam('rasp', 3), v, { pan, wet: .5 }); }, drag(v = .4, pan = 0) { this.p(fam('drag', 2), v, { pan, wet: .6 }); }, far(k, pan = 0) { // something happening elsewhere in the building
    ({ slam: () => { this.p('shut2', .5, { r: .6, pan, wet: 1, lp: 900 }); this.p('slam2', .4, { r: .6, pan, wet: 1, lp: 700 }); }, knock: () => [0, .32, .62].forEach((t, i) => this.p('plank' + (i % 3 + 1), .5, { r: .8, at: t, pan, wet: .6, lp: 1800 })), run: () => { for (let i = 0; i < 9; i++) this.p(fam('soft', 3), .55, { r: .7, at: i * .14, pan: pan * (1 - i / 4.5), wet: .7, lp: 1000 }); }, drag: () => this.p(fam('drag', 2), .5, { pan, wet: .9, lp: 1400 }), groan: () => this.growl(.35, pan), creak: () => this.p(fam('plank', 3), .4, { r: .55, pan, wet: .9, lp: 1200 }) })[k]();
  }, neck(pan = 0) { this.p('breath3', 1, { r: .62, pan, wet: .02, d: 1.3 }); this.p('rasp2', .5, { pan, wet: .02, at: .15 }); }, buzz() { this.p('tick', .5, { r: 2 }); this.p('switch1', .6, { r: .6, at: .08 }); },
  sniff() { this.p('breath2', .8, { r: .6, wet: .2 }); this.p('breath1', .8, { r: .55, at: .9, wet: .2 }); }
};

// Dead Run - The Shadow. One course, no checkpoints. It starts forty metres tall. Every death takes some height off it and some of the course away
MATP.shade = [0, .5]; const INK = [.006, .006, .008];
HEADS.shade = { tex: () => 'shade', at: 0, r: .17, tint: [.011, .012, .016], y0: -.05, a: .135, b: .12, a0: .125, b0: .012, drop: .1, rows: 3, n: 34, len: .06, kind: 'thin', lip: [.012, .012, .016], long: 1.42, pupils: [.058, .078], pz: .14, pr: .0145, pe: 3.4 }; BITES.shade = BITES.man;
const DEATHS = 20, shSt = () => G.un.shade || (G.un.shade = { d: 0, w: {}, far: 0 }), hard = () => clamp(1 - shSt().d / DEATHS, 0, 1);
const tall = (d = shSt().d) => 40 * Math.pow(clamp(1 - d / DEATHS, 0, 1), 1.5) + .3, metres = v => v < 1 ? Math.round(v * 100) + ' cm' : v < 10 ? v.toFixed(1) + ' m' : Math.round(v) + ' m';

/* ---------- the course ---------- */
const COURSE = [['E', 48], ['S', 14], ['E', 46], ['N', 14], ['E', 52], ['S', 14], ['E', 58]];
function cut(h) { let n = Math.round(lerp(48, 246, h)); const o = []; for (const [d, k] of COURSE) { if (n < 9) break; const q = Math.min(k, n); o.push(d + q); n -= q; } return o.join(' '); }
const wayOut = d => layTrack(cut(clamp(1 - d / DEATHS, 0, 1))).L;
let PLAN; // everything on the course at its worst. rank: how hard it has to be for this one to still be there
function plan() {
  if (PLAN) return PLAN; const keep = [RN.T, RN.L], t = layTrack(cut(1)), r = seeded(97); RN.T = t.T; RN.L = t.L; PLAN = []; let last = '', s = 27, i = 0;
  const kinds = [['pit', 3.4, 9], ['drop', 2.4, 8], ['path', 5, 22], ['low', 2, 1], ['high', 2, 1], ['two', 2.2, 1], ['hand', 3, 15], ['slide', 1.8, 1], ['combo', 2.2, 15], ['gate', 2, 1]];
  while (s < t.L - 20) {
    const p = at(s).p, left = p.s + p.len - s; if (!p.l || s - p.s < 3 && p.s > 0) { s += 1.2; continue; }
    const w = kinds.filter(k => k[0] !== last && k[2] + 4 < left); if (!w.length) { s = p.s + p.len + 1; continue; }
    let q = r() * w.reduce((a, k) => a + k[1], 0), k = w[0]; for (const c of w) if ((q -= c[1]) <= 0) { k = c; break; }
    last = k[0]; PLAN.push({ k: k[0], s, id: i, a: one(r), b: r(), rank: .05 + .77 * Math.pow((i * .618034 + .31) % 1, 1.5) }); i++; s += k[2] + 9.8 + r() * 2;
  } [RN.T, RN.L] = keep; return PLAN;
}
const wallHi = (b, l) => { b.box('red', 0, 2.05, 0, 2.42, 1.8, .2, [.8, .7, .66]); b.box('wood', 0, 1.13, 0, 2.42, .1, .28, T.dark); b.box('wood', 0, 2.98, 0, 2.5, .1, .3, T.dark); if (l) b.box('wood', l * 1.2, 1.5, 0, .16, 3, .3, T.dark); };
const slab = n => b => { b.box('carpet', 0, -.16, 0, C * 3 - .06, .32, n * C - .06, [.5, .42, .4]); for (let i = 0; i < 5; i++) b.box('planks', (i - 2) * 1.4, -.42, 0, .16, .24, n * C - .3, T.dark); };
const reach = k => (b, l) => { const sd = l || 1; b.push(sd * 1.25, .42, 0, -sd * Math.PI / 2, k, -Math.PI / 2 - .06); hand2(b, 'shade', INK, 1.05, sd); b.push(0, .02, 0, 0, 1, Math.PI - .55); limb(b, 'shade', .031, .05, 1.1, INK, { f: .002, s: 2 }); b.pop(); b.pop(); };
const falling = (e, dt, ds) => { if (!e.go) { e.safe = true; if (ds < e.warn && ds > -2) { e.go = 1; e.v = 0; e.y = 0; A.p(fam('plank', 3), 1, { r: .7, wet: .4 }); A.p('creak2', .8, { r: 1.2 }); } return; } e.v += dt * 13; e.y -= e.v * dt; e.safe = e.y > -.25; e.i.position.y = e.y; e.i.rotation.z = e.y * .03; if (e.y < -40) e.g.visible = false; };
const slam2 = (e, dt, ds) => { if (!e.go) { e.g.visible = false; e.off = true; if (ds < e.warn) { e.go = 1; e.k = 0; e.g.visible = true; A.p('throw1', .9, { r: .6, d: .9, pan: e.L[0] * .5 }); } return; } e.k = Math.min(1, e.k + dt * 2.6); const k = e.k ** 3; e.i.position.y = (1 - k) * 9; e.i.rotation.x = (1 - k) * -.5; if (e.k >= 1 && !e.land) { e.land = 1; e.off = false; PL.shake = Math.max(PL.shake, .13); A.p('stomp1', 1, { r: .55 }); A.p(fam('slam', 5), 1, { r: .65 }); for (let i = 0; i < 14; i++) R.fx.emit({ x: e.g.position.x + rnd(-1.6, 1.6), y: .3, z: e.g.position.z + rnd(-1.6, 1.6), vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-3, 3), l: .8, s: .5, gr: .8, c: [0, 0, 0], a: 1 }); } };
const LAY = { // h: how hard this one still is, 0 to 1
  pit(p, h) { ob('gap', p.s, LN, null, { n: h > .8 && p.b < .5 ? 4 : h > .55 ? 3 : h > .25 ? 2 : 1 }); },
  drop(p, h) { const n = h > .6 ? 3 : 2; ob('gap', p.s, LN, slab(n), { n, dyn: 1, dynAll: 1, tick: falling, warn: lerp(21, 13.5, h) }); },
  path(p, h) { let l = p.a; for (let i = 0; i < 3; i++) { const o = LN.filter(q => q !== l); ob('gap', p.s + i * C * 4, h > .5 ? o : [o[p.b < .5 ? 0 : 1]], null, { n: 3 }); l = l ? 0 : p.b < .5 ? -1 : 1; } },
  low(p) { ob('low', p.s, LN, p.b < .5 ? lug : tableLow, { h: .42 }); }, high(p) { ob('high', p.s, LN, wallHi); },
  two(p, h) { ob('wall', p.s, h > .4 ? LN.filter(l => l !== p.a) : [p.a], (b, l) => l ? P.sofa(b) : P.cabinet(b), { d: .5 }); },
  hand(p, h) { const n = h > .5 ? 3 : h > .25 ? 2 : 1; let l = p.a; for (let i = 0; i < n; i++) { ob('wall', p.s + i * 7, [l], reach(lerp(4.5, 8.6, clamp(h * 1.4, 0, 1))), { dyn: 1, d: .8, w: 1.15, tick: slam2, warn: lerp(24, 19, h) }); l = LN[(l + 2 + (p.b * 7 + i & 1)) % 3]; } },
  slide(p, h) { ob('wall', p.s, [0], b => P.sofa(b), { dyn: 1, dynAll: 1, tick: swings(2.3, lerp(1.4, 3, h)), w: .85, d: .5 }); },
  combo(p, h) { const a = p.b < .5; ob(a ? 'low' : 'high', p.s, LN, a ? lug : wallHi, a ? { h: .42 } : {}); if (h > .3) ob(a ? 'high' : 'low', p.s + 11, LN, a ? wallHi : lug, a ? {} : { h: .42 }); },
  gate(p, h) { ob('wall', p.s, LN.filter(l => l !== p.a), b => { P.cabinet(b); }, { d: .4 }); ob(h > .4 ? 'low' : 'none', p.s, h > .4 ? [p.a] : [], lug, { h: .42 }); }
};

/* ---------- it is hers ---------- */
class Shade extends Chaser {
  constructor() {
    super('shade', 1); this.voice = 'scream' + (1 + Math.random() * 3 | 0); const S = this.K = tall() / 1.95; this.b.scale.setScalar(S); this.hd.position.set(0, .93, .07); this.mk = .25;
    this.b.add(mesh(b => { b.lathe('shade', [[.17, -.02], [.15, .12], [.16, .3], [.225, .455], [.215, .51], [.1, .555], [.05, .6], [.043, .7], [.046, .86]], 0, 0, 0, INK, { seg: 34, sz: .62 }); b.lathe('shade', [[.17, .1], [.24, -.12], [.3, -.34], [.36, -.62]], 0, 0, -.02, INK, { seg: 40, sz: .8 }); for (const s of [-1, 1]) b.sph('shade', s * .225, .475, 0, .05, INK); }, true));
    this.hr = mesh(b => hair(b, 120, .4, .04), true); this.hr.scale.set(1.26, 1.2, 1.2); this.hr.position.set(0, 0, -.015); this.hd.add(this.hr);
    this.leg = [-1, 1].map(s => { const a = this.J(this.b, s * .1, -.02, 0), e = this.J(a, 0, -.44, 0); a.add(mesh(b => limb(b, 'shade', .085, .055, .46, INK, { f: .004, s }))); e.add(mesh(b => { b.sph('shade', 0, 0, 0, .056, INK); limb(b, 'shade', .055, .035, .44, INK, { f: .004, s: s + 2 }); b.rbox('shade', 0, -.44, .05, .08, .06, .22, INK, { r: .02 }); })); return { s, a, e }; });
    this.arm = [-1, 1].map(s => { const u = new THREE.Group(), l = new THREE.Group(), h = new THREE.Group(); u.add(mesh(b => limb(b, 'shade', .05, .036, .54, INK, { f: .004, s: s + 3 }))); l.add(mesh(b => { b.sph('shade', 0, 0, 0, .037, INK); limb(b, 'shade', .036, .024, .54, INK, { f: .003, s: s + 5 }); })); h.add(mesh(b => hand2(b, 'shade', INK, 1.05, s))); u.scale.setScalar(S); l.scale.setScalar(S); h.scale.setScalar(S * .62); this.g.add(u, l, h); return { s, u, l, h, at: null, k: 1, p: V3(), sh: V3() }; });
    this.near = [-1, 1].map(s => { const a = this.J(this.b, s * .23, .48, .02), e = this.J(a, 0, -.36, 0), w = this.J(e, 0, -.36, 0); a.add(mesh(b => limb(b, 'shade', .045, .034, .38, INK, { f: .003, s }))); e.add(mesh(b => limb(b, 'shade', .034, .024, .38, INK, { f: .003, s }))); w.add(mesh(b => hand2(b, 'shade', INK, 1.4, s))); a.visible = false; return { s, a, e, w }; });
    this.g.traverse(q => { q.frustumCulled = false; });
  }
  follow(dt, p, gap) {
    this.t += dt * RN.spd / 8; this.gap = gap; const S = this.K, near = clamp(1 - (gap - 1.5) / 6, 0, 1), D = S * .5 + gap * (S > 3 ? 1.15 : 1), q = this.behind(RN.s - D), ln = lerp(.34, .8, near) * clamp(S / 4, .35, 1);
    this.b.position.set(q[0], S * .92 * clamp(1 - (S - 1) / 6, 0, 1) + Math.sin(this.t * 3.4) * S * .012, q[1]); let d = q[2] + Math.PI - this.b.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.b.rotation.set(ln, this.b.rotation.y + d * (this.set ? 1 - Math.exp(-dt * 5) : 1), Math.sin(this.t * 3.4) * .05, 'YXZ'); this.set = 1; const w = this.t * (S > 3 ? 3.4 : 11);
    for (const l of this.leg) { const k = Math.sin(w + (l.s > 0 ? 0 : Math.PI)); l.a.rotation.x = -k * .9 - ln * .6; l.e.rotation.x = .3 + Math.max(0, Math.cos(w + (l.s > 0 ? 0 : Math.PI))) * 1.1; }
    this.g.updateMatrixWorld(true); const hw = this.hd.getWorldPosition(this.hv || (this.hv = V3())), dh = Math.hypot(hw.x - PL.x, hw.z - PL.z) || 1; let turn = Math.atan2(PL.x - hw.x, PL.z - hw.z) - this.b.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.hd.rotation.set(clamp(Math.atan2(hw.y - PL.eye, dh) - ln, -1.2, .7), clamp(turn, -1.2, 1.2), Math.sin(this.t * 2.1) * .12); this.hands(dt, S, D, near); this.face(); this.hr.visible = true; RN.lookA = clamp(Math.atan2(hw.y - PL.eye, dh) - .2, -.75, .95);
    this.mk = lerp(this.mk, clamp(.12 + near * .9 + .1 * Math.sin(this.t * 6), .1, 1), 1 - Math.exp(-dt * 6)); if (G.lb > .05 || gap < 3) jaw(this.jaw).set(this.mk, Math.sin(this.t * 23) * .4);
    for (let i = 0; i < 2; i++) { const a = rnd(-.45, .45) * S; R.fx.emit({ x: q[0] + Math.cos(q[2]) * a, y: rnd(-.1, .95) * S, z: q[1] - Math.sin(q[2]) * a, vx: rnd(-1, 1), vy: rnd(.2, 1.6), vz: rnd(-1, 1), l: rnd(.6, 1.3), s: S * rnd(.25, .5), gr: S * .1, c: [0, 0, 0], a: .55 }); }
  }
  behind(s) { if (s > .2) return off(s, 0); const q = off(.2, 0); return [q[0] + Math.sin(q[2]) * (.2 - s), q[1] + Math.cos(q[2]) * (.2 - s), q[2]]; }
  hands(dt, S, D, near) { // it comes along the course on its hands, one after the other, and they land beside you
    const L = S * .53, side = S > 6 ? 5 : S * .3 + .1; for (const a of this.arm) {
      const P0 = a.sh.set(a.s * -.22, .49, 0).applyMatrix4(this.b.matrixWorld), rh = Math.sqrt(Math.max(.05, (L * 1.92) ** 2 - P0.y ** 2)), lead = Math.min(rh * .85 - D + S * .1, 9); if (!a.at) { a.at = RN.s + lead - (a.s > 0 ? rh * .5 : 0); a.from = a.at; }
      const o = this.arm[a.s > 0 ? 0 : 1]; if (a.k >= 1 && o.k >= 1 && RN.s + lead - a.at > rh * .62) { a.from = a.at; a.at = RN.s + lead + rh * .3; a.k = 0; }
      if (a.k < 1) { a.k = Math.min(1, a.k + dt * lerp(5.5, 2.7, clamp(S / 12, 0, 1))); if (a.k >= 1) { const v = clamp(S / 14, .06, 1) * clamp(1.15 - (this.gap || 6) / 16, .3, 1); A.p('stomp1', v, { r: S > 3 ? .45 : 1.5, wet: .4, pan: a.s * .5 }); A.p(fam('slam', 5), v * .8, { r: S > 3 ? .5 : 1.7, wet: .5, pan: a.s * .5 }); PL.shake = Math.max(PL.shake, v * .05); if (S > 6) for (let i = 0; i < 8; i++) R.fx.emit({ x: a.p.x + rnd(-2, 2), y: .2, z: a.p.z + rnd(-2, 2), vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-3, 3), l: .7, s: .6, gr: 1, c: [0, 0, 0], a: 1 }); } }
      const e = a.k * a.k * (3 - 2 * a.k), q = this.track(lerp(a.from, a.at, e), a.s * side), T0 = a.p.set(q[0], Math.sin(e * Math.PI) * S * .2 + S * .03, q[1]), dir = T0.clone().sub(P0), d = dir.length(); if (d > L * 1.98) { dir.multiplyScalar(L * 1.98 / d); T0.copy(P0).add(dir); } const m = dir.length() / 2; dir.normalize(); const up = V3(Math.cos(q[2]) * a.s * .5, 1, -Math.sin(q[2]) * a.s * .5); up.addScaledVector(dir, -up.dot(dir)).normalize(); const E = P0.clone().addScaledVector(dir, m).addScaledVector(up, Math.sqrt(Math.max(0, L * L - m * m)));
      const DN = V3(0, -1, 0); a.u.position.copy(P0); a.u.quaternion.setFromUnitVectors(DN, E.clone().sub(P0).normalize()); a.l.position.copy(E); a.l.quaternion.setFromUnitVectors(DN, T0.clone().sub(E).normalize()); a.h.position.copy(T0); a.h.rotation.set(Math.PI / 2 - .25 + (1 - Math.abs(e * 2 - 1)) * .5, q[2] + Math.PI * 0, 0, 'YXZ');
    }
  }
  track(s, u) { if (s > .2) return off(s, u); const q = this.behind(s); return [q[0] + Math.cos(q[2]) * u, q[1] - Math.sin(q[2]) * u, q[2]]; }
  noise(v) { const big = this.K > 3; A.p(fam('rasp', 3), v * (big ? 1 : .4), { r: big ? .5 : 1.7, wet: .7 }); if (big) A.p('breath1', v, { r: .5, wet: .8 }); }
  ready() { jawsOff(); this.on = 0; this.b.scale.setScalar(1); this.b.position.set(0, 0, 0); this.b.rotation.set(0, 0, 0); this.hd.rotation.set(0, 0, 0); this.hd.position.set(0, 1.2, .26); for (const a of this.arm) a.u.visible = a.l.visible = a.h.visible = false; for (const a of this.near) a.a.visible = true; }
  scene(t, q, w) { const k = slam(t, .02, .22); for (const a of this.near) { a.a.rotation.set(-1.35 + w * .06, 0, a.s * lerp(.8, .34, k)); a.e.rotation.set(-.3, 0, a.s * -.25); a.w.rotation.x = .3 + w * .1; } this.hr.visible = true; faceCam(this.g, this.hd, 0, w * .02, w * .015 + lerp(1.1, .05, k), lerp(2.6, .5, k), w * .13 + lerp(.5, 0, k), 0); PL.roll = Math.sin(q * 12) * .07; return slam(t, .12, .2); }
}

/* ---------- where it is ---------- */
const dome = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(80, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uK: { value: 1 }, uTime: U.uTime }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec3 d; uniform float uK,uTime; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
 void main(){ vec3 e=normalize(d); vec2 p=e.xz/(abs(e.y)+.22)*1.7+uTime*.03; float c=n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08; float y=e.y; vec3 a=mix(vec3(.004,.004,.006),vec3(.15,.13,.108),smoothstep(-.36,.03,y)); a=mix(a,vec3(.012,.012,.016),smoothstep(.04,.72,y)); a*=mix(1.,.35+1.3*c,smoothstep(-.1,.16,y)*.85+.15); gl_FragColor=vec4(a*uK,1.); }` })); m.frustumCulled = false; m.renderOrder = -1; return m; };
MAPS.shade = chaseDef({
  title: 'The Shadow', get track() { return cut(hard()); }, seed: 97, float: 1, once: 1, again: .62, get up() { return RN.lookA || 0; }, wall: 'brick', floor: 'carpet', sky: 1, h: 9, hall: 999, noLamp: .01, dens: .004, amb: [.075, .07, .066], fog: .017, glow: [0, 0, 0], glowR: 1, ahead: [.8, .72, .62], snd: { wind: .6, hum: .1 }, monster: () => new Shade(),
  get v0() { return lerp(7, 12.2, hard()); }, get v1() { return lerp(7, 14, hard()); }, get bite() { return lerp(1.5, 6.7, hard()); }, get regain() { return lerp(2, .32, hard()); }, get far() { return lerp(9, 7.4, hard()); },
  fill(r, L) {
    const h = hard(), w = shSt().w; for (const p of plan()) { const q = h - .16 * (w[p.id] || 0); if (h <= 0 || q <= p.rank || p.s > L - 18 - (p.k === 'path' ? 24 : p.k === 'hand' ? 14 : 8)) continue; const n = RN.O.length; LAY[p.k](p, q); for (const e of RN.O.slice(n)) e.id = p.id; } RN.O = RN.O.filter(e => e.type !== 'none');
    const o = MAPS.shade.lamps = [], g = RN.lampAt = []; for (let s = 6, i = 0; s < L - 4; s += 15.5, i++) { if (!at(s).p.l) continue; const u = i % 2 ? 1 : -1, [x, z, y] = off(s, u * C); g.push([s, u]); o.push({ x: cellOf(x), z: cellOf(z), c: [1, .7, .42], i: .85, r: 5.2, g: i % 5 === 3 ? 1 : 0 }); } const e = off(L - 2, 0); o.push({ x: cellOf(e[0]), z: cellOf(e[1]), c: [1, .8, .5], i: 1.4, r: 7 });
  },
  scene(b) {
    const hole = (x, z) => isWall(x, z) || G.ch[cidx(x, z)] === '_'; for (let z = 0; z < G.D; z++) for (let x = 0; x < G.W; x++) if (!hole(x, z)) { for (const [dx, dz] of DIR) if (hole(x + dx, z + dz)) { const ex = mid(x) + dx * C / 2, ez = mid(z) + dz * C / 2, tx = -dz, tz = dx, h = C / 2, y = -.5 - hash(x * 3 + dx, z * 3 + dz) * .5; b.quad('planks', [[ex + tx * h, y, ez + tz * h], [ex - tx * h, y, ez - tz * h], [ex - tx * h, 0, ez - tz * h], [ex + tx * h, 0, ez + tz * h]], [dx, 0, dz], [[0, 0], [1, 0], [1, .4], [0, .4]], [.5, .4, .32]); for (let k = 0; k < 3; k++) if (hash(x + dx * 2, z + dz * 2, k) < .55) { const q = (hash(x, z, k + dx * 5 + dz * 9) - .5) * 2, l = .2 + hash(z, x, k + dx) * .55; b.box('planks', ex + tx * q + dx * l / 2, -.07 - k * .05, ez + tz * q + dz * l / 2, dx ? l : .2, .07, dx ? .2 : l, [.42, .33, .25], { ry: (hash(x, k, z) - .5) * .5 }); } } if (hash(x, z, 8) < .3) b.box('planks', mid(x), -1.4 - hash(x, z, 9) * 1.4, mid(z), .16, 2.6, .16, T.dark, { rz: (hash(x, z, 5) - .5) * .5 }); }
    for (const [s, u] of RN.lampAt) { const [x, z, y] = off(s, u * 3.32); if (hole(cellOf(x), cellOf(z))) continue; b.push(x, 0, z, y); b.cyl('steel', 0, .02, 0, .17, .19, .04, T.brass, { seg: 22 }); b.cyl('steel', 0, .85, 0, .014, .014, 1.7, T.brass); b.cyl('white', 0, 1.78, 0, .13, .24, .32, [1, .66, .34], { e: 1.5, seg: 24, open: 1 }); b.pop(); }
    const W = G.W * C, Q = G.D * C; for (let i = 0; i < 54; i++) { // the rest of the hotel, coming apart
      const x = hash(i, 1) * (W + 60) - 30, sd = hash(i, 2) < .5 ? -1 : 1, z = Q / 2 + sd * (Q / 2 + 9 + hash(i, 3) * 40), y = hash(i, 4) * 26 - 13; b.push(x, y, z, hash(i, 5) * 6, 1, (hash(i, 6) - .5) * .5); const k = 5 + hash(i, 7) * 6; if (i % 3) { const wl = hash(i, 9) < .5 ? 'red' : 'green'; b.box(wl, 0, 1.6, -2, k, 3.2, .25, [.6, .5, .5]); b.box(wl, -k / 2, 1.6 - hash(i, 10) * .8, 0, .25, 3.2 - hash(i, 10) * 1.6, 4, [.6, .5, .5]); b.box('planks', 0, -.12, 0, k, .24, 4.2, [.4, .3, .25]); for (let j = 0; j < 4; j++) b.box('planks', (j - 1.5) * k * .22, -.5 - hash(i, j) * .5, 1, .2, 1 + hash(i, j), .2, T.dark); if (hash(i, 8) < .55) b.box('white', k * .15, 1.6, -1.86, .9, 1.4, .03, [1, .62, .28], { e: 1 }); } else [P.bed, P.lounge, P.cabinet, P.sofa, P.table][i % 5](b); b.pop(); }
  },
  exit(b) { for (const q of [-1, 1]) b.box('wood', q * .98, 1.45, 0, .22, 2.9, .3, T.dark); b.box('wood', 0, 2.85, 0, 2.3, .26, .34, T.dark); b.box('white', 0, 1.38, .02, 1.75, 2.76, .03, [1, .84, .58], { e: 2.2 }); },
  begin(again) {
    const st = shSt(), S = tall(); this.dome = dome(); G.root.add(this.dome); UI.obj(`Master dying: ${st.d}`); RN.g = RN.gs = lerp(9, 8.4, hard()); const l = { 0: "That's my shadow. Why is it standing up?", 5: "It's smaller. It was bigger than that.", 10: 'It still knows where I put my feet.', 15: 'I can see the top of its head now.', 18: "I'm taller than you.", 20: 'Is that it?' }[st.d]; if (l && st.said !== st.d) { st.said = st.d; after(1.4, () => NO(l)); }
  },
  live(dt) { const m = RN.m, d = MAPS.shade.spec.dome; if (d) { d.position.set(PL.x, 0, PL.z); d.material.uniforms.uK.value = lerp(1, .4, G.danger * clamp(m ? m.K / 8 : 1, 0, 1)); } if (m && RN.on) U.uMonR.value = 6 + m.K * 1.4, U.uMon.value.set(m.b.position.x, 0, m.b.position.z); shSt().now = clamp(RN.s / RN.L, 0, 1); },
  win: () => shadeOut()
});

/* ---------- dying, and getting out ---------- */
function startShade() { startExplore0(); G.run = null; G.sh = 1; enter('shade'); }
function shadeReset() { G.un.shade = null; shSt(); }
function shadeDied() { const st = shSt(), was = st.d; st.got = Math.round((st.now || 0) * 100); if (RN.last && RN.last.id !== undefined) st.w[RN.last.id] = (st.w[RN.last.id] || 0) + 1; st.d++; st.lost = tall(was) - tall(); st.nearer = Math.round(wayOut(was) - wayOut(st.d)); }
function shadeCard(e) { const st = shSt(); $('reg').innerHTML = `<tr><th>Deaths</th><th>You got</th><th>Its height</th></tr><tr><td>${st.d}</td><td>${st.got}%</td><td>${metres(tall())}</td></tr>`; $('cb').textContent = st.d <= DEATHS ? `It lost ${metres(st.lost)}. The door is ${st.nearer} m closer.` : 'It has nothing left to lose.'; e.className = 'on'; A.p('type1', .7, { wet: .1 }); }
function shadeOut() {
  const n = shSt().d, S = metres(tall()), b = G.un.shBest, best = b === undefined || n < b; if (best) G.un.shBest = n; shadeReset(); save(); PL.lock = 1;
  fadeOut(.5, () => { UI.obj(''); UI.choice(n ? `Out after ${n} ${n > 1 ? 'deaths' : 'death'}` : 'Out without dying once', [['Go again', `It was ${S} tall. It'll be 40 m again`, () => enter('shade')], ['Main menu', best ? 'New best' : `Your best is ${b}`, () => toTitle()]]); });
}
function shadeLabel() { const st = G.un && G.un.shade, b = G.un && G.un.shBest, n = q => `${q} ${q === 1 ? 'death' : 'deaths'}`; $('shb').textContent = st && st.d ? n(st.d) + ' so far' : b !== undefined ? 'best: ' + n(b) : ''; }

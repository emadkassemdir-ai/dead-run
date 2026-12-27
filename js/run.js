// Dead Run - the chases. You are always running. Steer, jump, slide; what is behind you never stops
const RN = { on: 0 }, LANE = 2.2;
Object.assign(CAUSE, { run: ['', 'Hit two things close together and it has you.'], fell: ['', 'You fell.'] });
/* ---------- the track: a string like "E46 S12 W26" becomes corridors three cells wide ---------- */
const DV = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
function layTrack(str) {
  const segs = str.split(' ').map(s => [DV[s[0]], +s.slice(1)]), P = [[0, 0]]; for (const [d, n] of segs) { const p = P[P.length - 1]; P.push([p[0] + d[0] * n, p[1] + d[1] * n]); }
  const mx = Math.min(...P.map(p => p[0])) - 3, mz = Math.min(...P.map(p => p[1])) - 3, W = Math.max(...P.map(p => p[0])) - mx + 4, D = Math.max(...P.map(p => p[1])) - mz + 4; for (const p of P) { p[0] -= mx; p[1] -= mz; }
  const g = Array.from({ length: D }, () => Array(W).fill('#')); segs.forEach(([d, n], i) => { for (let k = 0; k <= n; k++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) g[P[i][1] + d[1] * k + b][P[i][0] + d[0] * k + a] = '.'; });
  const T = [], R0 = 3.1; let s = 0; segs.forEach(([d, n], i) => {
    const a = i ? R0 : 0, b = i < segs.length - 1 ? R0 : 0, len = n * C - a - b, x = mid(P[i][0]) + d[0] * a, z = mid(P[i][1]) + d[1] * a, yaw = Math.atan2(-d[0], -d[1]); T.push({ l: 1, s, len, x, z, d, yaw }); s += len;
    if (b) { const e = segs[i + 1][0], cr = d[0] * e[1] - d[1] * e[0], len2 = R0 * Math.PI / 2, X = mid(P[i + 1][0]) - d[0] * R0, Z = mid(P[i + 1][1]) - d[1] * R0; T.push({ s, len: len2, x: X, z: Z, d, e, yaw, cr }); s += len2; }
  }); g[P[0][1]][P[0][0]] = '@'; return { g, T, L: s, P, segs };
}
function at(s) { // a point on the centre line: where, and which way it runs
  const T = RN.T; s = clamp(s, 0, RN.L - .01); let p = T[0]; for (const q of T) if (q.s <= s) p = q; else break; const k = s - p.s; if (p.l) return { x: p.x + p.d[0] * k, z: p.z + p.d[1] * k, yaw: p.yaw, p }; const a = k / p.len * Math.PI / 2, R0 = 3.1; return { x: p.x + p.d[0] * R0 * Math.sin(a) + p.e[0] * R0 * (1 - Math.cos(a)), z: p.z + p.d[1] * R0 * Math.sin(a) + p.e[1] * R0 * (1 - Math.cos(a)), yaw: p.yaw - p.cr * a, p };
}
const off = (s, u) => { const p = at(s); return [p.x + Math.cos(p.yaw) * u, p.z - Math.sin(p.yaw) * u, p.yaw]; };

/* ---------- obstacles ----------
 low: jump it. high: slide under it. wall: go round it. gap: jump it or fall. L: which lanes, -1 0 1. side: 1 floor, -1 ceiling */
const LN = [-1, 0, 1];
function ob(type, s, L, draw, o = {}) { const e = Object.assign({ type, s, L, draw, w: 1.02, d: .35, side: 1, u: 0 }, o); RN.O.push(e); return e; }
function putStatic(b, e) { for (const l of e.L) { const [x, z, y] = off(e.s, l * LANE); if (e.side < 0) { b.push(x, H, z, y, 1, Math.PI); b.push(0, 0, 0, Math.PI); e.draw(b, l); b.pop(); } else { b.push(x, 0, z, y); e.draw(b, l); } b.pop(); } }
function putMoving(e) { const g = new THREE.Group(), i = new THREE.Group(); g.add(i); for (const l of e.dynAll ? [0] : e.L) { const m = mesh(b => e.draw(b, l), e.dbl); m.position.x = e.dynAll ? 0 : l * LANE; i.add(m); } const [x, z, y] = off(e.s, 0); g.position.set(x, e.side < 0 ? H : 0, z); g.rotation.y = y; if (e.side < 0) { i.rotation.z = Math.PI; } G.root.add(g); e.g = g; e.i = i; }
const seeded = n => { let a = n * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

/* ---------- one chase ---------- */
function chaseDef(o) {
  return Object.assign({ spec: o, run: 1, calm: 1, noGone: 1, fresh: 1, clean: 1, dens: .006, dead: .3, obj: 'Run', keepObj: 0, snd: { wind: .3 }, hall: 6 }, o, {
    map() {
      const t = layTrack(o.track), r = RN.r = seeded(o.seed || 5); Object.assign(RN, { T: t.T, L: t.L, O: [], fl: [], E: [], spec: o, holes: new Set() }); const g = t.g; t.segs.forEach(([d, n], i) => { for (let k = 3; k < n; k += o.hall || 6) { const x = t.P[i][0] + d[0] * k, z = t.P[i][1] + d[1] * k; if (g[z][x] === '.') g[z][x] = 'L'; } });
      o.fill(r, t.L); RN.O.sort((a, b) => a.s - b.s); for (const e of RN.O) if (e.type === 'gap') { const p = at(e.s); if (!p.p.l) { e.dead = 1; continue; } const d = p.p.d, cx = cellOf(p.x), cz = cellOf(p.z); e.s += (mid(cx) - p.x) * d[0] + (mid(cz) - p.z) * d[1]; e.cells = []; for (let k = 0; k < e.n; k++) for (const a of e.L) { const X = cx + d[0] * k - d[1] * a, Z = cz + d[1] * k + d[0] * a; if (g[Z] && g[Z][X] && g[Z][X] !== '#') { g[Z][X] = '_'; e.cells.push([X, Z]); } } e.s += (e.n - 1) * C / 2; e.d = e.n * C / 2 - .3; } RN.O = RN.O.filter(e => !e.dead); return g.map(q => q.join(''));
    },
    build(b) {
      for (const e of RN.O) { if (e.type === 'gap') { if (!o.float) for (const [x, z] of e.cells) for (const [dx, dz] of DIR) if (G.ch[cidx(x + dx, z + dz)] !== '_') { const cx = mid(x) + dx * C / 2, cz = mid(z) + dz * C / 2, tx = -dz, tz = dx, h = C / 2, dp = o.pit || 7; b.quad(o.pitTex || o.wall, [[cx - tx * h, -dp, cz - tz * h], [cx + tx * h, -dp, cz + tz * h], [cx + tx * h, 0, cz + tz * h], [cx - tx * h, 0, cz - tz * h]], [-dx, 0, -dz], [[0, 0], [1, 0], [1, dp / 3], [0, dp / 3]], (o.tint || [1, 1, 1]).map(v => v * .7)); } if (e.dyn) putMoving(e); else if (e.draw) putStatic(b, e); } else if (e.dyn) putMoving(e); else putStatic(b, e); }
      if (o.scene) o.scene(b); const [x, z, y] = off(RN.L - .5, 0); b.push(x, 0, z, y); if (o.exit) o.exit(b); else { for (const q of [-1, 1]) b.box('wood', q * 2.4, H / 2, -.4, 2.6, H, .3, T.dark); b.box('wood', 0, H - .3, -.4, 2.4, .7, .3, T.dark); b.box('white', 0, 1.2, -.62, 2.3, 2.5, .02, [1, .86, .62], { e: 1.5 }); } b.pop();
    },
    start(again) {
      const cp = again ? RN.cp || 0 : 0; Object.assign(RN, { on: 1, s: cp, u: 0, ut: 0, du: 0, y: 0, vy: 0, sl: 0, spd: again ? 5 : 3.5, g: 11, inv: 1, side: 1, fk: 0, fall: 0, t: 0, end: 0, jb: 0, cp, cpN: again ? RN.cpN || 0 : 0, hitN: 0, last: null, intro: again ? o.again || 0 : 1, roar: 3 }); for (const f of RN.fl) if (f.s < cp) RN.side = -RN.side; RN.fk = RN.side < 0 ? 1 : 0; hush(); PL.lock = 1; PL.auto = 1; A.chase = 1; PL.light = 1.5; document.body.classList.add('run'); RN.m = o.monster(); G.beasts = []; if (RN.m && RN.m.jaw) { jaw(RN.m.jaw); gut(RN.m.jaw); } runPlace(0);
      if (!again && !G.un.rtip) { G.un.rtip = 1; UI.toast(IN.touch || matchMedia('(pointer:coarse)').matches ? 'Drag to steer. Swipe up to jump, down to slide' : 'A and D to steer, Space to jump, S to slide', 6); } if (o.begin) o.begin(again);
    },
    tick(dt) { if (o.live) o.live(dt); }
  });
}
function runJump() { if (!RN.on || G.mode !== 'play') return; RN.jb = .2; } function runSlide() { if (!RN.on || G.mode !== 'play') return; if (RN.y > 0) { RN.vy = Math.min(RN.vy, -10); RN.sq = 1; } else if (RN.sl <= .15) { RN.sl = .8; A.p(fam('cloth', 3), .8, { r: .8 }); A.p('drag2', .5, { r: 1.5, d: .5 }); } }
function runHit(e) {
  if (RN.inv > 0) return; RN.last = e; const o = RN.spec; RN.inv = 1.05; RN.hitN++; RN.spd *= .42; RN.g -= o.bite || 4.6; RN.vy = 0; PL.shake = .22; A.p(fam('slam', 5), 1, { r: 1.1, hot: 1 }); A.p(fam('plank', 3), .8); A.gasp(); if (navigator.vibrate) try { navigator.vibrate(120); } catch (x) { } if (e.onHit) e.onHit(e); for (let i = 0; i < 10; i++) R.fx.emit({ x: PL.x + rnd(-.5, .5), y: PL.eye - rnd(.2, 1), z: PL.z + rnd(-.5, .5), vx: rnd(-1.5, 1.5), vy: rnd(0, 2), vz: rnd(-1.5, 1.5), g: -6, l: .7, s: .06, c: [.5, .42, .34], a: .7 }); A.p(fam('rasp', 3), .9, { r: .9, wet: .3 });
}
function runPlace() { // put the player and the camera on the track
  const [x, z, y] = off(RN.s, RN.u), k = RN.fk * RN.fk * (3 - 2 * RN.fk), eh = lerp(1.6, .55, RN.slk || 0) + RN.y, fe = RN.fall ? 1.6 - RN.fall * RN.fall * 7 : lerp(eh, H - eh, k); PL.x = x; PL.z = z; PL.yaw = y; PL.eye = fe; PL.pitch = RN.fall ? -RN.fall * .9 : -.05 * (1 - 2 * k) + (RN.spec.up || 0) * (G.lb || 0); PL.roll = -RN.du * .022 * (1 - 2 * k) + Math.PI * k + (RN.slk || 0) * .06;
}
function runTick(dt) {
  const o = RN.spec, k = IN.key; RN.t += dt; if (RN.fall) { RN.fall += dt; runPlace(); if (RN.fall > .85) { runOff(); G.boost = 0; kill('fell', { silent: 1 }); } return; } if (RN.end) { RN.end += dt; RN.s = Math.min(RN.L + 3, RN.s + RN.spd * dt); runPlace(); return; }
  if (RN.cp > RN.L * .92) RN.cp = 0; const inS = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + clamp(IN.s || 0, -1, 1) * (IN.touch ? 0 : 1); if (inS) RN.ut = clamp(RN.ut + inS * dt * 10 * RN.side, -2.75, 2.75);
  if (window.BOT && BOT.run) BOT.run(); const top = lerp(o.v0 || 7.6, o.v1 || 9.2, RN.s / RN.L); RN.spd = Math.min(top, RN.spd + dt * 5.5); RN.s += RN.spd * dt; const ou = RN.u; RN.u = lerp(RN.u, RN.ut, 1 - Math.exp(-dt * 11)); RN.du = lerp(RN.du, (RN.u - ou) / Math.max(dt, .001), .3); RN.inv = Math.max(0, RN.inv - dt); RN.jb -= dt;
  if (RN.jb > 0 && RN.y <= 0 && !(RN.fk > 0 && RN.fk < 1)) { RN.jb = 0; RN.vy = 5.7; RN.y = .001; RN.sl = 0; A.p(fam('cloth', 3), .6, { r: 1.1 }); A.p('gasp1', .25, { r: 1.2 }); } if (RN.y > 0) { RN.vy -= 12.8 * dt; RN.y += RN.vy * dt; if (RN.y <= 0) { RN.y = 0; RN.vy = 0; A.step(G.def.floor, true); A.p(fam('soft', 3), .7, { r: .8 }); PL.shake = Math.max(PL.shake, .03); if (RN.sq) { RN.sq = 0; runSlide(); } } } RN.sl = Math.max(0, RN.sl - dt); RN.slk = lerp(RN.slk || 0, RN.sl > 0 ? 1 : 0, 1 - Math.exp(-dt * 17));
  // gravity
  for (const f of RN.fl) if (!f.done && RN.s >= f.s) { f.done = 1; RN.side = -RN.side; RN.y = 0; RN.vy = 0; RN.sl = 0; RN.ut = RN.u; A.p('slam2', 1, { r: .5, wet: .6 }); A.p('throw1', 1, { r: .5, d: 1 }); A.gasp(); PL.shake = .1; if (o.onFlip) o.onFlip(f); } { const w = RN.side < 0 ? 1 : 0; if (RN.fk !== w) { const p = RN.fk; RN.fk = w ? Math.min(1, RN.fk + dt * 2.1) : Math.max(0, RN.fk - dt * 2.1); RN.inv = Math.max(RN.inv, .2); if (RN.fk === w) { PL.shake = .09; A.p(fam('soft', 3), 1, { r: .6 }); } } }
  for (const e of RN.O) { const ds = e.s - RN.s; if (ds > 60) break; if (e.tick && ds > -30) e.tick(e, dt, ds); if (ds < -e.d - 1 || ds > e.d + .3 || e.off || e.side !== RN.side) continue; const ty = e.type; if (ty === 'gap') { if (Math.abs(ds) < e.d && RN.y <= .03 && !e.safe && (e.L.length > 2 || overHole(e))) { RN.fall = .01; RN.last = e; A.yell('shriek1', .5); A.cutAll(); return; } continue; } if (Math.abs(ds) > e.d) continue; let in1 = false; for (const l of e.L) if (Math.abs(RN.u - (l * LANE + e.u)) < e.w + .12) in1 = true; if (!in1) continue; if (ty === 'low' ? RN.y < (e.h || .5) : ty === 'high' ? RN.slk < .55 : true) runHit(e); }
  RN.g = Math.min(o.far || 8.6, RN.g + dt * (RN.inv > 0 ? 0 : o.regain || .48)); RN.gs = lerp(RN.gs ?? RN.g, RN.g, 1 - Math.exp(-dt * 5)); runPlace(); PL.noise = RN.spd; PL.vx = PL.vz = 0; if (RN.y <= 0 && RN.sl <= 0) { const b = PL.bob; PL.bob += RN.spd * dt * 1.28; if (Math.floor(b / Math.PI) !== Math.floor(PL.bob / Math.PI)) A.step(G.def.floor, true); }
  if (RN.intro > 0) { RN.intro -= dt * .55; G.lookBack = RN.intro > .12 ? 1 : 0; if (RN.intro <= .12) { G.lookBack = 0; RN.intro = 0; } }
  const p = off(Math.max(.2, RN.s - RN.gs), RN.u * .5); if (RN.m) { RN.m.follow(dt, p, RN.gs); RN.roar -= dt; if (RN.roar < 0) { RN.roar = rnd(2.4, 5); if (RN.m.noise) RN.m.noise(clamp(1.1 - RN.gs / 14, .3, 1)); } } const cl = clamp(1 - (RN.gs - 1.5) / 7, 0, 1); G.danger = cl; PL.shake = Math.max(PL.shake, cl > .55 ? (cl - .5) * .05 : 0); G.ai = 'off'; const gl = o.glow || [.9, .16, .05]; { const q = off(Math.max(.2, RN.s - RN.gs + 1.6), 0); U.uDP.value.set(q[0], 1.7, q[1]); U.uDC.value.setRGB(gl[0], gl[1], gl[2]); U.uDR.value = o.glowR || 8; }
  { const q = off(RN.s + 8.5, RN.u * .4), w = o.ahead || [.5, .46, .4]; U.uEP.value.set(q[0], RN.fk > .5 ? H - 2 : 2, q[1]); U.uEC.value.setRGB(w[0], w[1], w[2]); U.uER.value = 13; }
  if (RN.g <= 1.1) { const m = RN.m; runOff(); PL.roll = 0; PL.eye = 1.6; G.lookBack = 0; if (m && m.ready) m.ready(); kill('run', m && m.jaw ? { mon: m } : {}); return; }
  if (!o.once) for (const c of [.26, .52, .76]) if (RN.s > RN.L * c && RN.cpN < c) { RN.cpN = c; RN.cp = RN.L * c; if (RN.spec.safe) RN.cp = RN.spec.safe(RN.cp); }
  if (RN.s > RN.L - 1.2) { RN.end = .01; runOff(1); RN.cp = 0; RN.cpN = 0; A.bang(1); A.p('slam1', 1, { r: .7, hot: 1 }); A.chase = 0; G.lookBack = 0; if (RN.m) RN.m.g.visible = false; M.hide(); if (o.win) o.win(); else if (G.ex) toRoom('wing'); else goto(o.next, { t: .25 }); }
}
const overHole = e => [-.2, .2].every(q => { const u = RN.u + q; return e.L.includes(u > C / 2 ? 1 : u < -C / 2 ? -1 : 0); });
function runOff(keep) { RN.on = 0; document.body.classList.remove('run'); U.uDR.value = U.uER.value = 0; }
/* ---------- touch and keys ---------- */
{ const F = new Map(); addEventListener('pointerdown', e => { if (!RN.on || G.mode !== 'play' || e.target.closest && e.target.closest('button')) return; F.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, t: e.timeStamp }); });
  addEventListener('pointermove', e => { const f = F.get(e.pointerId); if (!f || !RN.on) return; const dx = e.clientX - f.x, dy = e.clientY - f.oy, w = Math.min(innerWidth, 520), sx = Math.abs(e.clientX - f.ox), k = 9.5 * (G.set.sens || 1) / w; if (Math.abs(dy) > 30 && Math.abs(dy) > sx * 1.15 && f.k !== Math.sign(dy)) { f.k = Math.sign(dy); dy < 0 ? runJump() : runSlide(); f.oy = e.clientY; f.ox = e.clientX; f.t = e.timeStamp; } if (Math.abs(e.clientY - f.y) > 60) { f.oy = f.oy; } RN.ut = clamp(RN.ut + dx * k * RN.side, -2.75, 2.75); f.x = e.clientX; if (e.timeStamp - f.t > 320) { f.k = 0; f.t = e.timeStamp; f.oy = e.clientY; f.ox = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => F.delete(e.pointerId));
  addEventListener('keydown', e => { if (!RN.on || e.repeat || G.mode !== 'play') return; if (['KeyW', 'ArrowUp', 'Space'].includes(e.code)) { e.preventDefault(); runJump(); } if (['KeyS', 'ArrowDown', 'ShiftLeft', 'ControlLeft'].includes(e.code)) { e.preventDefault(); runSlide(); } }); }

// Dead Run - world, player, the Concierge's behaviour, interface
const $ = i => document.getElementById(i);
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SIZ = { pile: [.5, 1.2], bags: [.5, 1.2], bed: [.78, 1.05], stand: [.28, .24], chair: [.22, .29], lounge: [.41, .49], bench: [.6, .25], cabinet: [.9, .27], side: [.28, .23], sofa: [1, .45], plant: [.32, .34], counter: [1.2, .55], table: [.46, .46], desk: [.87, .32], shelf: [.88, .27], linen: [.74, .25], washer: [.58, .48], cart: [.48, .33], crate: [.5, .5], pipes: [.68, .2], boiler: [1.05, 1.05], suitcase: [.34, .14], phone: [.26, .26], tape: [.42, .27], gen: [.64, .42], coats: [1.05, .3], piano: [.88, .42], drum: [.36, .36], guest: [.38, .32], mirror: [.6, .08] };
const LAMPC = { warm: [1, .72, .44], red: [1, .07, .035], cold: [.7, .86, 1], green: [.42, .8, .42], pink: [1, .45, .4] };
const G = {
  mode: 'title', map: null, def: null, ents: [], time: 0, tl: [], inv: new Set(), flags: {}, done: {}, heat: {}, learned: {}, deaths: 0, tries: {}, reached: 1, knobAt: null, lookBack: 0,
  set: { sens: 1, bri: 1, vol: .9, calm: false }, turns: { l: 0, r: 0 }, played: 0
};
const PL = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0, eye: 1.6, noise: 0, lock: 0, still: 0, shake: 0, light: 1 };
const IN = { f: 0, s: 0, run: false, key: {}, touch: false };
let M, M2, KNOBM;

/* ---------- save ---------- */
const SAVE = 'deadrun-save-1';
function save() { try { localStorage.setItem(SAVE, JSON.stringify(snap())); } catch (e) { } }
function snap() { if (G.ex) return Object.assign({}, G.story, { un: G.un, set: G.set }); return { v: 2, un: G.un, map: G.map, inv: [...G.inv], flags: G.flags, done: G.done, deaths: G.deaths, tries: G.tries, learned: G.learned, reached: G.reached, set: G.set, played: G.played }; }
function restore(d) { if (!d) return; G.inv = new Set(d.inv || []); for (const k of ['flags', 'done', 'tries', 'learned']) G[k] = d[k] || {}; G.deaths = d.deaths || 0; G.reached = d.reached || 1; if (d.v !== 2) G.reached = ORDER.indexOf(OLD0[G.reached - 1]) + 1 || 1; G.played = d.played || 0; Object.assign(G.set, d.set || {}); G.savedMap = d.map; G.un = Object.assign({ souv: {} }, d.un); if (G.reached > 3) G.un.stairs = 1; }

/* ---------- world ---------- */
const cidx = (x, z) => z * G.W + x;
const cellOf = v => Math.floor(v / C), mid = c => (c + .5) * C;
const isWall = (x, z) => x < 0 || z < 0 || x >= G.W || z >= G.D || G.wall[cidx(x, z)] === 1;
function solidCell(x, z) { if (isWall(x, z)) return true; const e = G.at[cidx(x, z)]; return !!(e && e.solid && !e.soft); }
function sight(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .4); for (let i = 1; i < n; i++) { const t = i / n, x = cellOf(lerp(ax, bx, t)), z = cellOf(lerp(az, bz, t)); if (isWall(x, z)) return false; const e = G.at[cidx(x, z)]; if (e && e.solid && (e.t === 'door' || e.t === 'mark')) return false; if (e && e.veil && i > 1 && i < n - 1) return false; } return true; }
const monsterSolid = (x, z) => { if (isWall(x, z)) return true; const e = G.at[cidx(x, z)]; return !!(e && e.solid && !e.soft && !(e.t === 'door' && !e.key && !e.flag && !e.code && !e.shutFast)); };
function path(ax, az, bx, bz, avoid, mon) {
  if (ax === bx && az === bz) return []; const W = G.W, prev = new Int32Array(W * G.D).fill(-1), q = [az * W + ax]; prev[q[0]] = q[0]; const goal = bz * W + bx;
  for (let h = 0; h < q.length; h++) { const c = q[h], x = c % W, z = (c / W) | 0; for (const [dx, dz] of DIR) { const nx = x + dx, nz = z + dz, n = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= G.D || prev[n] >= 0) continue; if (n !== goal && ((mon ? monsterSolid(nx, nz) : solidCell(nx, nz)) || (avoid && avoid(nx, nz)))) continue; if (n === goal && isWall(nx, nz)) continue; prev[n] = c; if (n === goal) { const o = []; for (let k = n; k !== q[0]; k = prev[k]) o.unshift([k % W, (k / W) | 0]); return o; } q.push(n); } }
  return null;
}
Builder.prototype.quad = function (tex, p, n, uv, tint = [1, 1, 1]) { const b = this.b[tex] || (this.b[tex] = { tex, p: [], n: [], u: [], t: [], i: [] }), s = b.p.length / 3; p.forEach((v, i) => { b.p.push(...v); b.n.push(...n); b.u.push(...uv[i]); b.t.push(...tint, 0); }); b.i.push(s, s + 1, s + 2, s, s + 2, s + 3); };
const hash = (x, z, k = 0) => { const q = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); };
function wallQuad(b, tex, x, z, dx, dz, off = 0, tint) { // face on the edge of cell (x,z) toward (dx,dz), looking back into the cell
  const cx = mid(x) + dx * (C / 2 - off), cz = mid(z) + dz * (C / 2 - off), tx = -dz, tz = dx, h = C / 2, u0 = (dx ? z : x) % 4;
  b.quad(tex, [[cx - tx * h, 0, cz - tz * h], [cx + tx * h, 0, cz + tz * h], [cx + tx * h, H, cz + tz * h], [cx - tx * h, H, cz - tz * h]], [-dx, 0, -dz], (o => [[o, 0], [o + 1, 0], [o + 1, 1], [o, 1]])(u0 + (hash(x + dx * 3, z + dz * 3, 5) < .5 && !['panel', 'metal'].includes(tex) ? .5 : 0)), tint);
}
function dispose(o) { o.traverse(m => m.geometry && m.geometry.dispose()); }
function loadMap(name, opt = {}) {
  const def = G.ex && G.ex.orig === name ? exploreDef(name) : MAPS[name]; H = def.h || 3; G.beasts = []; G.sq = 0; PL.fy = 0; R.mirY = def.water || 0; for (const q of U.uRip.value) q.z = -99; if (G.root) { R.scene.remove(G.root); dispose(G.root); } Tex.serial++;
  const again = G.map === name && !opt.fresh; Object.assign(G, { map: name, def, ents: [], ints: [], tl: [], root: new THREE.Group(), knobAt: null, hide: null, help: null, chase: false, trail: [], gates: [], spawns: [], trig: [], marksT: 0, ai: 'off', aiT: 0, path: null, lost: 0, stuck: 0, script: null, power: 1, reveal: 0, upd: null, onUse: null, forceLook: null, danger: 0, sleepers: [], ambush: null, freeze: false });
  R.scene.add(G.root); if (!again) G.done[name] = def.fresh ? [] : (G.done[name] || []);
  if (def.fresh) { G.done[name] = []; for (const f of def.reset || []) delete G.flags[f]; for (const f of def.drop || []) G.inv.delete(f); }
  const rows = typeof def.map === 'function' ? def.map() : def.map; G.D = rows.length; G.W = Math.max(...rows.map(r => r.length)); G.wall = new Uint8Array(G.W * G.D); G.at = new Array(G.W * G.D).fill(null); G.ch = []; G.wfix = new Set();
  const spec = [], leg = Object.assign({}, COMMON, def.leg);
  for (let z = 0; z < G.D; z++) for (let x = 0; x < G.W; x++) {
    const ch = rows[z][x] || ' '; G.ch.push(ch); let s = '#% '.includes(ch) ? null : leg[ch]; if (typeof s === 'function') s = s(x, z);
    if ('#% '.includes(ch) || (s && s.wall)) G.wall[cidx(x, z)] = 1; if (s && s.t) spec.push([s, x, z, ch]);
  }
  if (def.pre) def.pre(again);
  const lamps = [], sb = new Builder(), fl = new Builder(); G.sb = sb; G.fl = fl; const tl = def.tint || [1, 1, 1];
  const learned = G.ex ? [] : G.learned[name] || [];
  for (const [s, x, z, ch] of spec) makeEnt(Object.assign({}, s), x, z, ch, lamps, learned);
  for (const f of def.lamps || []) lamps.push(f);
  for (let z = 0; z < G.D; z++) for (let x = 0; x < G.W; x++) {
    if (isWall(x, z)) continue; const ch = G.ch[cidx(x, z)], X = x * C, Z = z * C, fo = def.flip, ft = ch === ',' || def.zoneB && def.zoneB(x, z) ? def.floorB || def.floor : def.floor, ct = def.ceil || 'plaster';
    if (ch !== '_') sb.quad((fo ? ct : POLISH.includes(ft) ? 'F:' + ft : ft), [[X, 0, Z + C], [X + C, 0, Z + C], [X + C, 0, Z], [X, 0, Z]], [0, 1, 0], [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]].map(u => [u[0] * .9, u[1] * .9]), tl);
    if (!def.sky) sb.quad(fo ? ft : ct, [[X, H, Z], [X + C, H, Z], [X + C, H, Z + C], [X, H, Z + C]], [0, -1, 0], [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]].map(u => [u[0] * .5, u[1] * .5]), tl);
    if (!def.sky) for (const [dx, dz] of DIR) if (isWall(x + dx, z + dz)) { const nc = (rows[z + dz] || '')[x + dx]; const wt = nc === '%' ? def.wallB || def.wall : def.wall; wallQuad(sb, wt, x, z, dx, dz, 0, tl); joinery(sb, wt, x, z, dx, dz, G.wfix.has(cidx(x + dx, z + dz)), fo); }
  }
  if (def.build) def.build(sb);
  dress(sb, def, rows);
  G.root.add(sb.build()); G.lamps = lamps.map(l => ({ x: mid(l.x), z: mid(l.z), c: l.c, g: l.g || 0, i: l.i || 1 })); R.refl = !!def.water || !def.flip && [def.floor, def.floorB].some(f => POLISH.includes(f)); Tex.sweep(); G.flm = fl.build(); G.root.add(G.flm);
  const bl = bakeLights(G.W, G.D, (x, z) => { if (isWall(x, z)) return true; const e = G.at[cidx(x, z)]; return !!(e && e.solid && (e.t === 'door' || e.t === 'mark')); }, lamps);
  if (U.tL0.value) { U.tL0.value.dispose(); U.tL1.value.dispose(); } U.tL0.value = bl[0]; U.tL1.value = bl[1]; U.uSize.value.set(G.W * C, G.D * C);
  const am = def.amb || [.02, .018, .022]; U.uAmb.value.setRGB(...am); U.uG0.value = 1; U.uG1.value = 1; U.uBr.value = def.breathe || 0; U.uDR.value = U.uER.value = 0; U.uFogD.value = def.fog || .045; U.uFog.value.setRGB(...(def.fogC || [.008, .006, .008])); R.scene.background.setRGB(0, 0, 0); R.hu.uDens.value = def.dens || .011; R.pu.uHeat.value = def.heat || 0; R.pu.uRed.value = 0;
  document.body.classList.remove('run'); RN.on = RN.end = RN.fall = 0; if (!def.run) RN.cp = RN.cpN = 0; G.lookBack = 0; M.hide(); M2.hide(); M.tilt = 0; M.scarf.visible = M2.scarf.visible = G.deaths > 1; M.held.visible = !!G.flags.hisKnob; A.chase = 0;
  PL.vx = PL.vz = 0; PL.lock = 0; PL.auto = 0; PL.slow = 1; PL.hid = false; PL.hitx = 0; G.cd = 0; G.lb = 0; G.done14 = 0; G.hesi = 0; G.scare = 0; G.stalk = 0; G.ringing = 0; G.cry = 0; G.crS = 0; G.fpT = 0; G.pcT = 0; G.leave = 0; G.lk = null; G.pt = null; G.waitT = 0; G.rn = 0; G.stT = 0; G.fig = null; G.keepM2 = 0; G.tOut = 0; G.lampK = 1; G.dT = rnd(8, 15); G.tpT = rnd(8, 16); G.unseen = 0; G.nk = 0; G.danger = 0; G.doorT = 0; M2.crawl = M2.up = false; G.eye = def.eye || 1.6; PL.eye = G.eye; PL.eye = 1.6; PL.pitch = 0; PL.light = def.dark ? 0 : 1; PL.roll = 0; A.amb(def.snd || { wind: .12, hum: .1 }); G.quietT = 0; for (const p of R.fx.d) p.l = 0;
  if (G.start) { PL.x = mid(G.start.x); PL.z = mid(G.start.z); PL.yaw = def.face || 0; }
  UI.obj(def.obj || ''); UI.inv(); $('unseen').className = ''; UI.timer(null); $('slats').className = ''; UI.prompt(null);
  $('torch').hidden = !def.torch; if (def.water) { const b = new Builder(); b.quad('F:water', [[0, def.water, G.D * C], [G.W * C, def.water, G.D * C], [G.W * C, def.water, 0], [0, def.water, 0]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); G.root.add(b.build()); }
  scatter(name); if (def.start) def.start(again || opt.retry); if (name !== 'title') { jaw('man'); gut('man'); for (const b of G.beasts) { jaw(b.jaw); gut(b.jaw); } }
}
const POLISH = ['marble', 'stone', 'tile', 'concretef', 'metal', 'floorwood'];
function joinery(b, w, x, z, dx, dz, fixed, flip) { // skirting, dado rail and cornice, so walls meet floors like real rooms
  const cx = mid(x) + dx * C / 2, cz = mid(z) + dz * C / 2, bar = (tx, y, h, d, t) => b.box(tx, cx - dx * d / 2, flip ? H - y : y, cz - dz * d / 2, dx ? d : C, h, dx ? C : d, t);
  if (['red', 'green', 'gold', 'pale'].includes(w)) { const t = w === 'pale' ? [.42, .38, .32] : [.1, .055, .034]; bar('wood', H - .05, .1, .1, t); bar('wood', H - .13, .06, .055, t); if (!fixed) { bar('wood', .09, .18, .035, t); bar('wood', .195, .03, .022, t); bar('wood', .995, .055, .045, t); } }
  else if (w === 'panel') { bar('wood', H - .06, .12, .12, [.12, .07, .045]); bar('steel', H - .135, .012, .06, [.6, .4, .18]); if (!fixed) bar('stone', .1, .2, .03, [.12, .11, .1]); }
  else if (['concrete', 'brick', 'tileW'].includes(w) && (dz === -1 || dx === -1)) { for (const [y, r, t] of [[2.72, .05, [.42, .42, .4]], [2.56, .032, [.55, .3, .16]]]) b.cyl('steel', cx - dx * .1, y, cz - dz * .1, r, r, C, t, { rx: dx ? Math.PI / 2 : 0, rz: dx ? 0 : Math.PI / 2, seg: 10 }); b.box('steel', cx - dx * .05, 2.64, cz - dz * .05, dx ? .1 : .05, .3, dx ? .05 : .1, [.3, .3, .3]); }
}
function decalWall(b, k, x, z, dx, dz, u, y, w, h, t = [1, 1, 1], rz = 0) { b.plane(k, mid(x) + dx * (C / 2 - .012) - dz * u, y, mid(z) + dz * (C / 2 - .012) + dx * u, w, h, t, { ry: Math.atan2(-dx, -dz), rz }); }
function dress(b, D, rows) { // years of neglect: damp, cracks, fallen plaster, trailing wire, luggage left behind
  if (D.clean) return; const hotel = ['red', 'green', 'gold', 'pale', 'panel'].includes(D.wall), low = H < 2, wreck = D.wreck ?? 1;
  for (let z = 0; z < G.D; z++) for (let x = 0; x < G.W; x++) {
    if (isWall(x, z) || G.ch[cidx(x, z)] === '_') continue; const e = G.at[cidx(x, z)], q = k => hash(x, z, k), X = mid(x), Z = mid(z), free = !e || e.t === 'custom' && !e.solid, W = DIR.filter(([a, c]) => isWall(x + a, z + c) && !G.wfix.has(cidx(x + a, z + c)));
    if (D.flip) continue;
    for (const [i, [dx, dz]] of W.entries()) { const r = q(20 + i), u = (q(30 + i) - .5) * 1.2; decalWall(b, 'd_dirt', x, z, dx, dz, 0, low ? .3 : .55, C, low ? .6 : 1.1, [1, 1, 1]); if (low) continue; if (r < .16) decalWall(b, 'd_mould', x, z, dx, dz, u, 2.2 + q(40) * .5, 1.7, 1.7); else if (r < .34) decalWall(b, 'd_leak', x, z, dx, dz, u, 2.02, 1.3, 1.9); else if (r < .44) decalWall(b, 'd_crack', x, z, dx, dz, u, 1.7, 1.9, 1.9, [1, 1, 1], q(41) * 6); else if (r < .50 * wreck) decalWall(b, 'd_hole', x, z, dx, dz, u * .7, 1.5 + q(42) * .7, .9 + q(43) * .7, .8 + q(44) * .6, [1, 1, 1]); else if (r > .955) decalWall(b, 'd_hand', x, z, dx, dz, u, 1.35, .85, .95); else if (r > .91) decalWall(b, 'd_claw', x, z, dx, dz, u, 1.3, .8, 1.2, [1, 1, 1], (q(45) - .5) * .9); }
    const fl = (k, w, t = [1, 1, 1], y = .012) => b.geo(k, Builder.gc['df' + w] || (Builder.gc['df' + w] = new THREE.PlaneGeometry(w, w)), X + (q(1) - .5) * 1.4, y, Z + (q(2) - .5) * 1.4, t, { rx: -Math.PI / 2, ry: q(3) * 6 }), cl = (k, w) => b.geo(k, Builder.gc['df' + w] || (Builder.gc['df' + w] = new THREE.PlaneGeometry(w, w)), X + (q(4) - .5), H - .012, Z + (q(5) - .5), [1, 1, 1], { rx: Math.PI / 2, ry: q(6) * 6 });
    if (q(7) < .3) fl('d_stain', 2); if (q(8) < .24) cl('d_mould', 2.3); else if (q(8) < .38) cl('d_stain', 2);
    if (low) continue; const hole = q(9) < .1 * wreck; if (hole) { cl('d_hole', 1.7); fl('d_rubble', 2.2); const n = 7 + q(10) * 8 | 0; for (let i = 0; i < n; i++) rubble(b, 'plaster', X + (q(50 + i) - .5) * 1.9, .02, Z + (q(70 + i) - .5) * 1.9, .03 + q(90 + i) ** 3 * .16, [.62, .58, .52], i + x); if (hotel) for (let i = 0; i < 2; i++) cable(b, X + (q(11 + i) - .5) * .6, H, Z + (q(13 + i) - .5) * .6, X + (q(15 + i) - .5) * 1.2, H - .5 - q(17 + i) * .75, Z + (q(19 + i) - .5) * 1.2, .06); }
    else if (q(9) > .72) for (let i = 0; i < 4; i++) rubble(b, 'plaster', X + (q(50 + i) - .5) * 2, .01, Z + (q(70 + i) - .5) * 2, .015 + q(90 + i) * .035, [.5, .47, .42], i + z);
    if (q(12) < .16) for (let i = 0; i < 3; i++) b.box('white', X + (q(60 + i) - .5) * 1.8, .008 + i * .003, Z + (q(80 + i) - .5) * 1.8, .21, .002, .29, [.55, .52, .45], { ry: q(61 + i) * 6 });
    if (free && W.length && D.floor !== 'metal') { const [dx, dz] = W[q(21) * W.length | 0], px = X + dx * .92, pz = Z + dz * .92, r = q(22), ry = q(23) * 6; if (r < .045) b.model('chair', px - dx * .2, .24, pz - dz * .2, 1, { ry, rx: Math.PI / 2 }); else if (r < .08 && hotel) { b.push(px, 0, pz, ry); P.suitcase(b, [T.dark, T.char, T.ox][x % 3]); b.pop(); } else if (r < .11 && hotel) { b.push(px, .11, pz, ry, 1, Math.PI / 2); P.suitcase(b, [T.char, T.dark][z % 2]); b.pop(); } else if (r < .16 && hotel) b.model('frame', px + dx * .1, .02, pz + dz * .1, 1.2, { ry: Math.atan2(-dx, -dz), rx: -.22, tint: [.09, .065, .05] }); else if (r < .2) for (let i = 0; i < 3; i++) b.box('planks', px + (q(24 + i) - .5) * .5, .03 + i * .04, pz + (q(27 + i) - .5) * .5, 1.1, .025, .1, [.5, .42, .34], { ry: ry + i * .7, rz: i * .05 }); }
    // portals break long corridors into short, dark sections
    if (hotel && !e) for (const [ax, side] of [[1, 0], [0, 1]]) if ((ax ? x : z) % 4 === 2) { const A = ax ? [0, 1] : [1, 0]; if (isWall(x + A[0], z + A[1]) && isWall(x - A[0], z - A[1]) && !isWall(x + (ax ? 1 : 0), z + (ax ? 0 : 1)) && !isWall(x - (ax ? 1 : 0), z - (ax ? 0 : 1)) && !G.wfix.has(cidx(x + A[0], z + A[1])) && !G.wfix.has(cidx(x - A[0], z - A[1]))) { const t = [.1, .06, .042]; for (const q2 of [-1, 1]) { const px = X + A[0] * q2 * (C / 2 - .14), pz = Z + A[1] * q2 * (C / 2 - .14); b.box('wood', px, H / 2, pz, ax ? .34 : .28, H, ax ? .28 : .34, t); b.box('wood', px - A[0] * q2 * .02, .12, pz - A[1] * q2 * .02, ax ? .4 : .32, .24, ax ? .32 : .4, t); } b.box('wood', X, H - .17, Z, ax ? .34 : C, .34, ax ? C : .34, t); } }
  }
}
function autoFace(x, z) { for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (isWall(x + dx, z + dz)) return [dx, dz]; return [0, -1]; }
function openFace(x, z) { for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!isWall(x + dx, z + dz)) return [dx, dz]; return [0, 1]; }
function makeEnt(e, x, z, ch, lamps, learned) {
  e.x = x; e.z = z; e.ch = ch; e.px = mid(x); e.pz = mid(z); e.id = x + ',' + z; const D = G.def, was = (G.done[G.map] || []).includes(e.id), sb = G.sb;
  const add = (g, y = 0, ry = 0, ox = 0, oz = 0) => { g.position.set(e.px + ox, y, e.pz + oz); g.rotation.y = ry; G.root.add(g); e.g = g; return g; };
  if (e.wall) G.wfix.add(cidx(x, z)); if (e.wall) { const f = e.fc = openFace(x, z); e.px += f[0] * C * .5; e.pz += f[1] * C * .5; e.ry = Math.atan2(f[0], f[1]); }
  switch (e.t) {
    case 'start': G.start = e; return;
    case 'lamp': { if (D.noLamp) { lamps.push({ x, z, c: LAMPC[D.lampC || 'warm'], g: 0, r: 5, i: D.noLamp }); return; } if (!e.keep && !D.bright) { const q = Math.random(); if (q < (D.dead ?? .5)) e.off1 = 1; else if (q < (D.dead ?? .5) + .3) e.g1 = 1; e.i = (e.i || 1) * rnd(.45, .8); } const g = e.g1 ? 1 : 0, c = LAMPC[e.c || D.lampC || 'warm']; if (!e.off1) lamps.push({ x, z, c, g, r: e.r || 4.2, i: e.i || 1 }); const b = g && !e.off1 ? G.fl : sb, ec = e.off1 ? T.black : c.map(v => v * .8); if (D.flip) { b.push(e.px, 0, e.pz); P.stand(b); b.pop(); } else if (D.fix === 'tube') { b.box('metal', e.px, H - .05, e.pz, 1.3, .07, .22, T.steel); b.box('white', e.px, H - .1, e.pz, 1.2, .05, .1, ec, { e: 2 }); } else if (D.fix === 'cage') { b.model('lamp', e.px, H - .72, e.pz, .53); b.sph('white', e.px, H - .66, e.pz, .075, ec, { e: 1.6 }); } else { b.cyl('steel', e.px, H - .025, e.pz, .27, .27, .05, T.brass, { seg: 36 }); b.cyl('white', e.px, H - .055, e.pz, .235, .235, .02, ec, { seg: 36, e: 1 }); } return; }
    case 'chand': lamps.push({ x, z, c: LAMPC.warm, g: 1, r: 6.5, i: D.bright ? 1.2 : .4 }); sb.push(e.px, 0, e.pz); P.chandelier(sb); sb.pop(); return;
    case 'gate': { G.gates.push(e); e.shut = learned.includes(ch); if (!e.shut) { lamps.push({ x, z, c: LAMPC[D.lampC || 'warm'], g: 0, r: 3.6, i: .8 }); sb.cyl('steel', e.px, H - .025, e.pz, .27, .27, .05, T.brass, { seg: 36 }); sb.cyl('white', e.px, H - .055, e.pz, .235, .235, .02, LAMPC[D.lampC || 'warm'], { seg: 36, e: 1 }); } else { sb.cyl('steel', e.px, H - .025, e.pz, .27, .27, .05, T.brass, { seg: 36 }); sb.cyl('white', e.px, H - .055, e.pz, .235, .235, .02, T.black, { seg: 36 }); } return; }
    case 'spawn': G.spawns.push(e); return;
    case 'trig': G.trig.push(e); return;
    case 'prop': {
      if (was && e.once) return; const n = e.p, sz = SIZ[n] || [.4, .4]; let ry = e.ry, ox = 0, oz = 0; if (ry === undefined) { const f = autoFace(x, z), w = isWall(x + f[0], z + f[1]); ry = Math.atan2(-f[0], -f[1]); if (w && !e.mid) { ox = f[0] * (C / 2 - sz[1] - .03); oz = f[1] * (C / 2 - sz[1] - .03); } }
      e.px += ox; e.pz += oz; const q = Math.abs(Math.sin(ry)) > .7; e.hw = q ? sz[1] : sz[0]; e.hd = q ? sz[0] : sz[1]; e.ry = ry; e.solid = e.solid !== false && !D.flip; if (e.bed) e.nailed = learned.includes(e.id); if (n === 'suitcase' || n === 'drum' || n === 'cart' && e.soft) e.soft = true;
      const y = e.y || 0, draw = b => n === 'guest' ? guestGeo(b, e.v ?? (x * 7 + z * 3)) : P[n](b, e.v); if (e.use || e.dyn) { const g = mesh(draw, n === 'plant'); g.position.set(e.px, y, e.pz); g.rotation.y = ry; G.root.add(g); e.g = g; } else { if (D.flip) sb.push(e.px, H, e.pz, ry, 1, Math.PI); else sb.push(e.px, y, e.pz, ry); draw(sb); sb.pop(); }
      if (e.on) { const o = e.on; sb.push(e.px, (o.y || .78), e.pz, ry); P[o.p] && !o.item && P[o.p](sb); sb.pop(); } if (e.sleep) G.sleepers.push(e); break; }
    case 'item': { if (was || G.inv.has(e.item)) return; e.y = e.y ?? 0; if (e.on) { sb.push(e.px, 0, e.pz, 0); P[e.on](sb); sb.pop(); const s = SIZ[e.on] || [.4, .4]; e.hw = s[0]; e.hd = s[1]; e.solid = true; e.y = { side: .56, desk: .775, counter: 1.11, table: .75, crate: .9, tape: .96, shelf: 1.08 }[e.on] ?? .7; } add(mesh(P[e.p || 'key']), e.y, e.ry || .4); e.label = e.label || ('Take ' + e.name); e.use = () => { if (e.got) return; e.got = 1; e.g.visible = false; e.off = true; G.inv.add(e.item); mark(e); A.take(); UI.inv(); e.then && e.then(e); save(); }; break; }
    case 'note': { if (e.on) { sb.push(e.px, 0, e.pz, 0); P[e.on](sb); sb.pop(); const s = SIZ[e.on] || [.4, .4]; e.hw = s[0]; e.hd = s[1]; e.solid = true; e.y = { side: .56, desk: .775, counter: 1.11, table: .75, crate: .9 }[e.on] ?? .7; } add(mesh(P[e.p || 'paper']), e.y || .01); e.label = e.label || 'Read'; e.use = () => { UI.note(e.title, typeof e.text === 'function' ? e.text() : e.text, () => { mark(e); e.then && e.then(e); }); A.page(); }; break; }
    case 'door': {
      const ax = isWall(x, z - 1) && isWall(x, z + 1); e.ax = ax; e.solid = !was; const g = new THREE.Group(); const pv = new THREE.Group(); g.add(pv); const lab = e.num && numTex(e.num);
      g.add(mesh(b => { for (const s of [-1, 1]) b.box(e.steel ? 'steel' : 'wood', s * (C / 2 - .27), H / 2, 0, .54, H, .26, e.steel ? T.steel : T.dark); b.box(e.steel ? 'steel' : 'wood', 0, H - .32, 0, C, .64, .26, e.steel ? T.steel : T.dark); }));
      pv.position.x = -.66; pv.add(mesh(b => { b.push(.66, 0, 0); doorLeaf(b, e.steel, e.tint, lab, 1); b.push(0, 0, 0, Math.PI); doorLeaf(b, e.steel, e.tint, lab, -1, true); b.pop(); b.pop(); }));
      if (ax) g.rotation.y = Math.PI / 2; g.position.set(e.px, 0, e.pz); G.root.add(g); e.g = g; e.pv = pv; e.a = was ? 1 : 0; pv.rotation.y = -e.a * 1.75; e.hw = ax ? .16 : C / 2; e.hd = ax ? C / 2 : .16; e.off = was;
      e.label = e.label || (e.num ? 'Open ' + e.num : 'Open door'); e.open = () => { e.opening = true; e.solid = false; e.off = true; mark(e); A.door(.45); save(); };
      e.use = () => { if (e.opening) return; if (e.onUse && e.onUse(e)) return; if (e.key && !G.inv.has(e.key)) { A.locked(); say('Nora', e.lock || 'Locked.', 2.4); return; } if (e.flag && !G.flags[e.flag]) { A.locked(); say('Nora', e.lock || "It won't open.", 2.6); return; } if (e.code && !G.flags['code' + e.id]) { UI.pad(e.code(), () => { G.flags['code' + e.id] = 1; e.open(); e.then && e.then(e); }); return; } e.open(); e.then && e.then(e); }; break; }
    case 'mark': {
      const ax = !isWall(x - 1, z) || !isWall(x + 1, z); e.ax = ax; e.solid = true; const cl = new THREE.Group(), op = new THREE.Group(), tx = markTex();
      const faces = ax ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]; e.faces = faces;
      cl.add(mesh(b => { for (const [dx, dz] of faces) { wallQuad(b, D.wall, x + dx, z + dz, -dx, -dz, .02, D.tint); b.plane(tx, e.px + dx * (C / 2 + .05), 1.25, e.pz + dz * (C / 2 + .05), 1.36, 2.5, [1, 1, 1], { ry: Math.atan2(dx, dz), e: .0 }); } }));
      op.add(mesh(b => { for (const [dx, dz] of faces) { b.push(e.px + dx * C * .46, 0, e.pz + dz * C * .46, Math.atan2(dx, dz)); for (const s of [-1, 1]) b.box('wood', s * (C / 2 - .22), H / 2, 0, .44, H, .2, T.dark); b.box('wood', 0, H - .28, 0, C, .56, .2, T.dark); for (const s of [-1, 1]) b.box('metal', s * .74, 1.22, .09, .03, 2.44, .03, T.brass, { e: .35 }); b.box('metal', 0, 2.45, .09, 1.5, .03, .03, T.brass, { e: .35 }); b.pop(); } }));
      G.root.add(cl, op); op.visible = false; e.g = cl; e.gop = op; e.hw = e.hd = C / 2; e.label = 'Place knob';
      e.use = () => { if (G.knobAt === e) { if (cellOf(PL.x) === x && cellOf(PL.z) === z) return; if (Math.abs(PL.x - e.px) < C / 2 + .3 && Math.abs(PL.z - e.pz) < C / 2 + .3) { PL.x += Math.sign(PL.x - e.px) * (ax ? .2 : 0); PL.z += Math.sign(PL.z - e.pz) * (ax ? 0 : .2); } if (M.on && cellOf(M.x) === x && cellOf(M.z) === z) return; setKnob(null); } else if (hasKnob()) setKnob(e); }; break; }
    case 'link': { const tx = linkTex(e.sym); const f = e.fc; add(mesh(b => { b.plane(tx, 0, 1.25, .05, 1.36, 2.5, [1, 1, 1]); })); e.g.rotation.y = e.ry; const op = e.gop = mesh(b => { b.box('white', 0, 1.24, .03, 1.34, 2.46, .03, [.002, .002, .003]); for (const s of [-1, 1]) b.box('metal', s * .7, 1.24, .06, .05, 2.5, .05, T.brass, { e: .5 }); b.box('metal', 0, 2.5, .06, 1.45, .05, .05, T.brass, { e: .5 }); }); op.position.copy(e.g.position); op.rotation.y = e.ry; G.root.add(op); op.visible = false; e.label = 'Place knob'; e.use = () => linkUse(e); break; }
    case 'wallfix': { const g = add(mesh(e.draw), 0, e.ry); if (e.dyn) e.g = g; break; }
    case 'trap': { const g = new THREE.Group(), pv = new THREE.Group(); g.add(mesh(b => { b.box('metal', 0, .02, 0, 1.5, .04, 1.5, T.dark); })); pv.position.z = -.62; pv.add(mesh(b => { for (let i = 0; i < 6; i++) b.box('wood', -.52 + i * .208, .05, .62, .19, .05, 1.24, T.wood); for (const zz of [.2, 1.04]) b.box('metal', 0, .085, zz, 1.24, .03, .08, T.rust); b.tor('steel', .3, .1, .85, .07, .014, T.brass, { rx: 1.4 }); })); g.add(pv); g.position.set(e.px, 0, e.pz); G.root.add(g); e.g = g; e.pv = pv; e.nailed = learned.includes(e.id); if (e.nailed) g.add(mesh(b => { for (const r of [.6, -.6]) b.box('wood', 0, .12, 0, 1.9, .05, .22, T.cream, { ry: r }); })); e.label = 'Hide'; e.use = () => { if (e.nailed) { say('Nora', 'Nailed shut. From above.', 2); return; } enterTrap(e); }; break; }
    case 'jet': { e.draw = 1; sb.push(e.px, 0, e.pz); sb.cyl('steel', 0, 2.8, 0, .1, .1, C, T.rust, { rx: isWall(x, z - 1) ? Math.PI / 2 : 0, rz: isWall(x, z - 1) ? 0 : Math.PI / 2 }); sb.pop(); e.hw = e.hd = .7; break; }
    case 'custom': e.make && e.make(e, add, sb, was); break;
  }
  if (e.deco) e.use = null; if (e.use) G.ints.push(e); G.ents.push(e); if (!e.wall) G.at[cidx(x, z)] = e; if (e.name0) G[e.name0] = e;
}
function mark(e) { const d = G.done[G.map] || (G.done[G.map] = []); if (!d.includes(e.id)) d.push(e.id); }
function markTex() { return labelTex('mark', 256, 470, (c, w, h) => { c.strokeStyle = '#d9a441'; c.lineWidth = 7; c.setLineDash([26, 9, 12, 7]); c.strokeRect(9, 9, w - 18, h + 10); c.setLineDash([]); c.lineWidth = 4; c.beginPath(); c.arc(w - 48, h * .56, 17, 0, TAU); c.stroke(); c.fillStyle = '#d9a441'; c.beginPath(); c.arc(w - 48, h * .56, 6, 0, TAU); c.fill(); }); }
function linkTex(s) { return labelTex('link' + s, 256, 470, (c, w, h) => { c.strokeStyle = c.fillStyle = '#d9a441'; c.lineWidth = 7; c.strokeRect(9, 9, w - 18, h + 10); c.lineWidth = 6; const x = w / 2, y = h * .3; c.beginPath(); if (s === 'sun') { c.arc(x, y, 26, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.moveTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38); c.lineTo(x + Math.cos(a) * 56, y + Math.sin(a) * 56); } } else if (s === 'moon') { c.arc(x, y, 44, .6, 5.6); c.arc(x + 20, y - 4, 32, 5.2, .9, true); } else if (s === 'eye') { c.ellipse(x, y, 54, 30, 0, 0, TAU); c.moveTo(x + 13, y); c.arc(x, y, 13, 0, TAU); } else if (s === 'key') { c.arc(x, y - 28, 22, 0, TAU); c.moveTo(x, y - 6); c.lineTo(x, y + 54); c.lineTo(x + 22, y + 54); c.moveTo(x, y + 34); c.lineTo(x + 16, y + 34); } else if (s === 'bell') { c.arc(x, y, 38, Math.PI, 0); c.lineTo(x + 50, y + 26); c.lineTo(x - 50, y + 26); c.closePath(); c.moveTo(x + 8, y + 40); c.arc(x, y + 40, 8, 0, TAU); } else { c.moveTo(x, y - 48); c.lineTo(x + 46, y + 36); c.lineTo(x - 46, y + 36); c.closePath(); } c.stroke(); c.beginPath(); c.arc(w - 48, h * .56, 15, 0, TAU); c.stroke(); }); }
const hasKnob = () => G.inv.has('knob') && !G.knobAt && !G.knobLost;
function setKnob(e) {
  const o = G.knobAt; if (o && o.t === 'mark') { o.solid = true; o.g.visible = true; o.gop.visible = false; o.label = 'Place knob'; } if (o && o.t === 'link') { o.gop.visible = false; o.label = 'Place knob'; }
  G.knobAt = e; A.knob(!!e); if (e) { if (e.t === 'mark') { e.solid = false; e.g.visible = false; } e.gop.visible = true; e.label = e.t === 'link' ? 'Step through' : 'Pull knob'; } G.path = null; if (o && !e) { G.def.onPull && G.def.onPull(o); } else G.def.onPlace && G.def.onPlace(e);
}
function linkUse(e) {
  if (G.knobAt !== e) { if (hasKnob()) setKnob(e); return; }
  if (G.def.linkTo) { setKnob(null); A.door(.6); A.chase = 0; G.ai = 'off'; M.hide(); return goto(G.def.linkTo, { t: .4 }); } const to = G.ents.find(q => q.t === 'link' && q.sym === e.sym && q !== e); if (!to) return; UI.blink(); A.door(.5); A.p('cloth2', .7, { r: .6, wet: .8 });
  setKnob(null); PL.x = to.px + to.fc[0] * .8; PL.z = to.pz + to.fc[1] * .8; PL.yaw = Math.atan2(-to.fc[0], -to.fc[1]); G.def.onLink && G.def.onLink(e, to);
}

/* ---------- time, dialogue ---------- */
const after = (t, fn) => { G.tl.push({ t: G.time + t, fn }); };
let subQ = [];
function say(who, text, d) { const len = d || Math.max(1.9, text.length * .062); subQ.push({ who, text, d: len }); if (subQ.length === 1) showSub(); }
function lines(a, done) { let t = 0; for (const [w, s, d] of a) say(w, s, d); if (done) subQ.push({ fn: done }); }
function hush() { subQ = []; $('sub').className = ''; }
function showSub() { const s = subQ[0]; if (!s) { $('sub').className = ''; return; } if (s.fn) { subQ.shift(); $('sub').className = ''; s.fn(); if (subQ.length) showSub(); return; } $('subw').textContent = s.who; $('subt').textContent = s.text; $('sub').className = 'on w-' + s.who.replace(/\W/g, ''); s.end = s.d; if (s.who === 'Concierge') A.growl(.5, M.on ? panTo(M.x, M.z) : 0); else if (s.who === 'Your voice') A.p('gasp1', .35, { r: .85, wet: 1 }); }
function subTick(dt) { const s = subQ[0]; if (!s) return; if (s.end === undefined) return showSub(); s.end -= dt; if (s.end <= 0) { subQ.shift(); showSub(); } }

/* ---------- hiding ---------- */
const bedHide = { use: e => { if (e.nailed) { NO('Not that one again.'); return; } enterTrap(e); }, label: 'Hide under the bed', icon: 'hide', bed: 1 };
function enterTrap(e) {
  if (G.hide) return; const d = M.on ? Math.hypot(M.x - e.px, M.z - e.pz) : 99, seen = d < 4.6 && sight(M.x, M.z, e.px, e.pz) && (G.ai === 'chase');
  G.hide = { e, from: [PL.x, PL.z], t: 0, seen, gone: rnd(9.5, 13.5), said: 0, wh: 0 }; if (e.bed) e.g.visible = false; if (e.pv) e.pv.rotation.x = 0; e.bed ? A.p('cloth2', .8) : A.door(.4); A.p('plank2', .8, { r: .7 }); A.p('breath3', .4, { at: .5, wet: .1 }); PL.x = e.px; PL.z = e.pz; $('slats').className = e.bed ? 'on bed' : 'on'; G.trapUses = (G.trapUses || 0) + 1;
  if (!G.flags.trapTip) { G.flags.trapTip = 1; UI.toast('Stay down until it walks away', 4); } if (G.ai === 'chase') { G.ai = 'search'; G.sT = 0; } A.chase = 0;
}
function leaveTrap() { const h = G.hide; if (!h) return; G.hide = null; if (h.e.bed) { [PL.x, PL.z] = h.from; h.e.g.visible = true; } $('slats').className = ''; A.door(.4); const d = Math.hypot(M.x - PL.x, M.z - PL.z); if (M.on && d < 5.5) { G.ai = 'chase'; G.lost = 0; if (d < 2.6) kill('early'); } }
function hideTick(dt) {
  const h = G.hide, e = h.e; h.t += dt; PL.eye = lerp(PL.eye, h.e.bed ? .27 : .42, 1 - Math.exp(-dt * 9));
  if (h.seen && h.t > 1.3) return kill('seen', { trap: 1 });
  if (h.t > 14 && !h.said) { h.said = 1; for (let i = 0; i < 12; i++) R.fx.emit({ x: PL.x + rnd(-.4, .4), y: 1, z: PL.z + rnd(-.4, .4), vy: -.4, l: 1.6, s: .05, c: [.7, .6, .5], a: .8 }); A.p('plank1', .4, { r: .7, lp: 1500 }); }
  if (h.t > 20) { const n = Math.floor(h.t - 20); if (n !== h.wh) { h.wh = n; if (!h.skip || !h.skip.includes(n)) { if (!h.skip) h.skip = [2 + (Math.random() * 3 | 0), 6 + (Math.random() * 2 | 0)]; hush(); say('Concierge', String(10 - n) + '...', .85); } PL.shake = .1 + n * .02; } }
  if (h.t >= 30) { G.learnTrap(e); kill(h.e.bed ? 'bed' : 'trap', { trap: 1 }); }
}
G.learnTrap = e => { const l = G.learned[G.map] = G.learned[G.map] || []; const n = G.ents.filter(q => q.t === 'trap' || q.bed).length; if (!l.includes(e.id)) l.push(e.id); while (l.filter(q => q.includes(',')).length > Math.max(1, n - 3)) l.shift(); };

/* ---------- the Concierge's behaviour ---------- */
function relocate(minD = 5, maxD = 12) { // he opens a door of his own behind you
  const px = cellOf(PL.x), pz = cellOf(PL.z); let best = null; for (const s of G.spawns) { const p = path(s.x, s.z, px, pz, null, true); if (!p) continue; const d = p.length, sc = Math.abs(d - (minD + maxD) / 2) + (sight(s.px, s.pz, PL.x, PL.z) ? 5 : 0) + (d < minD ? 40 : 0); if (!best || sc < best.sc) best = { s, sc, d }; }
  if (!best) return false; M.at(best.s.px, best.s.pz); A.door(.8, panTo(M.x, M.z)); A.bang(.5, panTo(M.x, M.z)); G.path = null; return true;
}
function panTo(x, z) { const a = Math.atan2(-(x - PL.x), -(z - PL.z)) - PL.yaw; return clamp(-Math.sin(a), -1, 1) * .8; }
function stepTo(x, z, sp, dt) { const dx = x - M.x, dz = z - M.z, d = Math.hypot(dx, dz); if (d > .01) M.yaw = Math.atan2(dx, dz); const k = Math.min(d, sp * dt); M.x += dx / (d || 1) * k; M.z += dz / (d || 1) * k; return d - k; }
function follow(tx, tz, sp, dt) {
  const mx = cellOf(M.x), mz = cellOf(M.z); G.pT = (G.pT || 0) - dt; if (!G.path || G.pT <= 0 || G.pk !== tx + ',' + tz) { G.path = path(mx, mz, tx, tz, null, true); G.pT = .4; G.pk = tx + ',' + tz; } if (!G.path) return -1;
  const n = G.path[0]; if (n) { const e = G.at[cidx(n[0], n[1])]; if (e && e.t === 'door' && e.solid) { e.open(); A.p('creak1', .45, { r: 1, wet: .6, pan: panTo(e.px, e.pz) }); G.doorT = .8; } if (G.doorT > 0) { G.doorT -= dt; return G.path.length; } } if (!n) return stepTo(mid(tx), mid(tz), sp, dt) < .1 ? 0 : 1; if (stepTo(mid(n[0]), mid(n[1]), sp, dt) < .12) G.path.shift(); return G.path ? G.path.length : 0;
}
/* He is never where you last saw him. Out of sight he goes silent, leaves the hall, and comes back from somewhere else. */
const lit = (x, z, r = 10) => { const dx = x - PL.x, dz = z - PL.z, d = Math.hypot(dx, dz) || 1, q = PL.yaw + (G.lookBack ? Math.PI : 0); return d < r && (dx * -Math.sin(q) + dz * -Math.cos(q)) / d > .72 && sight(PL.x, PL.z, x, z); };
function torchOut(t) { G.tOut = Math.max(G.tOut || 0, t); A.buzz(); }
function around(min, max, o = {}) { // a walkable cell near the player, out of sight
  const px = cellOf(PL.x), pz = cellOf(PL.z), W = G.W, dist = new Int16Array(W * G.D).fill(-1), q = [cidx(px, pz)], out = []; dist[q[0]] = 0; const back = new Set(G.trail.slice(-26).map(([x, z]) => cidx(x, z)));
  for (let h = 0; h < q.length; h++) { const c = q[h], x = c % W, z = c / W | 0, d = dist[c]; if (d > max) break; if (d >= min && !solidCell(x, z) && !lit(mid(x), mid(z), 14) && (!o.behind || back.has(c))) out.push([x, z]); for (const [a, b] of DIR) { const n = cidx(x + a, z + b); if (x + a < 0 || z + b < 0 || x + a >= W || z + b >= G.D || dist[n] >= 0 || (o.open ? solidCell(x + a, z + b) : monsterSolid(x + a, z + b))) continue; dist[n] = d + 1; q.push(n); } } return out.length ? pick(out) : null;
}
function vanish(t) { M.hide(); G.ai = 'gone'; G.gT = t; A.chase = 0; G.path = null; if (Math.random() < .5) after(t * .4, () => G.ai === 'gone' && A.far(pick(['run', 'creak', 'drag']), rnd(-1, 1))); }
function comeBack() {
  const D = G.def, c = D.back && around(D.back[0], D.back[1], {}) || around(D.hunt || D.crawl ? 3 : 5, D.hunt || D.crawl ? 6 : 8, { behind: !D.hunt && !D.crawl, open: !D.hunt }) || around(4, 9, { open: !D.hunt }); if (!c) { G.gT = 1; return; }
  M.at(mid(c[0]), mid(c[1])); M.crawl = !!D.crawl || Math.random() < .3; M.up = M.crawl && !D.crawl && Math.random() < .55; G.lost = 0; G.quietT = rnd(1.2, 3); G.vT = 0;
  if (G.was === 'patrol') { G.ai = 'patrol'; G.pt = null; M.crawl = M.up = false; } else { G.ai = D.crawl ? 'walk' : 'chase'; after(rnd(.5, 1.4), () => { if (M.on && !G.hide) { A.neck(panTo(M.x, M.z)); A.chase = D.crawl ? 0 : 1; } }); }
}
let mstepT = 0;
function aiTick(dt) {
  const D = G.def; if (G.ai === 'gone') { U.uMon.value.set(0, -99, 0); G.gT -= dt; if (G.gT <= 0 && !PL.lock && !G.hide) comeBack(); mood(dt); return; }
  if (!M.on) { U.uMon.value.set(0, -99, 0); mood(dt); return; } const d = Math.hypot(M.x - PL.x, M.z - PL.z), seen = lit(M.x, M.z); let sp = 0, reach = 0; if (heldUp(dt, d)) { mood(dt); return; } const ox = M.x, oz = M.z; G.unseen = seen ? 0 : (G.unseen || 0) + dt;
  if (G.freeze) { M.anim(dt, 0, 0); } else {
    if (G.ai === 'chase') {
      reach = clamp(1.4 - d / 6, 0, 1); G.vT = (G.vT || 0) + dt; G.paT = (G.paT || 0) - dt; if (G.paT <= 0) { G.paT = rnd(1.2, 3.4); G.pace = pick([.92, 1, 1, 1.1]); if (Math.random() < .45) G.quietT = rnd(.8, 2.4); }
      sp = D.speed || 1.06 * (D.fast || 1) * (d > 13 ? 6.6 : d > 8.5 ? 4.9 : d < 3.4 ? 3.6 : 4.1) * (G.pace || 1) * (1 - Math.min(.14, .035 * Math.max(0, (G.tries[G.map] || 0) - 1)));
      if (d < 2.5 && sight(M.x, M.z, PL.x, PL.z)) stepTo(PL.x, PL.z, sp, dt); else { const r = follow(cellOf(PL.x), cellOf(PL.z), sp, dt); if (r < 0) { G.stuck += dt; if (Math.random() < dt * 2) A.bang(.6, panTo(M.x, M.z)); if (G.stuck > (D.reT || 1.8)) { G.stuck = 0; G.was = 'chase'; vanish(rnd(1.4, 3.4)); return; } } else G.stuck = 0; }
      if (!D.noGone && G.vT > 4 && G.unseen > 1.1 && d > 3.4 && Math.random() < dt * .4) { G.was = 'chase'; vanish(rnd(1.4, 3.6)); return; }
      if (D.hunt) { if (sight(M.x, M.z, PL.x, PL.z) && d < 12) { G.lost = 0; G.lk = [cellOf(PL.x), cellOf(PL.z)]; } else G.lost += dt; if (G.lost > 3.4) { G.ai = 'search'; G.sT = 0; A.chase = 0; } }
    } else if (G.ai === 'stalk') { // follows without a sound, just past the end of the torch
      G.kT -= dt; if (seen && d < 9) { G.lt = (G.lt || 0) + dt; if (G.lt > .3) { const r = Math.random(); G.lt = 0; if (r < .4) startChase(); else if (r < .8) { torchOut(rnd(.7, 1.5)); A.gasp(); G.was = 'patrol'; vanish(rnd(3, 7)); return; } else { G.freeze = true; after(rnd(.8, 2), () => { G.freeze = false; startChase(); }); } } }
      else if (G.nk > 0) { G.nk -= dt; if (d > 2) { follow(cellOf(PL.x), cellOf(PL.z), 3.9, dt); } if (G.nk <= 0) { G.nk = 0; if (d < 2.3) return caught(); startChase(); } }
      else { sp = G.kT < 0 ? 3.5 : d > 6.4 ? 3.6 : d < 4.6 ? 0 : 2.4; if (sp) follow(cellOf(PL.x), cellOf(PL.z), sp, dt); if (G.kT < 0 && d < 2.7) { G.nk = 1.25; A.neck(panTo(M.x, M.z)); PL.shake = .05; } }
    } else if (G.ai === 'search') {
      G.sT += dt; const t = G.hide ? [G.hide.e.x, G.hide.e.z] : G.lk || [cellOf(M.x), cellOf(M.z)]; sp = 2.6; const at = G.hide ? nearCell(t[0], t[1]) : t; const r = follow(at[0], at[1], sp, dt); if (r === 0) sp = 0; if (G.hide ? G.hide.t > G.hide.gone : G.sT > 6) { G.ai = 'patrol'; G.pt = null; G.leave = 1; } spot(d);
    } else if (G.ai === 'patrol') {
      sp = D.patrol || 2.1; G.tpT = (G.tpT ?? rnd(8, 16)) - dt; if (G.tpT <= 0) { G.tpT = rnd(8, 17); if (d > 7 && !seen && !D.stealth && !G.hide) { G.was = 'patrol'; vanish(rnd(1, 4)); return; } }
      if (!G.pt || follow(G.pt[0], G.pt[1], sp, dt) <= 0) { if (G.waitT > 0 && G.pt) { G.waitT -= dt; sp = 0; } else { G.pt = patrolCell(); G.waitT = rnd(.6, 2.4); } } spot(d);
    } else if (G.ai === 'walk') { sp = G.wsp || 1.5; if (d > .9) follow(cellOf(PL.x), cellOf(PL.z), sp, dt); if (D.crawl) { G.vT = (G.vT || 0) + dt; if (G.vT > 4.5 && d > 3.2 && !seen && Math.random() < dt * .35) { G.was = 'walk'; vanish(rnd(1.5, 4)); return; } } }
    M.anim(dt, Math.hypot(M.x - ox, M.z - oz) / Math.max(dt, .001), reach);
    if (['chase', 'walk'].includes(G.ai) && d < 1.05 && !G.hide) return caught();
    if (['patrol', 'search'].includes(G.ai) && d < 1.1 && !G.hide && !(D.stealth && PL.hid)) return kill('caught');
  }
  G.quietT = (G.quietT || 0) - dt; if (sp > .3 && G.ai !== 'stalk') { mstepT -= dt * sp; if (mstepT <= 0) { mstepT = 1.75; const los = sight(M.x, M.z, PL.x, PL.z), q = G.quietT > 0 || D.quiet && G.time < D.quiet; if (!q) M.crawl ? A.p(D.crawl ? fam('tin', 3) : fam('soft', 3), clamp(1 - d / 13, 0, 1), { r: .6, pan: panTo(M.x, M.z) * (los ? 1 : .4), wet: .7, lp: los ? 0 : 900 }) : A.mstep(clamp(1 - d / 15, 0, 1) ** 1.4, panTo(M.x, M.z) * (los ? 1 : .4), los ? 0 : 500); if (d < 3 && !q) PL.shake = Math.max(PL.shake, .04); } }
  mood(dt); const k = G.ai === 'stalk' || M.up ? -99 : 0; U.uMon.value.set(M.x, k, k ? -99 : M.z); U.uMonR.value = D.monR || 4;
}
function mood(dt) { // the heartbeat follows Nora's nerves, not his distance
  G.nv = (G.nv || 0) - dt; if (G.nv <= 0) { G.nv = rnd(4, 13); G.nT = Math.random() < .45 ? rnd(.2, .55) : 0; } const t = G.hide ? .6 : A.chase || G.ai === 'chase' ? .8 : G.nT || 0; G.danger = lerp(G.danger, t, 1 - Math.exp(-dt * .8));
}
function nearCell(x, z) { if (!monsterSolid(x, z)) return [x, z]; for (const [a, b] of DIR) if (!monsterSolid(x + a, z + b)) return [x + a, z + b]; return [x, z]; }
function spot(d) { const D = G.def; if (G.hide || (D.stealth && PL.hid)) return; const f = Math.atan2(PL.x - M.x, PL.z - M.z) - M.yaw, fr = Math.cos(f), rg = D.stealth ? (PL.noise > 3.6 ? 11 : 8) : 12; if ((fr > .25 && d < rg || d < 2.6 || (PL.noise > 3.6 && d < (D.hear || 6))) && sight(M.x, M.z, PL.x, PL.z)) { if (!D.stealth && d > 3.4 && Math.random() < .6) { G.ai = 'stalk'; G.kT = rnd(3, 9); G.nk = 0; G.lt = 0; } else startChase(); } }
function startChase() { if (G.ai === 'chase') return; G.ai = 'chase'; G.lost = 0; G.vT = 0; M.crawl = M.up = false; A.chase = 1; A.sting(); G.lk = [cellOf(PL.x), cellOf(PL.z)]; }

/* ---------- the building frightens you when he does not ---------- */
function director(dt) {
  if (G.fig) return figTick(dt); const D = G.def; if (D.calm || PL.auto || PL.lock || G.hide || ['chase', 'walk'].includes(G.ai) || G.help || PL.hid) return; G.dT = (G.dT ?? rnd(9, 16)) - dt; if (G.dT > 0) return; G.dT = rnd(5, 12);
  const big = H > 2 && !G.gates.some(g => g.shut), w = [['far', 4], ['neck', 2], ['lamps', 2], ['torch', 2]].concat(big ? [['figure', 3], ['ceiling', 2]] : []); let r = Math.random() * w.reduce((q, i) => q + i[1], 0), k = 'far'; for (const [n, v] of w) if ((r -= v) <= 0) { k = n; break; } if (k === G.lastK && k !== 'far') k = 'far'; G.lastK = k; scare(k);
}
function scare(k) {
  if (k === 'far') return A.far(pick(['slam', 'knock', 'run', 'drag', 'groan', 'creak']), rnd(-1, 1)); if (k === 'neck') { A.neck(pick([-.9, .9])); G.nT = .5; G.nv = 5; return; }
  if (k === 'lamps') { A.buzz(); A.p('lever2', .7, { wet: 1 }); G.lampK = .02; after(rnd(3, 7), () => { G.lampK = 1; A.buzz(); }); return; }
  if (k === 'torch') { torchOut(rnd(1, 2.6)); if (Math.random() < .4 && !M2.on) after(.2, () => { const f = [-Math.sin(PL.yaw), -Math.cos(PL.yaw)], x = PL.x + f[0] * 1.9, z = PL.z + f[1] * 1.9; if (!sight(PL.x, PL.z, x, z)) return; G.fig = { t: 0, face: 1, wait: G.tOut }; G.keepM2 = 1; }); return; }
  const f = [-Math.sin(PL.yaw), -Math.cos(PL.yaw)]; for (let q = k === 'ceiling' ? 6 : rnd(7, 9.5); q > 4; q -= .8) { const x = PL.x + f[0] * q, z = PL.z + f[1] * q, cx = cellOf(x), cz = cellOf(z); if (solidCell(cx, cz) || !sight(PL.x, PL.z, mid(cx), mid(cz))) continue; M2.crawl = M2.up = k === 'ceiling'; M2.at(mid(cx), mid(cz), k === 'ceiling' ? Math.atan2(f[0], f[1]) : Math.atan2(-f[0], -f[1])); G.keepM2 = 1; G.fig = { t: 0, up: k === 'ceiling', rush: Math.random() < .35, dir: f, hold: rnd(.7, 1.7) }; if (G.fig.up) A.p('soft1', .5, { r: .6 }); return; } A.far('creak', rnd(-1, 1));
}
function figTick(dt) {
  const g = G.fig, end = () => { M2.hide(); if (G.mode === 'play') { jawsOff(); U.uER.value = 0; } G.fig = null; G.keepM2 = 0; }; g.t += dt; if (['chase'].includes(G.ai)) return end();
  if (g.face) { if (g.t < g.wait - .12) return; if (!M2.on) { const f = [-Math.sin(PL.yaw), -Math.cos(PL.yaw)]; M2.at(PL.x + f[0] * 1.25, PL.z + f[1] * 1.25, Math.atan2(-f[0], -f[1])); A.scream(); PL.shake = .14; g.e = g.t; jaw('man').on(M2.head); } M2.anim(dt, 0, .8); { const k = slam(g.t, g.e, .16), w = rnd(-1, 1); jaw('man').set(k, w * k); PL.pitch = lerp(PL.pitch, 0, .4); arms(M2, .1 + k * .3, w); faceCam(M2.g, M2.head, .19, w * .015, w * .012, lerp(1.5, .62, k), w * .1); U.uEP.value.set(PL.x, PL.eye - .25, PL.z); U.uEC.value.setRGB(.34, .31, .27); U.uER.value = 2.4; } if (g.t > g.e + .42) { torchOut(.5); after(.12, end); g.face = 0; g.e2 = 1; } return; } if (g.e2) return;
  if (g.up) { const nx = M2.x + g.dir[0] * dt * 3.6, nz = M2.z + g.dir[1] * dt * 3.6; if (solidCell(cellOf(nx), cellOf(nz)) || g.t > 2.4) { A.p('soft2', .4, { r: .6 }); return end(); } M2.x = nx; M2.z = nz; if (Math.floor(g.t * 7) !== Math.floor((g.t - dt) * 7)) A.p(fam('soft', 3), .35, { r: .9, wet: .8 }); return M2.anim(dt, 3.4); }
  const d = Math.hypot(M2.x - PL.x, M2.z - PL.z); if (g.t < g.hold && d > 4) return M2.anim(dt, 0, 0); if (g.rush && d > 1.7 && g.t < g.hold + 1.2) { if (!g.s) { g.s = 1; A.scream(); } const k = dt * 9 / d; M2.x += (PL.x - M2.x) * k; M2.z += (PL.z - M2.z) * k; return M2.anim(dt, 6, 1); } torchOut(g.rush ? 1.1 : .5); if (g.rush) { A.gasp(); PL.shake = .12; } end();
}
function patrolCell() { // the more you die, the more he patrols where you walked before
  const h = Object.entries(G.heat[G.map] || {}), px = cellOf(PL.x), pz = cellOf(PL.z); for (let k = 0; k < 40; k++) { let x, z; if (!G.leave && h.length && Math.random() < Math.min(.65, .2 + .12 * (G.tries[G.map] || 0))) [x, z] = pick(h)[0].split(',').map(Number); else { x = Math.random() * G.W | 0; z = Math.random() * G.D | 0; } if (solidCell(x, z) || !path(cellOf(M.x), cellOf(M.z), x, z, null, true)) continue; const dd = Math.hypot(x - px, z - pz); if (G.leave ? dd < 8 : dd > 14) if (k < 30) continue; G.leave = 0; return [x, z]; } return [cellOf(M.x), cellOf(M.z)];
}
function caught() { if (G.def.caught && G.def.caught()) return; kill('caught'); }

/* ---------- death ---------- */
const CAUSE = {
  caught: ['', 'If the footsteps stop, it has not gone.'], early: ['', 'You came out too soon. Wait for the footsteps to go.'], seen: ['', 'It saw you get in. Get round a corner first.'], trap: ['', 'You were in there 30 seconds. That trapdoor is nailed shut now.'], gate: ['', 'It waits in the corridor with no light.'], phone: ['', 'Answer the phone.'], bed: ['', 'You were under there 30 seconds. It knows that bed now.'], cry: ['', 'A guest would know which room they were in.'], wall: ['', 'Put a door in for him.'], wrong: ['', 'Go back if anything looks different.'], steam: ['', ''], chute: ['', 'Every time you hit something it gets closer.'], hole: ['', 'Take the chute with the light on.'], hands: ['', 'Keep off the warm walls.'], loud: ['', ''], door: ['', 'It knew you would use the door.'], ran: ['', 'It knew you would run.'], lift: ['', '']
};
function learn(cause) {
  if (G.ex) return ''; const m = G.map, h = G.heat[m] = G.heat[m] || {}; for (const [x, z] of G.trail) h[x + ',' + z] = (h[x + ',' + z] || 0) + 1; let msg = '';
  if (G.gates.length) { const used = G.trail.map(([x, z]) => G.gates.find(g => g.x === x && g.z === z)).filter(Boolean).pop(); if (used && !used.shut) { const l = G.learned[m] = G.learned[m] || [], grp = (G.def.groups || []).find(q => q.includes(used.ch)) || used.ch; const inG = l.filter(q => grp.includes(q)); if (inG.length >= grp.length - 1) l.splice(l.indexOf(inG[0]), 1); if (grp.length > 1) l.push(used.ch); msg = 'It knows that way now. The light is out there.'; } }
  const t = G.turns.l + G.turns.r; if (!msg && t > 12 && Math.random() < .5) { const p = Math.round(100 * G.turns.l / t); msg = p >= 50 ? `You go left ${p}% of the time.` : `You go right ${100 - p}% of the time.`; } return msg;
}
function kill(cause, o = {}) {
  if (G.mode !== 'play' || grabbed(cause, o)) return; G.mode = 'dead'; G.deaths++; if (G.sh) shadeDied(); const n = G.tries[G.map] = (G.tries[G.map] || 0) + 1, msg = learn(cause); hush(); UI.timer(null); UI.prompt(null); UI.close(); UI.hint(''); A.chase = 0; G.dead = { t: 0, cause, trap: o.trap, silent: o.silent, top: H > 2 && Math.random() < .35 }; G.fig = null; G.keepM2 = 0; M2.hide(); M.crawl = M.up = false; if (M.on) M.at(M.x, M.z, M.yaw);
  $('slats').className = ''; if (o.mon) M.hide(); if (!o.silent) { G.dead.mon = o.mon; startScare(G.dead, o); }
  save(); const c = CAUSE[cause] || CAUSE.caught; G.card = () => { UI.card(n, c[0], msg || c[1]); }; G.after = o.then || (G.run ? runOver() : null);
}
function deadTick(dt) {
  const d = G.dead; d.t += dt; const t = d.t, f = [-Math.sin(PL.yaw), -Math.cos(PL.yaw)];
  if (!d.silent) { scareTick(d, dt);
  } else if (!d.cr) { R.pu.uFade.value = Math.max(0, R.pu.uFade.value - dt * 1.6); if (t > .7) d.cr = 1; }
  const L = d.silent ? 0 : d.wait; if (t > (d.silent ? .8 : END + .1 + L) && !d.card) { d.card = 1; G.card(); } if (d.card && !G.run && t > (d.silent ? G.sh ? 2.5 : 3.4 : END + 1.6 + L)) respawn();
}
function respawn() { if (G.mode !== 'dead' || !G.dead.card) return; UI.card(null); endScare(); const f = G.after; G.after = null; G.mode = 'play'; if (f) f(); else { loadMap(G.map, { retry: 1 }); } fadeIn(); }
function fadeIn(t = .7) { R.pu.uFade.value = 0; G.fade = { v: 1, s: 1 / t }; } function fadeOut(t, fn) { G.fade = { v: 0, s: 1 / t, fn }; }
function goto(name, o = {}) { if (G.leaving) return; G.leaving = 1; PL.lock = 1; A.chase = 0; fadeOut(o.t || .8, () => { G.leaving = 0; hush(); enter(name, o); }); }
function enter(name, o = {}) { const d = MAPS[name]; loadMap(name, Object.assign({ fresh: 1 }, o)); if (d.n && !G.ex) G.reached = Math.max(G.reached, d.n); if (d.title) UI.title(d.n, d.title); save(); fadeIn(1.2); G.mode = 'play'; }

/* ---------- player ---------- */
function moveBlocked(x, z) {
  const r = .32, cx = cellOf(x), cz = cellOf(z); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = cx + a, Z = cz + b; let hx, hz, px, pz; if (isWall(X, Z)) { hx = hz = C / 2; px = mid(X); pz = mid(Z); } else { const e = G.at[cidx(X, Z)]; if (!e || !e.solid) continue; hx = e.hw || C / 2; hz = e.hd || C / 2; px = e.px; pz = e.pz; } const dx = Math.max(0, Math.abs(x - px) - hx), dz = Math.max(0, Math.abs(z - pz) - hz); if (dx * dx + dz * dz < r * r) return true; }
  return false;
}
function playerTick(dt) {
  if (G.def.run) { if (RN.on || RN.end || RN.fall) runTick(dt); return; } if (G.hide) { hideTick(dt); return; } PL.eye = lerp(PL.eye, G.eye || 1.6, 1 - Math.exp(-dt * 8)); let f = IN.f, s = IN.s, run = IN.run; const k = IN.key; if (k.KeyW || k.ArrowUp) f = 1; if (k.KeyS || k.ArrowDown) f = -1; if (k.KeyA) s = -1; if (k.KeyD) s = 1; if (k.ArrowLeft) PL.yaw += dt * 2.2; if (k.ArrowRight) PL.yaw -= dt * 2.2; if (k.ShiftLeft || k.ShiftRight) run = true;
  const D = G.def, l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } let sp = (run || G.ai === 'chase' && !D.stealth ? 5.2 : 3.15) * (G.boost > 0 ? 1.16 : 1) * (1 + .08 * perk('shoe')) * (PL.slow || 1) * (D.pace || 1); if (PL.lock) f = s = 0; const cs = Math.cos(PL.yaw), sn = Math.sin(PL.yaw); let tx = (-sn * f + cs * s) * sp, tz = (-cs * f - sn * s) * sp; if (window.BOT && BOT.v) { tx = BOT.v[0]; tz = BOT.v[1]; } if (PL.auto) { tx = PL.auto; tz = clamp(s + (f < 0 ? 0 : 0), -1, 1) * 5.5; if (window.BOT && BOT.v) tz = BOT.v[1]; if (G.hitT > .3 && Math.abs(tz) < 1) tz = (PL.nud || 1) * 1.8; }
  const a = 1 - Math.exp(-dt * 12); PL.vx = lerp(PL.vx, tx, a); PL.vz = lerp(PL.vz, tz, a); const n = Math.ceil(Math.max(Math.abs(PL.vx), Math.abs(PL.vz)) * dt / .12) || 1; let hit = 0;
  for (let i = 0; i < n; i++) { const nx = PL.x + PL.vx * dt / n, nz = PL.z + PL.vz * dt / n; if (!moveBlocked(nx, PL.z)) PL.x = nx; else { hit = 1; PL.vx *= .5; } if (!moveBlocked(PL.x, nz)) PL.z = nz; else PL.vz *= .5; } PL.hitx = hit;
  const v = Math.hypot(PL.vx, PL.vz); PL.noise = v * .68 ** perk('soft'); PL.still = v < .25 ? PL.still + dt : 0; if (!PL.auto) { const o = PL.bob; PL.bob += v * dt * 1.5; if (Math.floor(o / Math.PI) !== Math.floor(PL.bob / Math.PI) && v > .5) A.step(PL.wade ? 'water' : D.floor, v > 3.5); }
  const c = [cellOf(PL.x), cellOf(PL.z)], lt = G.trail[G.trail.length - 1]; if (!lt || lt[0] !== c[0] || lt[1] !== c[1]) { const p = G.trail[G.trail.length - 2]; if (lt && p) { const cr = (lt[0] - p[0]) * (c[1] - lt[1]) - (lt[1] - p[1]) * (c[0] - lt[0]); if (cr > 0) G.turns.r++; else if (cr < 0) G.turns.l++; } G.trail.push(c); if (G.trail.length > 400) G.trail.shift(); cellEnter(c[0], c[1]); }
}
function cellEnter(x, z) { for (const t of G.trig) if (t.x === x && t.z === z && !t.fired) { for (const q of G.trig) if (q.ch === t.ch) q.fired = 1; t.fn && t.fn(t); } }
function gateTick() { // a hall it has learned: it stands in the dark there
  let near = null, nd = 99; for (const g of G.gates) if (g.shut) { const d = Math.hypot(g.px - PL.x, g.pz - PL.z); if (d < nd) { nd = d; near = g; } }
  if (!near || nd > 16) { if (!G.keepM2) M2.hide(); return; } if (!M2.on || G.ambush !== near) { G.ambush = near; M2.crawl = M2.up = false; M2.at(near.px, near.pz, Math.atan2(PL.x - near.px, PL.z - near.pz)); } M2.yaw = Math.atan2(PL.x - M2.x, PL.z - M2.z); if (nd < 2.6 && G.mode === 'play') { M.at(M2.x, M2.z, M2.yaw); M2.hide(); kill('gate'); }
}
function target() {
  if (G.hide) return { label: 'Climb out', use: leaveTrap }; if (PL.lock) return null; let best = null, bs = 1e9; const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw), hot = G.ai === 'chase' && M.on;
  for (const e of G.ints) { if (e.off || (e.cond && !e.cond())) continue; if ((e.t === 'mark' || e.t === 'link') && !(G.knobAt === e || hasKnob())) continue; let ex = e.px, ez = e.pz; if (e.t === 'mark') { const q = e.ax ? [Math.sign(PL.x - ex) * C / 2, 0] : [0, Math.sign(PL.z - ez) * C / 2]; if (cellOf(PL.x) === e.x && cellOf(PL.z) === e.z) continue; ex += q[0]; ez += q[1]; if (e.ax ? Math.abs(PL.z - ez) > 1.3 : Math.abs(PL.x - ex) > 1.3) continue; }
    const dx = ex - PL.x, dz = ez - PL.z, d = Math.hypot(dx, dz), rng = e.range || (hot ? 3.1 : 2.95); if (d > rng) continue; const dot = d < .5 ? 1 : (dx * fx + dz * fz) / d; const min = e.t === 'mark' && G.knobAt === e ? -1 : hot ? -.2 : d < 1.2 ? .1 : .55; if (dot < min) continue; if (!e.wall && e.t !== 'mark' && e.t !== 'door' && !sight(PL.x, PL.z, ex, ez)) continue; const s = d - dot * 1.6 - (e.prio || 0); if (s < bs) { bs = s; best = e; } } return best || (G.def.action && G.def.action()) || null;
}
function use() { if (G.mode !== 'play') return; const t = G.tgt; if (t && t.use) { t.use(t); UI.prompt(null); G.tgt = null; } }

/* ---------- help requests: ignoring one is an answer ---------- */
function askHelp(text, sec, fail) { G.help = { t: sec, max: sec, fail }; UI.timer(1, text); return { done() { G.help = null; UI.timer(null); } }; }
function helpTick(dt) { const h = G.help; if (!h || h.pause) return; h.t -= dt; UI.timer(h.t / h.max); if (Math.ceil(h.t) !== h.c) { h.c = Math.ceil(h.t); if (h.t < 10) A.p('tick', .35, { r: .8 }); } if (h.t <= 0) { G.help = null; UI.timer(null); h.fail(); } }

/* ---------- main loop ---------- */
function update(dt) {
  if (G.mode === 'play' || G.mode === 'dead' || G.mode === 'title') G.time += dt; U.uTime.value = G.time;
  if (G.fade) { const f = R.pu.uFade, F = G.fade; f.value = F.v ? Math.min(1, f.value + dt * F.s) : Math.max(0, f.value - dt * F.s); if (f.value === F.v) { G.fade = null; F.fn && F.fn(); } }
  if (G.mode === 'play') {
    G.played += dt; const due = G.tl.filter(q => q.t <= G.time); if (due.length) { G.tl = G.tl.filter(q => q.t > G.time); const m = G.root; for (const q of due) if (G.root === m && G.mode === 'play') q.fn(); }
    if (G.mode === 'play') playerTick(dt); if (G.mode === 'play') aiTick(dt); if (G.mode === 'play' && G.gates.length) gateTick(); if (G.mode === 'play') fightTick(dt); if (G.mode === 'play') director(dt); if (G.mode === 'play') helpTick(dt); if (G.mode === 'play' && G.def.tick) G.def.tick(dt); if (G.mode === 'play' && G.def.goal && !G.run) guide(dt); if (G.mode === 'play') { const t = target(); G.tgt = t; UI.prompt(t && (typeof t.label === 'function' ? t.label() : t.label)); } subTick(dt);
    const sf = G.def.sfx; if (sf) sf(dt); else if (Math.random() < dt * .035) pick([() => A.bang(.12, rnd(-1, 1)), () => A.door(.13, rnd(-1, 1)), () => A.p(pick(['plank1', 'plank3', 'chain1', 'drag1', 'shut2']), .22, { r: rnd(.45, .7), pan: rnd(-1, 1), wet: 1, lp: 900 })])();
  } else if (G.mode === 'grab') { G.time += dt; grabTick(dt); } else if (G.mode === 'dead') deadTick(dt);
  for (const e of G.ents) { if (e.t === 'door' && e.opening && e.a < 1) { e.a = Math.min(1, e.a + dt * 1.6); e.pv.rotation.y = -(1 - (1 - e.a) ** 3) * 1.75; } if (e.t === 'jet') { if (e.solid && Math.random() < dt * 60) R.fx.steam(e.px + rnd(-.8, .8), 2.6, e.pz + rnd(-.8, .8), 0, 0, -3.4); } if (e.spin) e.g.rotation.y += dt * e.spin; }
  // unsteady lamps
  const fl = U.uG1; if (G.flk === undefined || G.flk < G.time) { G.flv = Math.random() < .3 ? rnd(.05, .4) : 1; G.flk = G.time + (G.set.calm ? rnd(1.5, 4) : G.flv < .5 ? rnd(.05, .12) : rnd(.2, 2.6)); } if (!G.def.ownLight) fl.value = lerp(fl.value, (G.set.calm ? Math.max(.6, G.flv) : G.flv) * (G.lampK ?? 1), 1 - Math.exp(-dt * 30)); if (G.flm) G.flm.visible = fl.value > .3;
  A.tick(dt, G.mode === 'play' ? G.danger : 0); camTick(dt); R.fx.update(dt); if (Math.random() < dt * 9 && G.mode !== 'dead') { const a = rnd(TAU), q = rnd(1, 5); R.fx.emit({ x: PL.x + Math.cos(a) * q, y: rnd(.4, 2.4), z: PL.z + Math.sin(a) * q, vx: rnd(-.06, .06), vy: rnd(-.05, .03), vz: rnd(-.06, .06), l: rnd(2, 4), s: .022, c: [.6, .52, .4], a: -.28 }); }
  if (KNOBM.on) { const e = G.knobAt; KNOBM.visible = !!e; if (e) { const f = e.fc || (e.ax ? [Math.sign(PL.x - e.px) || 1, 0] : [0, Math.sign(PL.z - e.pz) || 1]); const w = e.wall ? .1 : C / 2 + .12; KNOBM.position.set(e.px + f[0] * w + f[1] * .82, 1.1, e.pz + f[1] * w - f[0] * .82); KNOBM.rotation.y = Math.atan2(f[0], f[1]); } }
}
const BOUNCE = { red: [.9, .5, .45], green: [.55, .75, .65], gold: [.85, .7, .5], pale: [.85, .8, .7], panel: [.9, .58, .38], tileW: [.85, .9, .88], brick: [.85, .55, .42], x: [.75, .72, .68] };
function lampTick() { // the four nearest lamps give real highlights
  const L = G.lamps || []; for (const l of L) l.d = (l.x - PL.x) ** 2 + (l.z - PL.z) ** 2; L.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const l = L[i], p = U.uLP.value[i]; if (!l) { p.set(0, -99, 0, 0); continue; } p.set(l.x, H - .12, l.z, l.i * (l.g ? U.uG1.value : U.uG0.value)); U.uLC.value[i].set(...l.c); }
}
function camTick(dt) {
  const c = R.cam, b = Math.sin(PL.bob), v = Math.min(1, PL.noise / 4.5); PL.shake = Math.max(0, PL.shake - dt * .35); const sh = PL.shake * (G.set.calm ? .35 : 1); G.lb = lerp(G.lb || 0, G.lookBack ? 1 : 0, 1 - Math.exp(-dt * 14)); if (G.forceLook && G.mode === 'play') { const L = G.forceLook, y = Math.atan2(-(L[0] - PL.x), -(L[1] - PL.z)); let d = y - PL.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); PL.yaw += d * (1 - Math.exp(-dt * 6)); PL.pitch = lerp(PL.pitch, L[2] || 0, 1 - Math.exp(-dt * 6)); }
  c.position.set(PL.x + Math.cos(PL.yaw) * b * .025 * v + rnd(-sh, sh) * .3, PL.eye + (PL.fy || 0) + Math.abs(b) * .06 * v + rnd(-sh, sh) * .3, PL.z - Math.sin(PL.yaw) * b * .025 * v); c.rotation.set(PL.pitch + Math.sin(G.time * .8) * .004, PL.yaw + Math.PI * G.lb, (PL.roll || 0) - Math.cos(PL.bob) * .006 * v + rnd(-sh, sh) * .12);
  const fov = R.fov + (G.ai === 'chase' && M.on ? 7 : 0) + (PL.auto ? 14 : 0) + (PL.noise > 4.2 ? 5 : 0); if (G.fk || G.mode === 'dead') { c.fov = R.fov + (G.fk || 0); c.updateProjectionMatrix(); } else if (Math.abs(c.fov - fov) > .05) { c.fov = lerp(c.fov, fov, 1 - Math.exp(-dt * 4)); c.updateProjectionMatrix(); } c.updateMatrixWorld(); U.uCam.value.copy(c.position); { const f = G.fdT || (G.fdT = V3()), d = U.uFD.value; c.getWorldDirection(f); if (f.dot(d) < .2) d.copy(f); else d.lerp(f, 1 - Math.exp(-dt * 13)).normalize(); const rx = Math.cos(c.rotation.y), rz = -Math.sin(c.rotation.y); U.uFP.value.set(c.position.x + rx * (U.uTight.v ? .015 : .24), c.position.y - (U.uTight.v ? -.02 : .26) + Math.sin(PL.bob) * .012 * v, c.position.z + rz * (U.uTight.v ? .015 : .24)); } lampTick(); { // where the torch lands, and the light that spills from it
    const p = U.uFP.value, f = U.uFD.value; let t = .4; for (; t < 8; t += .16) { const y = p.y + f.y * t; if (y < .03 || y > H - .03 || isWall(cellOf(p.x + f.x * t), cellOf(p.z + f.z * t))) break; } const k = U.uFI.value * .95 / (1 + .22 * t * t), q = Math.max(.1, t - .35), t3 = BOUNCE[G.def.wall] || BOUNCE.x; U.uBP.value.set(p.x + f.x * q, p.y + f.y * q, p.z + f.z * q); U.uBC.value.set(t3[0] * k, t3[1] * k, t3[2] * k); } let fi = PL.light; if (G.noTorch) fi = 0; if (G.tOut > 0) { G.tOut -= dt; fi = G.tOut > .12 || G.set.calm ? 0 : Math.random() < .5 ? fi : 0; } else if (!G.set.calm && Math.random() < .004) G.tOut = .07; U.uFI.value = lerp(U.uFI.value, fi, .6); if (!G.def.ownLight) U.uG0.value = lerp(U.uG0.value, G.lampK ?? 1, .2);
  const pu = R.pu; pu.uT.value = (G.time * 10 % 97); pu.uBri.value = G.set.bri * 1.5; if (G.mode !== 'dead') { pu.uFear.value = lerp(pu.uFear.value, G.danger * (G.ai === 'chase' ? .85 : .5), 1 - Math.exp(-dt * 3)); }
}

/* ---------- interface ---------- */
const UI = {
  last: undefined,
prompt(t) { const e = G.tgt, l = t || '', k = l && iconFor(e), id = l + k; if (id === this.last) return; this.last = id; $('use').className = l ? 'on' : ''; if (l) { $('usel').textContent = l; $('usei').innerHTML = icon(k); } },
  obj(t) { if (t === this.ot) return; this.ot = t; $('objt').textContent = t || ''; $('obj').hidden = !t; this.showObj(); }, showObj() { const e = $('obj'); e.className = 'on'; clearTimeout(this.oT); if (!G.def || !G.def.keepObj) this.oT = setTimeout(() => e.className = '', 6500); },
  hint(t) { const h = $('hint'); h.textContent = t || ''; h.className = ''; if (t) { void h.offsetWidth; h.className = 'on'; } },
  toast(t, d = 2.6) { const e = $('toast'); e.textContent = t; e.className = 'on'; clearTimeout(this.tt); this.tt = setTimeout(() => e.className = '', d * 1000); },
  inv() { $('inv').innerHTML = hudIcons() + [...G.inv].filter(k => NAMES[k]).map(k => `<span title="${NAMES[k][0]}">${icon(NAMES[k][1])}<b>${NAMES[k][2] || ''}</b></span>`).join(''); },
  timer(v, label) { const e = $('timer'); if (v === null) { e.className = ''; return; } e.className = 'on'; if (label !== undefined) $('timerl').innerHTML = icon(label); $('timerb').style.transform = `scaleX(${clamp(v, 0, 1)})`; },
  title(n, t) { const e = $('chap'); $('chapt').textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  blink() { R.pu.uFade.value = 0; G.fade = { v: 1, s: 2.4 }; },
  open(id) { G.prev = G.mode; G.mode = 'ui'; $(id).className = 'panel on'; this.cur = id; releaseInput(); }, close() { if (this.cur) { $(this.cur).className = 'panel'; this.cur = null; if (G.mode === 'ui') G.mode = 'play'; } },
  note(t, x, fn) { $('nt').textContent = t; $('nx').textContent = x; this.open('note'); $('nclose').onclick = () => { this.close(); fn && fn(); }; },
  pad(code, ok) { let v = ''; const d = $('pd'), dr = () => d.textContent = v.padEnd(code.length, '·'); dr(); this.open('pad'); const g = $('pg'); g.innerHTML = ''; for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Leave']) { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { A.ui(); if (k === 'Leave') return this.close(); if (k === 'Clear') v = ''; else if (v.length < code.length) v += k; dr(); if (v.length === code.length) { if (v === code) { this.close(); A.good(); ok(); } else { A.bang(.3); v = ''; d.textContent = 'Wrong'; setTimeout(dr, 600); } } }; g.append(b); } },
  pick(n, ok) { // Nora's trade: stop the pick inside each pin's gap
    n = Math.min(n, 2); this.open('pick'); let i = 0, t = 0, z = [.3, .22]; const mk = $('pkm'), zn = $('pkz'), set = () => { z = [rnd(.1, .7), Math.max(.13, .24 - i * .022)]; zn.style.left = z[0] * 100 + '%'; zn.style.width = z[1] * 100 + '%'; $('pkl').textContent = `Pin ${i + 1} of ${n}`; }; set(); let on = true, last = performance.now();
    const pos = () => (Math.sin(t * (1.7 + i * .3)) + 1) / 2, fr = now => { if (!on || this.cur !== 'pick') return; t += Math.min(.05, (now - last) / 1000); last = now; mk.style.left = pos() * 100 + '%'; requestAnimationFrame(fr); }; requestAnimationFrame(fr);
    $('pkb').onclick = () => { const p = pos(); if (p >= z[0] - .012 && p <= z[0] + z[1] + .012) { A.p('tick', .8, { r: 1.2 }); if (++i >= n) { on = false; this.close(); A.good(); ok(); } else set(); } else { A.p('latch', .8, { r: .7 }); i = Math.max(0, i - 1); set(); } }; $('pkq').onclick = () => { on = false; this.close(); }; this.pickTest = () => { on = false; this.close(); ok(); };
  },
  choice(q, opts) { $('cq').textContent = q; const g = $('co'); g.innerHTML = ''; for (const o of opts) { const b = document.createElement('button'), s = document.createElement('strong'), p = document.createElement('span'); s.textContent = o[0]; p.textContent = o[1]; if (o[3]) { const c = document.createElement('i'); c.innerHTML = icon(o[3]); b.append(c); b.className = 'wi'; } b.append(s, p); b.onclick = () => { A.ui(); this.close(); o[2](); }; g.append(b); } this.open('choice'); },
  code(ok) { const i = $('cdi'); i.value = ''; $('cde').textContent = ''; this.open('code'); setTimeout(() => i.focus(), 60); $('cdf').onsubmit = e => { e.preventDefault(); A.ui(); if (i.value.replace(/\W/g, '').toUpperCase() === 'PXY982') { i.blur(); this.close(); A.good(); ok(); } else { A.locked(); $('cde').textContent = 'Wrong code'; i.value = ''; i.focus(); } }; $('cdq').onclick = () => { i.blur(); this.close(); }; },
  card(n, a, b) { const e = $('card'); if (n === null) { e.className = ''; return; } const m = 362 + G.deaths * 7, f = q => ((Math.floor(q / 60) + 11) % 12 + 1) + ':' + String(q % 60).padStart(2, '0'); if (G.sh) { shadeCard(e); return; } if (G.run) { runCard(e); return; } if (G.ex) { const x = G.ex, k = x.lost = (x.lost || 0) + 1; $('reg').innerHTML = `<tr><th>Room</th><th>Guests in</th><th>Guests out</th></tr><tr><td>${G.def.title || ''}</td><td>${k}</td><td>0</td></tr>`; $('cb').textContent = b || a; e.className = 'on'; A.p('type1', .7, { wet: .1 }); return; } const rows = []; for (let i = Math.max(1, G.deaths - 4); i <= G.deaths + 1; i++) { const t = 362 + i * 7; rows.push(`<tr><td>Salem, N.</td><td>${f(t - 6)}</td><td>${i > G.deaths ? '' : f(t)}</td></tr>`); } $('reg').innerHTML = '<tr><th>Guest</th><th>In</th><th>Out</th></tr>' + rows.join(''); $('cb').textContent = b || a; e.className = 'on'; A.p('type1', .7, { wet: .1 }); A.p('type2', .7, { at: .45, wet: .1 }); }
};
const NAMES = { knob: ['Doorknob', 'knob'], fuse: ['Lift fuse', 'fuse'], stairs: ['Stairs key', 'key'], crank: ['Chute crank', 'crank'], cell: ['Live cell', 'cell'], g1: ['Ivory key', 'key', '1'], g2: ['Silver key', 'key', '2'], g3: ['Black key', 'key', '3'] };
function iconFor(e) {
  if (!e) return 'hand'; if (e.icon) return e.icon; if (e.use === leaveTrap) return 'climb'; if (e.kg) return 'bag'; if (e.t === 'mark') return G.knobAt === e ? 'grab' : 'knob'; if (e.t === 'link') return G.knobAt === e ? 'through' : 'knob'; if (e.t === 'trap') return 'hide'; if (e.t === 'item') return 'grab'; if (e.t === 'note') return 'read'; if (e.t === 'door') return 'door';
  const l = typeof e.label === 'function' ? e.label() : e.label || ''; for (const [r, k] of [[/clock/i, 'clock'], [/phone/i, 'phone'], [/wheel/i, 'valve'], [/breaker|send/i, 'lever'], [/tape/i, 'tape'], [/charged cell/i, 'cell'], [/socket|fit/i, 'socket'], [/panel/i, 'power'], [/bell/i, 'bell'], [/jacket/i, 'coat'], [/hatch/i, 'hatch'], [/knob/i, 'knob'], [/down|back/i, 'down']]) if (r.test(l)) return k; return 'hand';
}
function releaseInput() { IN.f = IN.s = 0; IN.run = false; IN.key = {}; if (document.pointerLockElement) document.exitPointerLock(); }
function bindInput() {
  const cv = R.r.domElement, st = $('stick'), kn = $('knob'); let js = null, lk = null;
  const look = (dx, dy) => { if (G.mode !== 'play' || G.forceLook) return; const s = .0052 * G.set.sens; PL.yaw -= dx * s; PL.pitch = clamp(PL.pitch - dy * s * .8, -1.2, 1.2); };
  addEventListener('touchstart', e => { IN.touch = true; document.body.classList.add('touch'); if (e.target !== cv) return; e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .45 && js === null) { js = { id: t.identifier, x: t.clientX, y: t.clientY }; st.style.left = t.clientX + 'px'; st.style.top = t.clientY + 'px'; st.className = 'on'; } else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: false });
  addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); for (const t of e.changedTouches) { if (js && t.identifier === js.id) { let dx = t.clientX - js.x, dy = t.clientY - js.y; const l = Math.hypot(dx, dy), m = 52; IN.run = l > m * .95; if (l > m) { dx *= m / l; dy *= m / l; } kn.style.transform = `translate(${dx}px,${dy}px)`; st.classList.toggle('run', IN.run); IN.s = dx / m; IN.f = -dy / m; } else if (lk && t.identifier === lk.id) { look((t.clientX - lk.x) * 1.15, (t.clientY - lk.y) * 1.15); lk.x = t.clientX; lk.y = t.clientY; } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (js && t.identifier === js.id) { js = null; IN.f = IN.s = 0; IN.run = false; st.className = ''; kn.style.transform = ''; } if (lk && t.identifier === lk.id) lk = null; } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
  let drag = false; cv.addEventListener('mousedown', () => { if (IN.touch) return; drag = true; if (G.mode === 'play' && !document.pointerLockElement && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch (e) { } } }); addEventListener('mouseup', () => drag = false); addEventListener('mousemove', e => { if (drag || document.pointerLockElement === cv) look(e.movementX * .55, e.movementY * .55); });
  addEventListener('keydown', e => { if (e.repeat) return; if (UI.cur === 'code') { if (e.code === 'Escape') $('cdq').click(); return; } if (G.mode === 'dead') { respawn(); return; } if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'play') menu(); else if (UI.cur && UI.cur !== 'choice') UI.close(); return; } if (G.mode !== 'play') return; if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); use(); return; } if (e.code === 'KeyQ') G.lookBack = 1; if (e.code === 'KeyF') torchKey(); if (e.code === 'KeyG') throwBottle(); if (/^(Key|Arrow|Shift)/.test(e.code)) { IN.key[e.code] = 1; if (e.code[0] === 'A') e.preventDefault(); } }); addEventListener('keyup', e => { delete IN.key[e.code]; if (e.code === 'KeyQ') G.lookBack = 0; }); addEventListener('blur', releaseInput);
  const press = (el, dn, up) => { el.addEventListener('pointerdown', e => { e.preventDefault(); dn(); }); if (up) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, up); }; press($('use'), use); press($('back'), () => G.lookBack = 1, () => G.lookBack = 0); press($('torch'), torchKey); press($('thr'), throwBottle); $('obj').addEventListener('pointerdown', () => UI.showObj()); $('menub').onclick = menu; $('card').addEventListener('pointerdown', respawn);
}
function torchKey() { if (!G.def.torch || G.mode !== 'play') return; G.noTorch = !G.noTorch; A.p('switch1', .7); $('torch').classList.toggle('off', G.noTorch); }
function menu() { if (G.mode !== 'play') return; UI.open('menu'); $('mback').hidden = !G.ex || G.map === 'annex' || !!G.run || !!G.sh; $('mre').hidden = !!G.ex && !G.sh; $('mre').textContent = G.sh ? 'Start over at full size' : 'Restart chapter'; $('chs').hidden = !!G.ex; const g = $('chs'); g.innerHTML = ''; for (const k of ORDER) { const d = MAPS[k]; if (!d.n || d.n > G.reached) continue; const b = document.createElement('button'); b.textContent = d.title; if (k === G.map) b.className = 'cur'; b.onclick = () => { UI.close(); startAt(k); }; g.append(b); } }
function startAt(k) { const d = MAPS[k]; if (d.n > 1) G.inv.add('knob'); else { G.inv.clear(); G.flags = {}; } for (const q of [...G.inv]) if (q !== 'knob') G.inv.delete(q); G.done[k] = []; G.knobLost = 0; if (d.n < 13) delete G.flags.hisKnob; else G.flags.hisKnob = 1; for (const f of d.reset || []) delete G.flags[f]; goto(k, { fresh: 1, t: .4 }); }

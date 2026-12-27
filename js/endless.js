// Dead Run - Endless: a new floor every time, worse the further down you go
Object.assign(CAUSE, { late: ['', 'The lift left without you.'] });
const HOTEL = { props: ['plant', 'lounge', 'cabinet', 'cart', 'bench', 'side', 'guest', 'suitcase', 'sofa', 'linen'] }, WORK = { props: ['drum', 'crate', 'linen', 'cart', 'pipes', 'barrel', 'washer'], ceil: 'slab', fix: 'cage' };
const LOOKS = [
  { ...HOTEL, wall: 'red', floor: 'carpet' }, { ...HOTEL, wall: 'green', floor: 'carpetB' }, { ...HOTEL, wall: 'gold', floor: 'carpet' }, { ...HOTEL, wall: 'panel', floor: 'marble' }, { ...WORK, wall: 'brick', floor: 'concretef' }, { ...WORK, wall: 'concrete', floor: 'concretef' },
  { ...WORK, props: ['barrel', 'casks', 'wine', 'crate'], wall: 'stonew', floor: 'concretef', ceil: 'stonew', h: 2.75 }, { props: ['column', 'bench', 'drum'], wall: 'tileP', floor: 'tileP', ceil: 'slab', fix: 'tube', lampC: 'cold' }, { props: ['trunk', 'crate', 'chair', 'guest', 'rail'], wall: 'plankw', floor: 'plankf', ceil: 'plankw', lampC: 'cold' }, { props: ['trunk', 'crate', 'bench'], wall: 'pane', floor: 'moss', ceil: 'pane', lampC: 'cold', green: 1, clean: 1, amb: [.02, .028, .034] }
];
const HUNT = { man: ['The Concierge', ''], mann: ['Mannequins', 'They move when you look away'], listen: ['The Listener', 'It hears you run'], moth: ['The Moth', 'Switch your torch off'], hands: ['The Hands', 'Look up'] };
const PERKS = [
  ['shoe', 'Better shoes', 'Run 8% faster', 4], ['heart', 'Second wind', 'Break free once more on every floor', 3], ['deep', 'Deep pockets', 'Carry 2 more bottles, start with 1 more', 3], ['soft', 'Soft soles', 'Things that listen hear you from closer', 2],
  ['glass', 'Heavy glass', 'Stuns and shelves hold for half as long again', 3], ['ear', 'Good ear', 'An arrow points to the nearest fuse', 1], ['watch', 'Slow lift', 'The lift waits 12 seconds longer', 3], ['lift', 'Spare fuse', 'Each floor needs one fuse less', 2], ['greed', 'Light fingers', 'All money is worth half as much again', 3]
];
const PICON = { greed: 'money', soft: 'soft', deep: 'bottle', glass: 'glass' };
const shiftObj = () => { const r = G.run; return r.rush ? 'Get to the lift' : `Fuses ${r.got} of ${r.need}, $${r.cash}`; };
function startEndless() { startExplore0(); newRun(); }
function startExplore0() { G.story = JSON.parse(JSON.stringify(Object.assign(snap(), { map: G.savedMap }))); G.ex = { orig: null }; G.inv = new Set(); G.flags = {}; G.done = {}; G.learned = {}; G.heat = {}; G.tries = {}; G.knobLost = 0; }
function newRun() { G.run = { floor: 1, cash: 0, perks: {}, look: -1, last: '' }; G.bt = 0; G.tries = {}; G.learned = {}; floorIn(); }
const runOver = () => () => newRun();
function floorIn() {
  const r = G.run, f = r.floor; let i; do i = Math.random() * LOOKS.length | 0; while (i === r.look || f === 1 && i > 5); r.look = i; const L = LOOKS[i]; r.got = 0; r.rush = 0; r.t = 0; r.need = Math.max(2, Math.min(3 + (f / 3 | 0), 6) - perk('lift'));
  const pool = ['mann', 'listen', 'moth', 'hands'].filter(k => k !== r.last), a = pick(pool); r.last = a; r.who = f === 1 ? ['man'] : f === 2 ? [a] : f < 5 ? Math.random() < .6 ? ['man', a] : [a, pick(pool.filter(k => k !== a))] : ['man', a, ...(f > 7 ? [pick(pool.filter(k => k !== a))] : [])]; r.dark = f > 2 && Math.random() < .3;
  MAPS.shift = floorDef(L, r); enter('shift');
}
function floorDef(L, r) {
  const f = r.floor, W = 17 + 2 * Math.min(5, f + 1 >> 1), D = 13 + 2 * Math.min(3, f >> 1), mz = D >> 1 | 1;
  return Object.assign({ ex: 1, fresh: 1, title: 'Floor ' + f, hunt: 1, patrol: Math.min(3, 2 + .12 * f), hear: f < 3 ? 5 : 7, monR: 4, fast: Math.min(1.12, .86 + .035 * f), back: f < 3 ? [8, 14] : [5, 10], face: -Math.PI / 2, dens: .007, snd: { wind: .14, hum: .1, ...(L.green ? { rain: .25 } : {}) }, dead: r.dark ? 1 : Math.min(.75, .35 + .06 * f), torch: r.who.includes('moth'), calm: r.who.includes('man') ? 0 : 1, obj: '' }, L, {
    map() {
      const g = mazeMap(W, D, 0).map(q => [...q].map(c => c === '#' ? '#' : '.')); for (let k = 0; k < 3 + (f > 3); k++) { const w = pick([3, 5]), d = 3, x = 1 + 2 * (Math.random() * ((W - w) / 2) | 0), z = 1 + 2 * (Math.random() * ((D - d) / 2) | 0); for (let a = x; a < Math.min(W - 1, x + w); a++) for (let b = z; b < Math.min(D - 1, z + d); b++) g[b][a] = '.'; }
      for (let k = 0; k < W * D * .055; k++) { const x = 1 + Math.random() * (W - 2) | 0, z = 1 + Math.random() * (D - 2) | 0; if (g[z][x] === '#' && DIR.filter(([a, b]) => (g[z + b] || [])[x + a] === '.').length >= 2) g[z][x] = '.'; }
      const nb = (x, z) => DIR.filter(([a, b]) => g[z + b][x + a] === '#').length, far = (x, z) => Math.hypot(x - 1, z - mz); g[mz][0] = 'Q'; g[mz][1] = '@'; g[mz][2] = '.';
      for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) { if (g[z][x] !== '.' || far(x, z) < 2.2) continue; const n = nb(x, z), q = Math.random(); if (n === 1 && q < .32 || n === 0 && q < .1 || n === 3 && q < .25) g[z][x] = 'x'; else if ((x + z * 3) % 7 === 0) g[z][x] = 'L'; }
      // hiding places, then make sure nothing is walled in
      let t = 0; for (let k = 0; k < 200 && t < 2 + (f > 4); k++) { const x = 3 + Math.random() * (W - 4) | 0, z = 1 + Math.random() * (D - 2) | 0; if (g[z][x] === '.' && nb(x, z) >= 2 && far(x, z) > 4) { g[z][x] = 'T'; t++; } }
      const open = () => { const s = {}, q = [[1, mz]]; s['1,' + mz] = 1; while (q.length) { const [x, z] = q.pop(); for (const [a, b] of DIR) { const X = x + a, Z = z + b; if (s[X + ',' + Z] || '#xTQ'.includes(g[Z][X])) continue; s[X + ',' + Z] = 1; q.push([X, Z]); } } return s; };
      for (let k = 0; k < 40; k++) { const s = open(); let bad = null; for (let z = 1; z < D - 1 && !bad; z++) for (let x = 1; x < W - 1; x++) if ('xT'.includes(g[z][x])) { const n = DIR.filter(([a, b]) => s[(x + a) + ',' + (z + b)]).length, m = DIR.filter(([a, b]) => '.L'.includes(g[z + b][x + a])).length; if (n && m > n) { bad = [x, z]; break; } } if (!bad) break; g[bad[1]][bad[0]] = '.'; } return g.map(q => q.join(''));
    },
    leg: { x: (x, z) => { const k = L.props[Math.floor(hash(x, z, f) * L.props.length)]; if (L.green && hash(x, z, 3) < .7) return bush(hash(x, z, 4) < .6); return k === 'column' ? pr(k, { mid: 1 }) : pr(k, k === 'guest' || k === 'chair' ? { mid: 1, ry: hash(x, z) * 6 } : ['trunk', 'rail'].includes(k) ? { v: x + z } : {}); }, Q: liftDoor() },
    start() { shiftStart(); }, tick(dt) { shiftTick(dt); }
  });
}
function liftDoor() {
  return wallFix(b => { for (const x of [-.86, .86]) b.box('steel', x, 1.24, .05, .16, 2.5, .12, [.34, .32, .3]); b.box('steel', 0, 2.5, .05, 1.88, .16, .12, [.34, .32, .3]); for (const x of [-.39, .39]) { b.box('steel', x, 1.21, .02, .77, 2.42, .03, [.5, .47, .42]); b.box('steel', x, 1.21, .04, .5, 1.9, .01, [.38, .35, .31]); } b.box('white', 0, 2.72, .06, .5, .2, .03, [.02, .02, .02]); b.sph('white', 0, 2.72, .08, .05, [1, .3, .08], { e: 2.2 }); }, { icon: 'lift', label: () => G.run.rush ? 'Go down' : 'Lift needs fuses', use() { const r = G.run; if (!r.rush) { A.locked(); UI.toast(`${r.need - r.got} more ${r.need - r.got > 1 ? 'fuses' : 'fuse'}`, 1.8); return; } floorDone(); } });
}
function shiftStart() {
  const r = G.run, cells = openCells().filter(c => !G.loose.some(e => e.x === c[0] && e.z === c[1])), fu = spread(cells, r.need, 7, 7); while (fu.length < r.need) { const c = pick(cells); if (!fu.includes(c)) fu.push(c); } for (const [x, z] of fu) lay('fuse', x, z); const mx = Math.max(...cells.map(c => c[2])); for (const [x, z, d] of spread(cells.filter(c => !fu.includes(c)), 7 + Math.min(6, r.floor), 3, 3)) lay('cash', x, z, { v: 5 * Math.round((10 + 30 * d / mx + 3 * r.floor) / 5) });
  const far = n => { const o = cells.filter(c => c[2] > mx * .45); return pick(o.length ? o : cells); }; for (const k of r.who) { if (k === 'mann') for (let i = 0; i < Math.min(5, 2 + (r.floor >> 1)); i++) { const c = far(); new Mannequin(i).at(c[0], c[1], rnd(TAU)); } else if (k !== 'man') { const c = far(); new { listen: Listener, moth: Moth, hands: Hands }[k]().at(c[0], c[1]); } } G.outT = rnd(14, 22); G.noTorch = false; $('torch').classList.remove('off');
  if (r.who.includes('man')) after(r.floor === 1 ? 12 : 6, () => { if (G.ai === 'off') { G.was = 'patrol'; vanish(.1); } }); const tip = r.who.map(k => HUNT[k]).filter(q => q[1]); UI.obj(shiftObj()); UI.toast(r.floor === 1 ? 'Find the fuses, then get back to the lift' : r.who.map(k => HUNT[k][0]).join(' and ') + (r.dark ? '. No lights' : '') + (tip.length === 1 ? '\n' + tip[0][1] : ''), 4.2);
}
function shiftFuse(e) {
  const r = G.run; r.got++; A.p('unlock1', 1, { wet: .1 }); A.p('switch1', .8, { r: .8 }); if (r.got < r.need) { gain(20, 'fuse'); G.nT = .6; G.nv = 4; if (M.on && G.ai === 'patrol') { G.lk = [e.x, e.z]; G.ai = 'search'; G.sT = -1; } return; }
  const p = path(cellOf(PL.x), cellOf(PL.z), 1, G.start.z); r.rush = 1; r.max = r.left = Math.round(11 + (p ? p.length : 20) * .62 + 12 * perk('watch') - Math.min(4, r.floor * .4)); gain(30, 'last fuse'); UI.obj('Get to the lift'); UI.showObj(); UI.timer(1, 'lift'); UI.toast('Run', 1.4); A.p('lever1', 1); A.p('bell', .9, { wet: .8 }); G.sq = 1; G.lampK = .05; after(.7, () => G.lampK = 1); U.uAmb.value.setRGB(.05, .006, .004);
  G.wasMan = 1; if (!M.on || G.ai !== 'chase') { M.hide(); G.was = 'chase'; G.ai = 'gone'; G.gT = 1.1; A.chase = 1; G.def.calm = 0; }
}
function shiftTick(dt) {
  const r = G.run; r.t += dt; beastTick(dt); if (G.mode !== 'play') return; if (r.who.includes('mann')) { G.outT -= dt; if (G.outT < 0) { G.outT = rnd(14, 26); torchOut(rnd(.5, 1)); } } oddNoise(dt, [['plank1', { r: .6 }], ['chain1', { r: .7 }], ['creak2', {}]]);
  let near = null, nd = 99; for (const e of G.loose) if (e.kind === 'fuse' && !e.got) { const d = Math.hypot(e.px - PL.x, e.pz - PL.z); if (d < nd) { nd = d; near = e; } } if (near && nd < 15) { r.hT = (r.hT || 0) - dt; if (r.hT < 0) { r.hT = .35 + nd * .075; A.p('tick', clamp(1.05 - nd / 15, .1, .8), { pan: panTo(near.px, near.pz), r: 1.5, wet: .3 }); } }
  const tg = r.rush ? [mid(1), mid(G.start.z)] : near && (perk('ear') || r.t - (r.lastF || 0) > 40) ? [near.px, near.pz] : null; if (r.got !== r.g0) { r.g0 = r.got; r.lastF = r.t; } const am = $('aim'); am.hidden = !tg; if (tg) am.style.transform = `rotate(${(Math.atan2(-(tg[0] - PL.x), -(tg[1] - PL.z)) - PL.yaw) * -57.3 + ARROW}deg)`;
  if (r.rush) { r.left -= dt; UI.timer(r.left / r.max); r.bT = (r.bT || 0) - dt; if (r.bT < 0) { r.bT = r.left < 6 ? .5 : 1; A.p('tom1', .8, { r: .8 }); A.p('tick', .5); } if (r.left <= 0) { G.wind = 0; kill('late'); } }
}
const ARROW = 180;
function floorDone() {
  const r = G.run, b = 40 * r.floor + Math.round(r.left) * 3; r.cash += b; A.door(.8); A.p('cash1', .7); UI.timer(null); $('aim').hidden = true; M.hide(); G.ai = 'off'; A.chase = 0; for (const q of G.beasts) q.g.visible = false; G.beasts = []; best(r); save(); const c = PERKS.filter(p => perk(p[0]) < p[3]), o = []; while (o.length < 3 && c.length) o.push(c.splice(Math.random() * c.length | 0, 1)[0]);
  const next = () => { r.floor++; PL.lock = 1; A.p('chain1', .6, { r: .6 }); fadeOut(.5, floorIn); }; UI.choice(`Floor ${r.floor} done   +$${b}`, o.map(p => [p[1], p[2], () => { r.perks[p[0]] = perk(p[0]) + 1; next(); }, PICON[p[0]] || p[0]]));
}
function best(r) { const b = G.un.best || { floor: 0, cash: 0 }, n = r.cash > b.cash; G.un.best = { floor: Math.max(b.floor, r.floor), cash: Math.max(b.cash, r.cash) }; return n; }
function runCard(e) { const r = G.run, old = G.un.best && G.un.best.cash || 0, n = best(r) || r.cash >= old && r.cash > 0; save(); $('reg').innerHTML = `<tr><th>Floor</th><th>Money</th><th>Best</th></tr><tr><td>${r.floor}</td><td>$${r.cash}</td><td>$${G.un.best.cash}</td></tr>`; $('cb').textContent = (n ? 'New best. ' : '') + (IN.touch ? 'Tap' : 'Press a key') + ' to go again'; e.className = 'on'; A.p('type1', .7, { wet: .1 }); }
function showBest() { const b = G.un && G.un.best; $('best').textContent = b && b.floor ? `floor ${b.floor}, $${b.cash}` : ''; shadeLabel(); }

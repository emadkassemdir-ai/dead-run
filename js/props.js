// Dead Run - models: furniture, fixtures, guests and the Concierge
const T = { wood: [.34, .19, .11], dark: [.12, .068, .044], brass: [1.55, 1.05, .5], cream: [1.5, 1.35, 1.1], ox: [.32, .035, .04], mustard: [.62, .36, .07], sheet: [1.05, 1, .92], black: [.03, .03, .034], steel: [.95, .97, 1], rust: [.75, .4, .24], leaf: [.16, .27, .09], olive: [.3, .32, .27], red: [1, .06, .04], porc: [1.5, 1.42, 1.32], char: [.14, .14, .155] };
const P = {
  bed(b) { b.rbox('cloth', 0, .19, .02, 1.6, .3, 2.04, T.char, { r: .03 }); b.rbox('cloth', 0, .43, .02, 1.52, .26, 1.98, T.sheet, { r: .08 }); b.rbox('cloth', 0, .5, .36, 1.68, .21, 1.38, T.sheet, { r: .1, puff: .035 }); b.rbox('cloth', 0, .56, .72, 1.72, .14, .62, T.char, { r: .06, puff: .02 }); for (const [x, y, z, w, r] of [[-.38, .64, -.74, .66, .5], [.38, .64, -.74, .66, .46], [-.34, .67, -.52, .56, .75], [.36, .66, -.5, .56, .7]]) b.rbox('cloth', x, y, z, w, .17, .42, z > -.6 ? [.9, .86, .8] : T.sheet, { r: .08, puff: .05, rx: r }); for (let i = 0; i < 4; i++) b.rbox('leather', -.66 + i * .44, .82, -1.02, .43, 1.1, .1, [.2, .15, .13], { r: .045 }); },
  stand(b) { b.model('stand', 0, 0, 0, 1); b.cyl('steel', 0, .775, 0, .07, .085, .025, T.brass, { seg: 20 }); b.cyl('steel', 0, .9, 0, .014, .014, .24, T.brass); b.cyl('cloth', 0, 1.1, 0, .1, .17, .22, T.cream, { e: .45, open: 1, seg: 24 }); },
  side(b) { b.model('side', 0, 0, 0, 1); },
  chair(b) { b.model('chair', 0, 0, 0, 1); },
  lounge(b) { b.model('lounge', 0, 0, 0, .95); },
  bench(b) { b.model('bench', 0, 0, 0, 1); },
  cabinet(b) { b.model('cabinet', 0, 0, 0, [.72, 1.1, 1]); b.model('vase', .5, .75, 0, 1); },
  sofa(b) { b.model('sofa', 0, 0, 0, 1.08); },
  plant(b, v) { b.model(v === 2 ? 'plant2' : 'plant', 0, 0, 0, 1.05); },
  counter(b) { b.box('wood', 0, .5, 0, C, 1, .84, [.13, .072, .044]); for (let i = 0; i < 12; i++) b.box('wood', -C / 2 + .1 + i * .2, .53, .43, .13, .8, .04, [.16, .09, .055]); b.box('stone', 0, 1.06, 0, C, .1, 1.02, [.13, .12, .11]); b.box('steel', 0, 1.0, .47, C, .018, .03, T.brass); b.box('white', 0, .985, .4, C, .012, .04, [1, .72, .42], { e: 1.1 }); b.box('stone', 0, .05, .44, C, .1, .03, [.13, .12, .11]); },
  table(b) { b.model('table', 0, 0, 0, 1.15); b.model('vase', 0, .85, 0, .9); },
  desk(b) { b.model('cabinet', 0, 0, 0, [.7, 1.12, 1.15]); b.box('white', -.2, .77, .06, .21, .006, .3, T.sheet, { ry: .2 }); b.box('white', .1, .772, .1, .21, .006, .3, T.cream, { ry: -.3 }); b.model('books', .55, .762, -.08, .7); },
  shelf(b) { b.model('shelf', 0, 0, 0, .75); },
  linen(b) { for (const x of [-.45, .45]) b.model('rack', x, 0, 0, .95); for (const y of [.36, .86, 1.36]) for (const x of [-.45, .45]) for (let k = 0; k < 3; k++) b.rbox('cloth', x + k * .01, y + k * .085, .01, .44, .085, .36, k & 1 ? T.sheet : T.cream, { r: .035 }); },
  washer(b) { b.box('steel', 0, .75, 0, 1.1, 1.5, .9, T.sheet); b.box('steel', 0, 1.42, .46, 1.0, .2, .03, T.dark); b.tor('steel', 0, .72, .46, .32, .05, T.steel); b.sph('white', 0, .72, .4, .29, T.black, { sz: .35 }); for (const x of [-.36, -.24]) b.cyl('steel', x, 1.42, .49, .035, .035, .04, T.red, { rx: Math.PI / 2, e: .3 }); b.box('cloth', .1, .62, .47, .3, .12, .05, T.mustard, { rz: .4 }); },
  cart(b) { b.box('steel', 0, .3, 0, .9, .04, .6, T.steel); for (const x of [-.44, .44]) for (const z of [-.29, .29]) b.cyl('steel', x, .62, z, .015, .015, .68, T.steel); b.rbox('cloth', 0, .62, 0, .86, .6, .56, [.55, .53, .46], { r: .05 }); b.rbox('cloth', .1, .94, .02, .6, .3, .46, T.sheet, { r: .13, puff: .05, ry: .3 }); b.rbox('cloth', -.2, .92, -.03, .44, .3, .4, T.cream, { r: .14, puff: .04, ry: -.4 }); for (const x of [-.36, .36]) for (const z of [-.22, .22]) b.cyl('steel', x, .1, z, .08, .08, .05, T.black, { rz: Math.PI / 2 }); },
  crate(b) { b.box('planks', 0, .45, 0, .93, .88, .93, [.95, .8, .62]); for (const y of [.07, .83]) { b.box('planks', 0, y, 0, .98, .1, .98, [.6, .5, .4]); } for (const x of [-.44, .44]) for (const z of [-.44, .44]) b.box('planks', x, .45, z, .1, .88, .1, [.6, .5, .4]); },
  pipes(b) { for (const [x, r, t] of [[-.5, .11, T.rust], [-.1, .16, T.steel], [.36, .09, T.ox]]) { b.cyl('steel', x, 1.5, 0, r, r, 3, t); for (const y of [.4, 1.7, 2.6]) b.cyl('steel', x, y, 0, r * 1.35, r * 1.35, .08, t); } b.cyl('steel', .1, 1.2, .02, .05, .05, 1.1, T.brass, { rz: Math.PI / 2 }); },
  boiler(b) { b.cyl('steel', 0, 1.25, 0, .95, .95, 2.2, T.rust, { seg: 24 }); b.sph('steel', 0, 2.3, 0, .95, T.rust, { sy: .4 }); for (const y of [.35, 1.2, 2.05]) b.cyl('steel', 0, y, 0, 1, 1, .09, T.dark, { seg: 24 }); b.box('steel', 0, .75, .9, .7, .7, .14, T.black); b.box('steel', 0, .75, .98, .5, .4, .03, [2, .5, .1], { e: 2.2 }); for (let i = 0; i < 5; i++) b.box('steel', -.2 + i * .1, .75, 1.0, .03, .42, .03, T.black); },
  suitcase(b, t = T.wood) { b.rbox('leather', 0, .24, 0, .66, .44, .21, t.map(v => v * 1.2 + .1), { r: .045 }); b.box('steel', 0, .24, 0, .665, .012, .215, T.brass); for (const x of [-.27, .27]) for (const y of [.06, .42]) b.rbox('leather', x, y, 0, .11, .1, .222, T.dark, { r: .03 }); b.tor('leather', 0, .47, 0, .07, .014, T.dark); for (const x of [-.18, .18]) b.box('steel', x, .26, .11, .06, .05, .015, T.brass); },
  pile(b) { for (const z of [-.6, .6]) { b.push(0, 0, z, 0, 1.22); P.crate(b); b.pop(); } b.push(.05, 1.1, .1, .3, 1.1); P.crate(b); b.pop(); },
  bags(b) { [[-.75, .34, .2], [0, .38, -.3], [.72, .35, .5], [-.4, .95, .7], [.38, .98, -.5], [0, 1.5, .1]].forEach(([z, y, q], i) => { b.rbox('cloth', 0, y, z, .95, .66, .82, [T.sheet, T.cream, [.55, .53, .46], T.sheet, T.cream, T.sheet][i], { r: .28, puff: .06, ry: q }); }); },
  sheet(b, v = 0) { // bed sheet on a drying line
    const k = 'sheet' + v; let g = Builder.gc[k]; if (!g) { g = new THREE.PlaneGeometry(2.36, 2.2, 40, 22); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), d = .5 - y / 2.2; P.setZ(i, (Math.sin(x * 9 + v * 2 + d * 1.5) * .05 + Math.sin(x * 21 + v) * .016) * (.35 + d) + Math.sin(x * 2 + v) * .05 * d); P.setY(i, y - .05 * Math.cos(x * 5 + v) * d - (1 - d) * .03 * Math.sin(x * 13) ** 2); } g.computeVertexNormals(); Builder.gc[k] = g; } b.geo('cloth', g, 0, 1.5, 0, [[.42, .4, .36], [.34, .33, .3], [.4, .36, .3]][v % 3], { us: 2, vs: 2 }); b.cyl('steel', 0, 2.62, 0, .008, .008, C, T.steel, { rz: Math.PI / 2, seg: 5 }); },
  phone(b) { b.cyl('wood', 0, .4, 0, .25, .2, .8, T.wood, { seg: 8 }); b.box('white', 0, .87, 0, .24, .12, .24, T.ox); b.cyl('steel', 0, .94, .03, .08, .08, .02, T.brass); b.box('white', 0, 1.0, -.04, .3, .045, .06, T.ox); b.sph('white', -.13, .97, -.04, .042, T.ox); b.sph('white', .13, .97, -.04, .042, T.ox); },
  tape(b) { b.box('wood', 0, .4, 0, .8, .8, .5, T.wood); b.box('steel', 0, .88, 0, .56, .16, .4, T.steel); for (const s of [-1, 1]) { b.cyl('white', s * .14, .975, 0, .11, .11, .02, T.black); b.cyl('steel', s * .14, .99, 0, .03, .03, .02, T.brass); } b.box('white', 0, .9, .205, .2, .06, .01, T.red, { e: .8 }); },
  gen(b) { b.box('steel', 0, .5, 0, 1.2, 1, .8, T.olive); b.cyl('steel', 0, 1.15, 0, .3, .3, .9, T.steel, { rz: Math.PI / 2 }); for (let i = -2; i < 3; i++) b.cyl('steel', i * .17, 1.15, 0, .36, .36, .04, T.brass, { rz: Math.PI / 2 }); b.box('white', .3, .6, .41, .3, .2, .02, T.mustard, { e: 1 }); },
  lever(b) { b.box('steel', 0, 1.15, -1.1, .4, .7, .14, T.olive); b.box('steel', 0, 1.4, -1.02, .3, .08, .03, T.red, { e: .8 }); },
  valve(b) { b.cyl('steel', 0, .5, -.8, .1, .1, 1, T.rust); b.cyl('steel', 0, 1.05, -.8, .15, .15, .2, T.rust); },
  coats(b) { b.cyl('steel', 0, 2.1, 0, .02, .02, 2.1, T.steel, { rz: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const x = -.92 + i * .26, k = .92 + (i * 7 % 5) * .035; b.push(x, 0, 0, Math.PI / 2 + (i * 13 % 7 - 3) * .09); b.lathe('cloth', [[.05, 2.0], [.13, 1.96], [.21, 1.88], [.2, 1.6], [.2, 1.4], [.22, 1.2 - k * .05], [.19, 1.21 - k * .05]], 0, 0, 0, T.mustard, { sz: .42 }); for (const q of [-1, 1]) b.cyl('cloth', q * .23, 1.6, 0, .065, .05, .66 * k, T.mustard, { rz: q * .07 }); b.tor('steel', 0, 2.06, 0, .035, .005, T.steel, { ry: 1.57 }); b.box('cloth', .02 + (i % 3 - 1) * .07, 1.55 + (i % 4) * .08, .088, .05, .2 + (i % 3) * .06, .012, [.05, .004, .004], { rz: .5 - i * .3 }); b.pop(); } },
  piano(b) { b.box('wood', 0, .65, -.1, 1.7, 1.3, .55, T.black); b.box('wood', 0, .72, .28, 1.7, .1, .36, T.black); for (let i = 0; i < 22; i++) b.box('white', -.76 + i * .0725, .785, .3, .066, .03, .24, T.sheet); },
  mirror(b) { b.box('wood', 0, 1.5, 0, 1.2, 1.8, .06, T.brass); b.box('marble', 0, 1.5, .035, 1.05, 1.65, .02, [.25, .28, .3]); },
  drum(b) { b.cyl('steel', 0, .45, 0, .32, .32, .9, T.rust, { seg: 18 }); for (const y of [.02, .3, .6, .88]) b.cyl('steel', 0, y, 0, .34, .34, .04, T.rust, { seg: 18 }); },
  chandelier(b) { for (const [r, y, t] of [[1.05, 2.38, .02], [.72, 2.56, .018], [.42, 2.72, .016]]) { b.tor('steel', 0, y, 0, r, t, T.brass, { rx: Math.PI / 2 }); b.tor('white', 0, y - .026, 0, r, t * .62, [1, .76, .48], { rx: Math.PI / 2, e: 1.6 }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + y; b.cyl('steel', Math.cos(a) * r, (H + y) / 2, Math.sin(a) * r, .004, .004, H - y, T.brass, { seg: 5 }); } } b.cyl('steel', 0, H - .02, 0, .3, .3, .04, T.brass, { seg: 30 }); },
  bell(b) { b.cyl('steel', 0, .015, 0, .09, .1, .03, T.dark); b.sph('steel', 0, .04, 0, .08, T.brass, { sy: .75 }); b.cyl('steel', 0, .115, 0, .012, .012, .03, T.brass); },
  parcel(b) { b.box('cloth', 0, .1, 0, .34, .2, .26, T.wood); b.box('white', 0, .1, 0, .345, .205, .03, T.ox); b.box('white', 0, .1, 0, .03, .205, .265, T.ox); },
  book(b) { b.box('cloth', 0, .03, 0, .52, .05, .38, T.ox); b.box('white', 0, .06, 0, .49, .03, .35, T.sheet); b.box('white', .08, .078, 0, .2, .003, .26, [.55, .5, .42]); },
  fuse(b) { b.cyl('white', 0, .1, 0, .05, .05, .2, T.cream); b.cyl('steel', 0, .02, 0, .056, .056, .05, T.brass); b.cyl('steel', 0, .18, 0, .056, .056, .05, T.brass); },
  key(b) { b.tor('steel', 0, .1, 0, .05, .012, T.brass); b.box('steel', .11, .1, 0, .13, .018, .016, T.brass); b.box('steel', .15, .075, 0, .016, .04, .014, T.brass); b.box('wood', -.1, .09, 0, .12, .07, .02, T.ox); },
  crank(b) { b.cyl('steel', 0, .1, 0, .025, .025, .5, T.rust, { rz: Math.PI / 2 }); b.cyl('wood', .25, .2, 0, .03, .03, .2, T.red); },
  paper(b) { b.box('white', 0, .012, 0, .24, .008, .32, T.sheet, { ry: .3, e: .06 }); },
  cell(b) { b.box('steel', 0, .15, 0, .28, .3, .2, T.olive); b.cyl('steel', -.07, .33, 0, .025, .025, .06, T.brass); b.cyl('steel', .07, .33, 0, .025, .025, .06, T.brass); b.box('white', 0, .16, .102, .16, .06, .01, [.3, 1, .5], { e: 1.4 }); }
};
function doorLeaf(b, steel, tint, lab, side, back) { // drawn facing +z; the handle side swaps on the back
  const w = 1.32, t = tint || (steel ? [.5, .52, .54] : [.17, .094, .056]), tx = steel ? 'steel' : 'wood'; if (!back) b.box(tx, 0, 1.19, 0, w, 2.38, .08, t);
  if (steel) { b.box('steel', 0, 1.02, .085, 1.1, .05, .05, [.8, .82, .84]); for (const x of [-.5, .5]) b.box('steel', x, 1.02, .06, .05, .09, .05, [.5, .5, .5]); b.box('steel', 0, .16, .045, 1.2, .24, .012, [.75, .76, .78]); }
  else { for (const x of [-.44, .44]) b.box('steel', x, 1.19, .041, .008, 2.3, .004, T.brass); b.box('steel', 0, .12, .044, 1.28, .2, .008, T.brass); const h = side * .54; b.box('steel', h, 1.06, .046, .055, .2, .012, T.brass); b.cyl('steel', h, 1.1, .075, .012, .012, .06, T.brass, { rx: Math.PI / 2 }); b.cyl('steel', h - side * .06, 1.1, .1, .011, .011, .14, T.brass, { rz: Math.PI / 2 }); b.sph('white', 0, 1.56, .044, .012, T.black, { sz: .5 }); }
  if (lab) b.plane(lab, 0, 1.75, .047, .3, .15, [1, .95, .85]);
}
// a sleeping guest, standing under a bed sheet
const sheets = {};
function guestGeo(b, i) {
  const q = i % 5, tall = .92 + (i * 7 % 6) * .03; if (!sheets[q]) {
    const prof = [[1.8, .005, .005], [1.785, .055, .06], [1.74, .092, .1], [1.67, .112, .122], [1.58, .115, .128], [1.5, .115, .12], [1.43, .15, .118], [1.37, .215, .128], [1.29, .262, .145], [1.15, .285, .162], [.95, .3, .18], [.7, .315, .205], [.45, .335, .235], [.2, .36, .27], [.02, .385, .3]], A = 64, P = [], I = [], V = [];
    prof.forEach(([y, rx, rz], r) => { const f = clamp((1.45 - y) / 1.45, 0, 1); for (let a = 0; a <= A; a++) { const t = a / A * TAU, fold = 1 + f * .13 * Math.sin(t * 7 + q * 2 + Math.sin(t * 3 + q) * 1.6) + f * .06 * Math.sin(t * 15 + q * 5 + y * 2); let x = Math.sin(t) * rx * fold, z = Math.cos(t) * rz * fold; if (y > 1.5 && Math.cos(t) > .55) { const w = Math.sin(t); if (y < 1.66 && y > 1.56) z -= .016 * Math.exp(-((Math.abs(w) - .38) ** 2) * 60); if (y < 1.6) z += .014 * Math.exp(-(w * w) * 40); } P.push(x, y, z); V.push(a / A * 2.5, y * 1.2); } });
    for (let r = 0; r < prof.length - 1; r++) for (let a = 0; a < A; a++) { const k = r * (A + 1) + a; I.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals(); sheets[q] = g;
  }
  b.geo('cloth', sheets[q], 0, 0, 0, [[.95, .91, .84], [.84, .81, .74], [.95, .88, .78], [.78, .76, .72], [.92, .9, .85]][q], { sy: tall, sx: .94 + (i % 3) * .05 });
}
// someone pressed against the back of the wallpaper: the wall itself, pushed outward
function reliefGeo(b, i, tex = 'pale') {
  const k = 'relief' + (i % 4); let g = Builder.gc[k]; if (!g) {
    g = new THREE.PlaneGeometry(C, H, 34, 42); const P = g.attributes.position, q = i % 4, dx = [0, .2, -.25, .1][q], dy = [0, -.18, .06, -.75][q], G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
    for (let n = 0; n < P.count; n++) { const x = P.getX(n) - dx, y = P.getY(n) + H / 2 - dy; let z = G(x, y, 0, 1.62, .13, .17, .19) + G(x, y, 0, 1.6, .03, .05, .035) - G(x, y, .05, 1.66, .028, .02, .03) - G(x, y, -.05, 1.66, .028, .02, .03) - G(x, y, 0, 1.5, .035, .03, .045) + G(x, y, 0, 1.15, .27, .3, .1); for (const s of [-1, 1]) { const hx = s * (.44 + q * .03), hy = 1.42 + (s > 0 ? .16 : -.05) * (q - 1); z += G(x, y, hx, hy, .085, .08, .08); for (let f = 0; f < 4; f++) z += G(x, y, hx - .09 + f * .06, hy + .13 + (f === 1 || f === 2 ? .02 : 0), .022, .07, .05); z += G(x, y, hx * .8, hy - .3, .09, .2, .045); } const e = Math.min(1, (C / 2 - Math.abs(P.getX(n))) * 6); P.setZ(n, .012 + 1.3 * Math.max(0, z) * Math.max(0, e)); }
    g.computeVertexNormals(); Builder.gc[k] = g;
  }
  b.geo(tex, g, 0, H / 2, 0, [1, .9, .86]);
}

/* ---------- the Concierge ---------- */
function faceTex() { const t = labelTex('face', 1024, 512, (c, W, h) => { // the front of the head sits a quarter of the way across
  c.fillStyle = '#e4ddd0'; c.fillRect(0, 0, W, h); c.globalAlpha = .55; c.globalCompositeOperation = 'soft-light'; c.drawImage(IMG.concretef, 0, 0, W, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; const x = W / 4, y = 226, r = Tex.seedRand(41);
  const g = c.createRadialGradient(x, y + 34, 24, x, y + 34, 130); g.addColorStop(0, 'rgba(30,10,8,.75)'); g.addColorStop(.35, 'rgba(60,24,18,.28)'); g.addColorStop(1, 'rgba(60,20,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, h);
  const crack = (px, py, a, l, w) => { c.beginPath(); c.moveTo(px, py); for (let k = 0; k < l; k++) { a += (r() - .5) * .9; px += Math.cos(a) * 11; py += Math.sin(a) * 10; c.lineTo(px, py); if (r() < .16 && w > .9) { const o = [px, py]; c.stroke(); crack(px, py, a + (r() > .5 ? .8 : -.8), l * .5, w * .55); c.beginPath(); c.moveTo(...o); c.lineWidth = w; } } c.lineWidth = w; c.strokeStyle = 'rgba(26,14,10,.9)'; c.stroke(); };
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * .6; c.lineWidth = 1.7; c.strokeStyle = 'rgba(26,14,10,.9)'; crack(x + Math.cos(a) * 40, y + 34 + Math.sin(a) * 60, a, 5 + r() * 9, 1.7); }
  c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, 38, 34, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 17, y + 18); c.lineTo(x + 17, y + 18); c.lineTo(x + 36, y + 124); c.quadraticCurveTo(x, y + 131, x - 36, y + 124); c.fill(); }); t.id = 'faceglaze'; return t; }
MATP.faceglaze = [0, .45];
const limbs = {};
function limb(b, tex, r0, r1, len, tint, o = {}) { // a sleeve or trouser leg with cloth folds gathered at the joints
  const k = [r0, r1, len, o.f || 0, o.s || 1].join(); let g = limbs[k]; if (!g) { g = new THREE.CylinderGeometry(r0, r1, len, 26, 26, true); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = .5 - y / len, a = Math.atan2(x, z), j = Math.pow(Math.abs(t * 2 - 1), 2.2), d = (o.f || .008) * (Math.sin(t * 34 + Math.sin(a + (o.s || 1)) * 3.2) * j + .7 * Math.sin(t * 13 + a * 2 + (o.s || 1) * 2)) + (o.f || .008) * .8 * Math.sin(a * 3 + t * 7), r = Math.hypot(x, z) || 1; P.setX(i, x * (1 + d / r)); P.setZ(i, z * (1 + d / r)); } g.computeVertexNormals(); limbs[k] = g; }
  b.geo(tex, g, 0, -len / 2, 0, tint, { sz: o.sz || 1, us: 3, vs: 4 * len });
}
const SUIT = [.017, .0165, .02], SATIN = [.02, .019, .022], GLOVE = [.62, .59, .54];
class Monster {
  constructor() {
    const g = this.g = new THREE.Group(), J = (p, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); p.add(q); return q; };
    this.hip = J(g, 0, 1.28, 0); this.spine = J(this.hip, 0, 0, 0);
    this.spine.add(mesh(b => {
      const pts = [[.215, -.3], [.21, -.16], [.178, 0], [.158, .12], [.166, .26], [.2, .42], [.24, .58], [.262, .7], [.262, .79], [.22, .87], [.13, .935], [.078, .97], [.072, 1.0]]; b.geo('suit', limbs.torso || (limbs.torso = (() => { const q = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(44), 40), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z) || 1, a2 = Math.atan2(x, z), d = .005 * Math.sin(y * 26 + a2 * 3) * Math.exp(-((y - .1) ** 2) * 30) + .004 * Math.sin(a2 * 7 + y * 9); P.setX(i, x * (1 + d / r)); P.setZ(i, z * (1 + d / r)); } q.computeVertexNormals(); return q; })()), 0, 0, 0, SUIT, { sz: .66, us: 5, vs: 4 });
      const strip = (tex, w, y0, y1, z, t, o) => b.geo(tex, new THREE.PlaneGeometry(w, y1 - y0, 6, 14), 0, 0, 0, t, o); const front = (tex, x0, w0, x1, w1, y0, y1, lift, t) => { const q = new THREE.PlaneGeometry(1, 1, 5, 16), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i) + .5, x = lerp(x0 + u * w0, x1 + u * w1, v), y = lerp(y0, y1, v); let r = .2; for (let k = 1; k < pts.length; k++) if (y <= pts[k][1]) { r = lerp(pts[k - 1][0], pts[k][0], (y - pts[k - 1][1]) / (pts[k][1] - pts[k - 1][1])); break; } P.setXYZ(i, x, y, Math.sqrt(Math.max(.0004, r * r - x * x)) * .66 + lift); } q.computeVertexNormals(); b.geo(tex, q, 0, 0, 0, t, { vs: 2 }); };
      front('cloth', 0, .05, 0, .12, .24, .9, .006, [.66, .64, .6]); front('suit', 0, .02, 0, .13, .24, .56, .011, SATIN); for (const q of [-1, 1]) { front('leather', q * .035, .05, q * .1, .085, .22, .66, .014, SATIN); front('leather', q * .1, .085, q * .07, .05, .66, .92, .014, SATIN); front('suit', q * .1, .14, q * .115, .13, -.28, .2, .006, SUIT); }
      front('leather', 0, .035, 0, .055, .5, .9, .02, [.02, .02, .022]); for (let i = 0; i < 3; i++) b.sph('steel', .055, .17 - i * .1, .118 + i * .008, .011, T.brass, { sz: .5 });
      for (const q of [-1, 1]) { b.push(q * .125, .7, .165, q * .2, 1); b.tor('steel', -.016, .02, 0, .012, .003, T.brass); b.box('steel', .006, -.006, 0, .046, .005, .004, T.brass, { rz: -.78 }); b.tor('steel', .016, .02, .003, .012, .003, T.brass); b.box('steel', -.006, -.006, .003, .046, .005, .004, T.brass, { rz: .78 }); b.pop(); b.sph('suit', q * .245, .76, 0, .1, SUIT, { sz: .8, sx: .95 }); }
      for (const q of [-1, 1]) { const f = new THREE.PlaneGeometry(.2, .92, 8, 16), P = f.attributes.position; for (let i = 0; i < P.count; i++) { const v = .5 - P.getY(i) / .92; P.setZ(i, -.02 * Math.sin(P.getX(i) * 34 + v * 3) * v - v * v * .1); P.setX(i, P.getX(i) * (1 - v * .35)); } f.computeVertexNormals(); b.geo('suit', f, q * .1, -.68, -.115, SUIT, { us: 2, vs: 4 }); }
      b.cyl('cloth', 0, .985, 0, .074, .08, .06, [.66, .64, .6], { seg: 24 }); b.cyl('suit', 0, 1.05, 0, .046, .056, .16, [.03, .03, .032], { seg: 18 });
    }, true));
    this.head = J(this.spine, 0, 1.12, .015);
    this.head.add(mesh(b => { const k = limbs.head || (limbs.head = (() => { const q = new THREE.SphereGeometry(.158, 48, 36), P = q.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const t = y / .158; x *= 1 - Math.max(0, -t) * .3 - Math.max(0, t) * .02; z *= 1 - Math.max(0, -t) * .16; if (z > 0) { z += .012 * Math.exp(-((t + .15) ** 2) * 9) * (1 - Math.abs(x) * 5); const e = Math.exp(-(((Math.abs(x) - .058) / .034) ** 2 + ((t - .2) / .2) ** 2)); z -= .02 * e; } y *= 1.46; P.setXYZ(i, x, y, z); } q.computeVertexNormals(); return q; })()); b.geo(faceTex(), k, 0, .19, 0, [.62, .59, .55]); }, true));
    this.arm = []; this.leg = [];
    for (const s of [-1, 1]) {
      const sh = J(this.spine, s * .275, .79, 0), el = J(sh, 0, -.57, 0), wr = J(el, 0, -.6, 0);
      sh.add(mesh(b => limb(b, 'suit', .078, .056, .6, SUIT, { f: .006, s: s + 2 }))); el.add(mesh(b => { b.sph('suit', 0, 0, 0, .056, SUIT); limb(b, 'suit', .057, .045, .56, SUIT, { f: .005, s: s + 5 }); b.cyl('cloth', 0, -.575, 0, .042, .043, .035, [.66, .64, .6], { seg: 18 }); b.sph('steel', s * .043, -.575, 0, .008, T.brass); }));
      wr.add(mesh(b => { b.geo('cloth', limbs.palm || (limbs.palm = new THREE.SphereGeometry(.055, 18, 14)), 0, -.075, 0, GLOVE, { sy: 1.5, sz: .48 }); const seg = (x, y, z, r, l, rx, rz) => { b.push(x, y, z, 0, 1, rx); b.geo('cloth', Builder.gc['cap' + r + l] || (Builder.gc['cap' + r + l] = new THREE.CapsuleGeometry(r, l, 4, 10)), 0, -l / 2, 0, GLOVE, { rz }); b.pop(); };
        for (let k = 0; k < 4; k++) { const x = -.039 + k * .026, L = [.1, .125, .12, .09][k], z = x * 1.5; seg(x, -.14, .002, .0125, L, .12, z); seg(x + z * L * 1.05, -.14 - L, .016, .0105, L * .95, .34, z * .7); seg(x + z * L * 1.8, -.14 - L * 1.9, .052, .0085, L * .8, .6, z * .4); } seg(s * -.042, -.06, .012, .0135, .09, .2, s * -.62); seg(s * -.097, -.135, .034, .0105, .08, .42, s * -.3); }));
      if (s === 1) { this.scarf = mesh(b => { b.push(0, -.16, 0); limb(b, 'cloth', .088, .082, .13, T.mustard, { f: .007, s: 9 }); b.pop(); b.box('cloth', .03, -.36, .075, .06, .24, .01, T.mustard, { rx: -.1 }); }, true); sh.add(this.scarf); this.scarf.visible = false; this.held = new THREE.Group(); this.held.position.set(0, -.2, .07); this.held.add(mesh(knobGeo)); this.held.visible = false; wr.add(this.held); }
      this.arm.push({ s, sh, el, wr }); const th = J(this.hip, s * .105, -.02, 0), kn = J(th, 0, -.62, 0);
      th.add(mesh(b => limb(b, 'suit', .1, .068, .64, SUIT, { f: .006, s: s + 7 }))); kn.add(mesh(b => { b.sph('suit', 0, 0, 0, .068, SUIT); limb(b, 'suit', .069, .056, .6, SUIT, { f: .007, s: s + 11 }); b.rbox('leather', 0, -.605, .07, .1, .085, .31, [.02, .02, .022], { r: .038 }); }));
      this.leg.push({ s, th, kn });
    }
    this.t = 0; this.pose = 'stand'; this.sp = 0; this.reach = 0; this.on = false; g.visible = false; this.x = this.z = 0; this.yaw = 0; this.tilt = 0;
  }
  at(x, z, yaw) { this.x = x; this.z = z; if (yaw !== undefined) this.yaw = yaw; this.on = true; this.g.visible = true; this.g.position.set(x, 0, z); this.g.rotation.set(0, this.yaw, 0); this.gy = this.yaw; if (!this.crawl) for (const l of this.leg) l.th.rotation.z = 0; for (const a of this.arm) a.el.rotation.z = 0; return this; }
  hide() { this.on = false; this.g.visible = false; this.crawl = this.up = false; }
  anim(dt, speed, target) {
    if (this.crawl) return this.animCrawl(dt, speed);
    this.sp = lerp(this.sp, speed, 1 - Math.exp(-dt * 8)); const v = this.sp; this.t += dt * (v > .2 ? 1.6 + v * 1.75 : .9); const t = this.t, w = clamp(v / 4.5, 0, 1), rc = this.reach = lerp(this.reach, target ?? 0, 1 - Math.exp(-dt * 6));
    this.hip.position.y = 1.28 - w * .13 + Math.abs(Math.sin(t)) * .07 * w; this.spine.rotation.x = .08 + w * .5 + rc * .25; this.spine.rotation.z = Math.sin(t) * .07 * w; this.spine.rotation.y = Math.sin(t) * .16 * w;
    this.head.rotation.x = -.05 - w * .42 - rc * .22; this.head.rotation.z = Math.sin(t * .37) * .12 + this.tilt; this.head.rotation.y = Math.sin(t * .23) * .1 * (1 - w);
    for (const a of this.arm) { const q = Math.sin(t + (a.s > 0 ? Math.PI : 0)); a.sh.rotation.x = lerp(-.1 + q * .75 * w, -1.75 + q * .22, rc); a.sh.rotation.z = a.s * lerp(.1, .26, w); a.el.rotation.x = lerp(-.28 - w * .75, -.32 + q * .15, rc); a.wr.rotation.x = lerp(.05, -.5, rc) + Math.sin(t * 2.1 + a.s) * .08; }
    for (const l of this.leg) { const q = Math.sin(t + (l.s > 0 ? 0 : Math.PI)), k = Math.cos(t + (l.s > 0 ? 0 : Math.PI)); l.th.rotation.x = -q * .85 * w - .1 * w; l.kn.rotation.x = Math.max(0, k) * 1.35 * w + .1 * w; }
    this.g.position.set(this.x, 0, this.z); let d = this.yaw - this.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.g.rotation.y += d * (1 - Math.exp(-dt * 10));
  }
  animCrawl(dt, speed) { // on all fours, along the floor or the ceiling
    this.sp = lerp(this.sp, speed, 1 - Math.exp(-dt * 8)); const v = this.sp, w = clamp(v / 2, .15, 1); this.t += dt * (1 + v * 2.6); const t = this.t; this.hip.position.y = .56 + Math.sin(t * 2) * .02; this.spine.rotation.set(1.42 + Math.sin(t) * .04, Math.sin(t) * .12, Math.sin(t) * .1); this.head.rotation.set(-1.05 + Math.sin(t * .7) * .08, Math.sin(t * .31) * .2, Math.sin(t * .43) * .5 + this.tilt);
    for (const a of this.arm) { const q = Math.sin(t + (a.s > 0 ? Math.PI : 0)) * w; a.sh.rotation.set(-1.75 + q * .6, 0, a.s * .85); a.el.rotation.set(-.55 - q * .35, 0, a.s * -.75); a.wr.rotation.set(-.9, 0, 0); }
    for (const l of this.leg) { const q = Math.sin(t + (l.s > 0 ? 0 : Math.PI)) * w; l.th.rotation.set(-1.25 + q * .5, 0, l.s * .75); l.kn.rotation.set(2.05 - q * .35, 0, 0); }
    this.g.position.set(this.x, this.up ? H : 0, this.z); let d = this.yaw - (this.gy ?? this.yaw); d = Math.atan2(Math.sin(d), Math.cos(d)); this.gy = (this.gy ?? this.yaw) + d * (1 - Math.exp(-dt * 10)); this.g.rotation.set(0, this.gy, this.up ? Math.PI : 0);
  }
}
function knobGeo(b) { b.sph('steel', 0, 0, .03, .045, T.brass, { seg: 18 }); b.cyl('steel', 0, 0, -.02, .02, .024, .07, T.brass, { rx: Math.PI / 2 }); b.cyl('steel', 0, 0, -.055, .05, .054, .012, T.brass, { rx: Math.PI / 2 }); }

const RUB = [];
function rubble(b, tex, x, y, z, r, tint, k) { // broken plaster: a squashed, faceted lump
  if (!RUB.length) for (let q = 0; q < 5; q++) { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, rn = Tex.seedRand(31 + q * 97), m = {}; for (let i = 0; i < P.count; i++) { const id = [P.getX(i), P.getY(i), P.getZ(i)].map(n => n.toFixed(2)).join(), s = m[id] || (m[id] = .6 + rn() * .6); P.setXYZ(i, P.getX(i) * s, P.getY(i) * s * .42, P.getZ(i) * s); } g.computeVertexNormals(); RUB.push(g); }
  b.geo(tex, RUB[k % 5], x, y, z, tint, { sx: r, sy: r, sz: r * .8, ry: k * 1.7, rx: (k % 7) * .06 });
}
function cable(b, x0, y0, z0, x1, y1, z1, sag) { const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10; p.push(V3(lerp(x0, x1, t), lerp(y0, y1, t) - Math.sin(t * Math.PI) * sag, lerp(z0, z1, t))); } b.geo('leather', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 16, .011, 5), 0, 0, 0, T.black); }

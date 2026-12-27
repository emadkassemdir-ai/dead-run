// Dead Run - renderer: procedural textures, lighting shader, geometry builder, particles
const C = 2.4; let H = 3.0;                       // cell size and ceiling height in metres
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- textures ---------- */
const IMG = {}, MODEL = {};
const PHOTOS = 'red green gold pale panel marble stone carpet carpetB concrete concretef tile tileW brick metal plaster floorwood wood steel cloth suit leather planks white slab d_mould d_stain d_leak d_crack d_hand d_claw d_hole d_rubble d_dirt detail tileP stonew moss plankw plankf pane skin bark wing'.split(' ');
const PACK = 15171897; // bytes in the data files, for the loading figure
let got = 0; const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pack = async (f, tick) => { // one JSON file of base64 assets, with progress
  const r = await fetch('data/' + f); if (!r.ok) throw new Error(f); if (!r.body) return r.json(); const rd = r.body.getReader(), parts = []; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; tick(Math.min(.97, got / PACK)); } return JSON.parse(await new Blob(parts).text());
};
const loadAssets = async tick => { // scanned furniture and photographed surfaces, all CC0
  const [m, t1, t2, sn] = await Promise.all(['models.json', 'surfaces.json', 'furniture.json', 'sounds.json'].map(f => pack(f, tick))), tx = Object.assign({}, t1, t2), dec = (b, T) => new T(bytes(b).buffer), names = new Set(PHOTOS.flatMap(n => [n, n + '_n']).concat(['ph0', 'ph1', 'ph2', 'ph3']));
  for (const k in m) MODEL[k] = m[k].map(q => { const g = new THREE.BufferGeometry(), P = dec(q.p, Int16Array); g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from(P, v => v / 8000), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from(dec(q.n, Int8Array), v => v / 127), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(dec(q.u, Float32Array), 2)); g.setIndex(new THREE.BufferAttribute(dec(q.i, Uint16Array), 1)); if (q.t) { names.add('m_' + q.t); names.add('m_' + q.t + '_n'); } return { g, t: q.t ? 'm_' + q.t : 'white', art: q.art }; });
  A.raw = sn; await Promise.all([...names].filter(k => tx[k]).map(k => new Promise(r => { const i = new Image(), u = URL.createObjectURL(new Blob([bytes(tx[k])], { type: 'image/webp' })); i.onload = () => { IMG[k] = i; URL.revokeObjectURL(u); r(); }; i.onerror = r; i.src = u; })));
};
const Tex = { // every surface is a baked pair: colour, and normal (red, green) with roughness (blue)
  cache: {}, serial: 0,
  seedRand(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; },
  tex(c) { const t = new THREE.Texture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; },
  get(name) {
    let t = this.cache[name]; if (!t) {
      let i = IMG[name] || IMG.white; if (name.startsWith('ph')) { const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'saturation'; g.globalAlpha = .55; g.fillStyle = '#777'; g.fillRect(0, 0, 384, 256); i = c; }
      t = this.cache[name] = { map: this.tex(i), nor: IMG[name + '_n'] ? this.tex(IMG[name + '_n']) : this.get('white').nor, own: !!IMG[name + '_n'] };
    } t.used = this.serial; return t;
  },
  sweep() { for (const k in this.cache) { const t = this.cache[k]; if (t.keep || t.used >= this.serial - 1) continue; t.map.dispose(); if (t.own) t.nor.dispose(); } } // three.js uploads them again if they are needed
};
// small one-off label textures (door numbers, paintings, marks, clock faces)
const labelCache = {};
function labelTex(key, w, h, draw) {
  if (labelCache[key]) return labelCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = Tex.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return labelCache[key] = { map: t, nor: Tex.get('white').nor };
}

/* ---------- lighting ---------- */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const U = {
  tL0: { value: null }, tL1: { value: null }, uSize: { value: new THREE.Vector2(1, 1) }, uG0: { value: 1 }, uG1: { value: 1 }, uAmb: { value: new THREE.Color(.02, .02, .025) },
  uCam: { value: V3() }, uFP: { value: V3() }, uFD: { value: V3(0, 0, 1) }, uFI: { value: 1 }, tSM: { value: null }, uSV: { value: new THREE.Matrix4() }, uShd: { value: 1 },
  uMon: { value: V3(0, -99, 0) }, uMonR: { value: 8 }, uDP: { value: V3(0, -99, 0) }, uDC: { value: new THREE.Color(1, .5, .2) }, uDR: { value: 0 }, uEP: { value: V3(0, -99, 0) }, uEC: { value: new THREE.Color(1, .5, .2) }, uER: { value: 0 },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uLC: { value: [0, 1, 2, 3].map(() => V3()) },
  tR: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uRf: { value: 0 }, uBP: { value: V3(0, -99, 0) }, uBC: { value: V3() }, tDt: { value: null }, uFar: { value: 11 }, uRip: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uFog: { value: new THREE.Color(.01, .008, .01) }, uFogD: { value: .045 }, uTime: { value: 0 }, uBr: { value: 0 }
};
const COMMON_GLSL = `
uniform sampler2D tL0,tL1,tSM; uniform vec2 uSize; uniform float uG0,uG1,uFI,uMonR,uDR,uER,uTime,uShd; uniform vec3 uCam,uFP,uFD,uMon,uDP,uDC,uEP,uEC; uniform mat4 uSV;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float linz(float d){ return 2.*.12*24./(24.+.12-(d*2.-1.)*(24.-.12)); }
float shadowAt(vec3 p,float rot,float soft){ if(uShd<.5) return 1.; vec4 q=uSV*vec4(p,1.); if(q.w<=0.) return 0.; vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.) return 0.; float z=q.w; float sh=0.; float c=cos(rot),n=sin(rot); mat2 m=mat2(c,n,-n,c); float r=soft;
 sh+=smoothstep(z-.06,z-.02,linz(texture2D(tSM,s.xy+m*vec2(.35,.1)*r).r)); sh+=smoothstep(z-.06,z-.02,linz(texture2D(tSM,s.xy+m*vec2(-.6,.45)*r).r)); sh+=smoothstep(z-.06,z-.02,linz(texture2D(tSM,s.xy+m*vec2(.15,-.85)*r).r)); sh+=smoothstep(z-.06,z-.02,linz(texture2D(tSM,s.xy+m*vec2(-.35,-.3)*r).r)); sh+=smoothstep(z-.06,z-.02,linz(texture2D(tSM,s.xy+m*vec2(.85,-.35)*r).r)); return sh*.2; }
vec3 lampAt(vec2 xz){ vec3 a=texture2D(tL0,xz/uSize).rgb,b=texture2D(tL1,xz/uSize).rgb; return a*a*uG0+b*b*uG1; }
float cone(vec3 d){ float k=dot(d,uFD); return smoothstep(.845,.94,k)*(.3+.7*smoothstep(.935,.993,k)); }
float dread(vec3 p){ return mix(.03,1.,smoothstep(uMonR*.22,uMonR,distance(p.xz,uMon.xz))); }`;
const VS = `
attribute vec4 aTint; varying vec2 vUv; varying vec3 vW, vN; varying vec4 vT; uniform float uTime, uBr;
void main(){ vUv=uv; vT=aTint; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal);
 if(uBr>0.) w.xyz+=vN*sin(uTime*1.7+w.x*.8+w.z*.8)*.09*uBr*step(.05,w.y)*step(w.y,2.95);
 vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `
precision highp float;
uniform sampler2D tMap,tNor,tR; uniform float uRs,uMt,uRf,uFogD; uniform vec2 uRes; uniform vec3 uAmb,uFog,uBP,uBC; uniform sampler2D tDt; uniform float uFar; uniform vec4 uRip[10]; uniform vec4 uLP[4]; uniform vec3 uLC[4]; varying vec2 vUv; varying vec3 vW,vN; varying vec4 vT;
`+COMMON_GLSL+`
vec3 pn(vec3 N,vec2 t){ vec3 q0=dFdx(vW),q1=dFdy(vW); vec2 s0=dFdx(vUv),s1=dFdy(vUv); float det=s0.x*s1.y-s1.x*s0.y; if(abs(det)<1e-14) return N; float g=sign(det);
 vec3 T=normalize((q0*s1.y-q1*s0.y)*g+1e-7),B=normalize((q1*s0.x-q0*s1.x)*g+1e-7); return normalize(T*t.x+B*t.y+N*sqrt(max(.05,1.-dot(t,t)))); }
vec3 F(vec3 f0,float c){ return f0+(1.-f0)*pow(1.-c,5.); }
void brdf(vec3 L,vec3 col,vec3 N,vec3 V,float a,vec3 f0,vec3 dc,float nv,inout vec3 o){ float nl=dot(N,L); if(nl<=0.) return; vec3 Hh=normalize(L+V); float nh=max(dot(N,Hh),0.),vh=max(dot(V,Hh),0.),a2=a*a; float d=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*d*d); float k=(a+1.)*(a+1.)*.125; float G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.); vec3 f=F(f0,vh); o+=col*nl*(dc*(1.-f)+f*min(D*G,24.)); }
void main(){
 vec4 tx=texture2D(tMap,vUv); 
#ifndef DECAL
 if(tx.a<.4) discard;
#endif
 vec3 nr=texture2D(tNor,vUv).rgb; vec3 G=normalize(vN); if(!gl_FrontFacing) G=-G; vec3 N=pn(G,nr.xy*2.-1.); float ro=clamp(nr.b*uRs,.045,1.); float a=max(ro*ro,.004);
 vec3 al=pow(tx.rgb,vec3(2.2))*vT.rgb; vec2 du=abs(G.y)>.6?vW.xz:(abs(G.x)>.6?vW.zy:vW.xy); vec3 dt=texture2D(tDt,du*1.9).rgb; float dk=1.-smoothstep(2.,6.,length(uCam-vW)); al*=1.+(dt.b-.5)*1.5*dk; N=normalize(N+vec3(dt.x-.5,0.,dt.y-.5)*.55*dk*(1.-abs(G.y)*.4)); vec3 f0=mix(vec3(.04),min(al*1.5,1.),uMt)*smoothstep(0.,.012,max(tx.r,max(tx.g,tx.b))),dc=al*(1.-uMt);
#ifdef WATER
 { vec2 p=vW.xz; vec2 a1=texture2D(tNor,p*.055+uTime*vec2(.006,.009)).xy-.5,b1=texture2D(tNor,p*.09-uTime*vec2(.01,.005)).xy-.5,rp=vec2(0.); for(int i=0;i<10;i++){ vec2 q=p-uRip[i].xy; float l=length(q),t=uTime-uRip[i].z; if(t<4.){ float w=t*1.25; float e=(l-w)*2.6; rp+=q/max(l,.05)*cos((l-w)*15.)*exp(-e*e)*exp(-t*.9)*uRip[i].w; } } N=normalize(vec3((a1.x+b1.x)*.16+rp.x*.55,1.,(a1.y+b1.y)*.16+rp.y*.55)); ro=.06; a=.004; al=vec3(.0025,.0055,.0055)+vec3(.05,.075,.075)*min(dot(rp,rp)*1.6,1.); f0=vec3(.04); dc=al; }
#endif
 vec3 V=uCam-vW; float dl=length(V); V/=dl; float nv=max(dot(N,V),.03); float md=dread(vW); vec3 c=vec3(0.);
 // lamps: soft baked light with occlusion, plus sharp highlights from the nearest four
 vec3 L=lampAt(vW.xz+G.xz*.5); float up=G.y; float vert=up<-.5?.26:up>.5?1.:mix(.75,1.15,smoothstep(.2,2.6,vW.y)); float wrap=.62+.38*dot(N,normalize(vec3(.2,.9,.15)+G*.6)); vec3 dif=L*vert*wrap*2.3*md; c+=dif*(dc+f0*(1.-ro)*.35);
 float vis=clamp(dot(L,vec3(1.4)),0.,1.)*md; for(int i=0;i<4;i++){ vec3 d=uLP[i].xyz-vW; float l=length(d); float at=clamp(1.-l/9.,0.,1.); vec3 o=vec3(0.); brdf(d/l,uLC[i]*uLP[i].w*at*at*2.2,N,V,max(a,.012),f0,vec3(0.),nv,o); c+=o*vis; }
 vec3 amb=uAmb*(.8+.4*up); c+=amb*1.4*(dc+f0*.6);
 // torch
 vec3 fd=vW-uFP; float fl=length(fd); fd/=fl; float cn=cone(fd)*uFI; if(cn>.001){ float at=cn*17./(1.5+.5*fl+.78*fl*fl)*smoothstep(uFar,uFar*.45,fl)*smoothstep(0.,.5,fl); float sh=shadowAt(vW+G*.035,ign(gl_FragCoord.xy)*6.283,.0022); brdf(-fd,vec3(1.,.965,.9)*at*sh,N,V,a,f0,dc,nv,c); }
 { vec3 q=uBP-vW; float l=length(q); q/=max(l,.01); c+=uBC*dc*(.45+.55*max(dot(N,q),0.))/(1.+l*l*.9)*smoothstep(7.,1.,l); } // light bounced off whatever the torch is hitting
 // moving lights: fire, touch, his face
 vec3 d1=uDP-vW; float l1=length(d1); float k1=clamp(1.-l1/max(uDR,.01),0.,1.); if(k1>0.) brdf(d1/l1,uDC*k1*k1*4.,N,V,max(a,.02),f0,dc,nv,c); vec3 d2=uEP-vW; float l2=length(d2); float k2=clamp(1.-l2/max(uER,.01),0.,1.); if(k2>0.){ brdf(d2/l2,uEC*k2*k2*4.,N,V,max(a,.02),f0,dc,nv,c); c+=uEC*k2*k2*.35*dc; }
#ifdef REFL
 if(uRf>.5){ vec2 s=gl_FragCoord.xy/uRes; s.y=1.-s.y; vec2 w=(N.xz-G.xz)*vec2(.05,.09); float b=ro*.022; float r=ign(gl_FragCoord.xy)*6.283; vec2 o=vec2(cos(r),sin(r))*b; vec3 rf=texture2D(tR,s+w+o).rgb+texture2D(tR,s+w-o).rgb+texture2D(tR,s+w+o.yx*vec2(-1.,1.)*.6).rgb; float sm=1.-ro; c+=rf*.333*F(vec3(.055),nv)*sm*sm*1.5; }
#endif
 c+=al*vT.a*5.; float f=1.-exp(-uFogD*uFogD*dl*dl); c*=1.-f*(1.-min(vT.a,.55));
#ifdef WATER
 gl_FragColor=vec4(min(c,60.),.95);
#elif defined(DECAL)
 gl_FragColor=vec4(min(c,60.),tx.a*(1.-vT.a));
#else
 gl_FragColor=vec4(min(c,60.),1.);
#endif
 }`;
const matCache = {};
const MATP = { skin: [0, .8], steel: [1, .9], metal: [.85, .9], leather: [0, .9], white: [0, .75], suit: [0, 1] }; // [metalness, roughness scale]
function material(tex, side, refl) {
  const dec = typeof tex === 'string' && tex.startsWith('d_'), wat = tex === 'water';
  const str = typeof tex === 'string', key = (str ? tex : tex.id) + (side || '') + (refl || ''); if (str) Tex.get(tex); if (matCache[key]) return matCache[key];
  const t = str ? Tex.get(tex) : tex, p = MATP[str ? tex : tex.id] || [0, 1];
  return matCache[key] = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: side || THREE.FrontSide, defines: wat ? { REFL: 1, WATER: 1 } : refl ? { REFL: 1 } : dec ? { DECAL: 1 } : {}, transparent: dec || wat, depthWrite: !dec && !wat, polygonOffset: dec, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: Object.assign({ tMap: { value: t.map }, tNor: { value: t.nor }, uMt: { value: p[0] }, uRs: { value: p[1] } }, U) });
}

/* ---------- geometry builder ---------- */
class Builder {
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); this.st = []; }
  push(x, y, z, ry = 0, s = 1, rx = 0) {
    this.st.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(s, s, s))); return this;
  }
  pop() { this.m = this.st.pop(); return this; }
  geo(tex, g, x, y, z, tint = [1, 1, 1], o = {}) {
    const k = typeof tex === 'string' ? tex : (tex.id || (tex.id = 'c' + Math.random())); const b = this.b[k] || (this.b[k] = { tex, p: [], n: [], u: [], t: [], i: [] });
    const e = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
    const M = this.m.clone().multiply(e), N = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), base = b.p.length / 3, P = g.attributes.position, Q = g.attributes.normal, W = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); b.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); b.n.push(v.x, v.y, v.z);
      b.u.push(W.getX(i) * (o.us || 1), W.getY(i) * (o.vs || 1)); b.t.push(tint[0], tint[1], tint[2], o.e || 0);
    }
    if (g.index) for (const q of g.index.array) b.i.push(base + q); else for (let i = 0; i < P.count; i++) b.i.push(base + i);
    return this;
  }
  box(tex, x, y, z, w, h, d, tint, o = {}) {
    const k = `b${w}_${h}_${d}`; let g = Builder.gc[k];
    if (!g) {
      g = new THREE.BoxGeometry(w, h, d); const u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) u.setXY(f * 4 + i, u.getX(f * 4 + i) * D[f][0] * .6, u.getY(f * 4 + i) * D[f][1] * .6);
      Builder.gc[k] = g;
    }
    return this.geo(tex, g, x, y, z, tint, o);
  }
  cyl(tex, x, y, z, rt, rb, h, tint, o = {}) { const s = o.seg || 12, k = `c${rt}_${rb}_${h}_${s}_${o.open || 0}`; return this.geo(tex, Builder.gc[k] || (Builder.gc[k] = new THREE.CylinderGeometry(rt, rb, h, s, 1, !!o.open)), x, y, z, tint, o); }
  sph(tex, x, y, z, r, tint, o = {}) { const s = o.seg || 14, k = `s${r}_${s}`; return this.geo(tex, Builder.gc[k] || (Builder.gc[k] = new THREE.SphereGeometry(r, s, Math.ceil(s * .7))), x, y, z, tint, o); }
  tor(tex, x, y, z, r, t, tint, o = {}) { const k = `t${r}_${t}`; return this.geo(tex, Builder.gc[k] || (Builder.gc[k] = new THREE.TorusGeometry(r, t, 10, r > .3 ? 72 : 24)), x, y, z, tint, o); }
  lathe(tex, pts, x, y, z, tint, o = {}) { return this.geo(tex, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 16), x, y, z, tint, o); }
  plane(tex, x, y, z, w, h, tint, o = {}) { const k = `p${w}_${h}`; return this.geo(tex, Builder.gc[k] || (Builder.gc[k] = new THREE.PlaneGeometry(w, h)), x, y, z, tint, o); }
  rbox(tex, x, y, z, w, h, d, tint, o = {}) { // box with soft, padded edges
    const r = o.r || .06, k = `r${w}_${h}_${d}_${r}`; let g = Builder.gc[k]; if (!g) { g = new THREE.BoxGeometry(w, h, d, 7, 5, 7); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = [N.getX(i), N.getY(i), N.getZ(i)]; const uu = Math.abs(n[0]) > .5 ? [v.z, v.y] : Math.abs(n[1]) > .5 ? [v.x, v.z] : [v.x, v.y]; U.setXY(i, uu[0] * 1.2, uu[1] * 1.2); c.set(clamp(v.x, r - w / 2, w / 2 - r), clamp(v.y, r - h / 2, h / 2 - r), clamp(v.z, r - d / 2, d / 2 - r)); const q = v.clone().sub(c), l = q.length() || 1; if (Math.abs(n[1]) > .5 && o.puff) c.y += Math.sign(n[1]) * o.puff * (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.z / d) ** 2); q.multiplyScalar(1 / l); P.setXYZ(i, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); N.setXYZ(i, q.x, q.y, q.z); } Builder.gc[k] = g; } return this.geo(tex, g, x, y, z, tint, o);
  }
  model(name, x, y, z, s = 1, o = {}) { const t = Array.isArray(s) ? s : [s, s, s]; for (const p of MODEL[name] || []) this.geo(p.art && o.art ? o.art : p.t, p.g, x, y, z, o.tint || [1, 1, 1], { ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, sx: t[0], sy: t[1], sz: t[2] }); return this; }
  build(dbl) {
    const G = new THREE.Group();
    for (const k in this.b) {
      const b = this.b[k], g = new THREE.BufferGeometry(), fl = k.startsWith('F:'), thin = /leaves|fringe/.test(k); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(b.t, 4)); g.setIndex(b.i);
      const m = new THREE.Mesh(g, material(fl ? k.slice(2) : b.tex, dbl || thin ? THREE.DoubleSide : undefined, fl)); if (thin) m.layers.set(1); if (fl || k.startsWith('d_')) m.layers.set(2); if (k.startsWith('d_')) m.renderOrder = 2; if (k === 'F:water') m.renderOrder = 3; G.add(m);
    }
    return G;
  }
}
Builder.gc = {};
const mesh = (f, dbl) => { const b = new Builder(); f(b); return b.build(dbl); };

/* ---------- light baking (2D, with wall shadows) ---------- */
const LT = 4; // light texels per cell
function bakeLights(W, D, solid, lamps) {
  const w = W * LT, h = D * LT, out = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)], acc = [new Float32Array(w * h * 3), new Float32Array(w * h * 3)];
  for (const L of lamps) {
    const A = acc[L.g || 0], R = (L.r || 4.6) * 1.12, lx = L.x + .5, lz = L.z + .5;
    const x0 = Math.max(0, Math.floor((lx - R) * LT)), x1 = Math.min(w - 1, Math.ceil((lx + R) * LT)), z0 = Math.max(0, Math.floor((lz - R) * LT)), z1 = Math.min(h - 1, Math.ceil((lz + R) * LT));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const px = (x + .5) / LT, pz = (z + .5) / LT, dx = px - lx, dz = pz - lz, d = Math.hypot(dx, dz); if (d > R) continue;
      const n = Math.ceil(d * 5); let vis = 1;
      for (let i = 1; i < n; i++) { const t = i / n; if (solid(Math.floor(lx + dx * t), Math.floor(lz + dz * t))) { vis = 0; break; } }
      if (!vis) continue;
      const k = (1 - d / R) ** 1.7 * (L.i || 1), i = (z * w + x) * 3; A[i] += L.c[0] * k; A[i + 1] += L.c[1] * k; A[i + 2] += L.c[2] * k;
    }
  }
  return acc.map((A, q) => {
    // one blur pass softens shadow edges
    const o = out[q];
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
      const i = (z * w + x);
      for (let c = 0; c < 3; c++) {
        let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; if (solid(X / LT | 0, Z / LT | 0)) continue; s += A[(Z * w + X) * 3 + c]; n++; }
        o[i * 4 + c] = clamp(Math.sqrt(n ? s / n : 0) * 200, 0, 255);
      }
      o[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(o, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  });
}

/* ---------- particles (fire, steam, dust, embers) ---------- */
class Particles {
  constructor(n = 420) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ l: 0, m: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, s: 1, c: [1, 1, 1], a: 1, g: 0 }));
    const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.K = new Float32Array(n * 4); this.S = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.K, 4)); g.setAttribute('sz', new THREE.BufferAttribute(this.S, 1));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: this.un = { uH: { value: 500 } },
      vertexShader: `attribute vec4 col; attribute float sz; varying vec4 vC; uniform float uH; void main(){ vC=col; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(sz*uH/max(-p.z,.2),260.); }`,
      fragmentShader: `precision mediump float; varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); a*=a; vec3 c=vC.rgb*vC.rgb; gl_FragColor=vec4(c*a*abs(vC.a)*(vC.a<0.?3.2:.35),a*max(vC.a,0.)*.6); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  emit(o) { const p = this.d[this.i = (this.i + 1) % this.n]; Object.assign(p, { vx: 0, vy: 0, vz: 0, s: .3, g: 0, a: 1, gr: 0, c: [1, 1, 1] }, o); p.m = p.l; }
  fire(x, y, z, k = 1, r = .4) {
    if (Math.random() < k) this.emit({ x: x + rnd(-r, r), y, z: z + rnd(-r, r), vy: rnd(.9, 2.1), vx: rnd(-.2, .2), vz: rnd(-.2, .2), l: rnd(.4, .95), s: rnd(.35, .8), gr: -.3, c: pick([[1, .42, .08], [1, .62, .16], [.9, .22, .04]]), a: -.95 });
    if (Math.random() < k * .15) this.emit({ x: x + rnd(-r, r), y: y + 1, z: z + rnd(-r, r), vy: rnd(1, 2.4), vx: rnd(-.6, .6), vz: rnd(-.6, .6), l: rnd(.8, 1.8), s: .05, c: [1, .7, .3], a: -1.5 });
  }
  steam(x, y, z, vx = 0, vz = 0, vy = 1.2) { this.emit({ x: x + rnd(-.1, .1), y, z: z + rnd(-.1, .1), vx: vx + rnd(-.3, .3), vz: vz + rnd(-.3, .3), vy: vy * rnd(.6, 1.3), l: rnd(.6, 1.2), s: .35, gr: 1.1, c: [.5, .5, .5], a: .5 }); }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const p = this.d[i]; if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy += p.g * dt; p.s = Math.max(.01, p.s + p.gr * dt); }
      const k = p.l > 0 ? Math.min(1, p.l / p.m * 1.6) * Math.min(1, (p.m - p.l) * 8 + .15) : 0;
      this.P[i * 3] = p.x; this.P[i * 3 + 1] = p.l > 0 ? p.y : -99; this.P[i * 3 + 2] = p.z; this.K.set([p.c[0], p.c[1], p.c[2], p.a * k], i * 4); this.S[i] = p.s;
    }
    for (const k of ['position', 'col', 'sz']) this.g.attributes[k].needsUpdate = true;
  }
}

/* ---------- renderer ---------- */
const FSQ = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
function bloodTex() { // thick at the edges, running downwards
  const N = 256, D = new Uint8Array(N * N * 4), r = Tex.seedRand(77), g = [4, 9, 21, 47].map(n => { const a = new Float32Array((n + 2) * (n * 3 + 2)).map(() => r()); return { n, a }; }), nz = (o, u, v) => { const X = u * o.n, Y = v * o.n * .8, x = X | 0, y = Y | 0, f = X - x, q = Y - y, w = o.n + 2, s = f * f * (3 - 2 * f), t = q * q * (3 - 2 * q), A = o.a; return (A[y * w + x] * (1 - s) + A[y * w + x + 1] * s) * (1 - t) + (A[(y + 1) * w + x] * (1 - s) + A[(y + 1) * w + x + 1] * s) * t; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, dx = u - .5, dy = v - .5, e = Math.min(1, Math.hypot(dx, dy * .85) * 1.75), dr = nz(g[2], u, v * .12) * .5 + nz(g[3], u, v * .1) * .3; const b = nz(g[0], u, v) * .38 + nz(g[1], u, v) * .3 + nz(g[3], u, v) * .1 + dr * .3 * v; const k = Math.max(0, Math.min(1, b * .75 + e * .62 - .22)); D.set([k * 255, 0, 0, 255], (y * N + x) * 4); }
  const t = new THREE.DataTexture(D, N, N); t.flipY = true; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
const R = {
  tier: 2, q: 1,
  init(canvas) {
    try { const g = (localStorage.getItem('deadrun-gfx') || '').split(',').map(Number); if (g.length === 2 && g[1] >= .4) { this.tier = g[0]; this.q = Math.min(1, g[1]); } } catch (e) { }
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setPixelRatio(1); const gl = r.getContext(); this.half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0, 0, 0); this.cam = new THREE.PerspectiveCamera(74, 1, .06, 90); this.cam.rotation.order = 'YXZ'; this.cam.layers.enable(1); this.cam.layers.enable(2); this.scene.add(this.cam); this.mc = this.cam.clone(); this.mc.layers.set(0); this.mc.layers.enable(1);
    this.lc = new THREE.PerspectiveCamera(66, 1, .12, 24); this.sm = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.tSM.value = this.sm.depthTexture; this.sMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.fx = new Particles(); this.scene.add(this.fx.mesh);
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: this.half, depthBuffer: false }, o)); this.mir = rt({ depthBuffer: true }); U.tR.value = this.mir.texture; this.hf = rt(); this.hb = rt(); this.bl = [rt(), rt(), rt(), rt()]; this.mkMain();
    this.ps = new THREE.Scene(); this.pc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.pq.frustumCulled = false; this.ps.add(this.pq);
    const mk = (u, f, d) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: FSQ, fragmentShader: 'precision highp float; varying vec2 v;\n' + f, defines: d || {} });
    // half resolution: ambient occlusion, and light scattered by the dust in the air
    this.hu = Object.assign({ tD: { value: null }, uIVP: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 }, uDens: { value: .03 }, uFr: { value: 0 } }, U);
    this.hm = mk(this.hu, COMMON_GLSL + `uniform sampler2D tD; uniform mat4 uIVP; uniform vec2 uPx; uniform float uK,uDens,uFr;
     vec3 wp(vec2 u){ u=(floor(u/uPx)+.5)*uPx; vec4 p=uIVP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.); return p.xyz/p.w; }
     void main(){ vec3 p=wp(v); vec3 d=p-uCam; float l=length(d); d/=l; vec3 px=wp(v+vec2(uPx.x,0.))-p,mx=p-wp(v-vec2(uPx.x,0.)),py=wp(v+vec2(0.,uPx.y))-p,my=p-wp(v-vec2(0.,uPx.y)); vec3 n=normalize(cross(dot(px,px)<dot(mx,mx)?px:mx,dot(py,py)<dot(my,my)?py:my));
      float j=ign(gl_FragCoord.xy+uFr*5.588); float oc=0.; float r=min(.55*uK/l,.22); for(int i=0;i<AOS;i++){ float a=(float(i)+j)*2.39996,q=(float(i)+.6)/float(AOS); vec3 e=wp(v+vec2(cos(a)*uPx.x/uPx.y,sin(a))*r*q)-p; float m=dot(e,e); oc+=max(dot(n,e)-.012*l,0.)/(m+.004)*smoothstep(.36,0.,m); } float ao=max(0.,1.-oc*.21*10./float(AOS));
      vec3 f=vec3(0.); float mxl=min(l,15.),st=mxl/float(VS); for(int i=0;i<VS;i++){ vec3 q=uCam+d*st*(float(i)+j); vec3 g=lampAt(q.xz)*(.35+.65*smoothstep(.3,3.,q.y))*.3; vec3 t=q-uFP; float tl=length(t); float c=cone(t/tl)*uFI; if(c>.01) g+=vec3(1.,.97,.92)*c*shadowAt(q,j*6.28,.002)*1.5/(1.+.5*tl+.35*tl*tl)*smoothstep(.2,1.4,tl); g*=dread(q); float k=clamp(1.-distance(q,uDP)/max(uDR,.01),0.,1.); g+=uDC*k*k*.8; f+=g*st; }
      gl_FragColor=vec4(f*uDens,ao); }`, this.tier > 1 ? { AOS: 10, VS: 10 } : { AOS: 6, VS: 6 });
    // clears the sampling noise without smearing across edges
    this.su = { t: { value: this.hf.texture }, tD: { value: null }, uHp: { value: new THREE.Vector2() } }; this.sb = mk(this.su, `uniform sampler2D t,tD; uniform vec2 uHp; float z(vec2 u){ u=(floor(u/uHp*2.)+.5)*uHp*.5; return .06*90./(90.-texture2D(tD,u).r*(90.-.06)); }
     void main(){ float c=z(v); vec4 s=vec4(0.); float w=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 u=v+(vec2(float(x),float(y))-1.5)*uHp; float k=exp(-abs(z(u)-c)/c*30.)+1e-4; s+=texture2D(t,u)*k; w+=k; } gl_FragColor=s/w; }`);
    this.bu = { t: { value: null }, uPx: { value: new THREE.Vector2() }, uTh: { value: 0 } }; this.bm = mk(this.bu, `uniform sampler2D t; uniform vec2 uPx; uniform float uTh; void main(){ vec3 c=(texture2D(t,v+uPx).rgb+texture2D(t,v-uPx).rgb+texture2D(t,v+uPx*vec2(1.,-1.)).rgb+texture2D(t,v+uPx*vec2(-1.,1.)).rgb)*.25+0.*uTh; if(uTh>0.){ float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-uTh)/max(m,.001); c=min(c,8.); } gl_FragColor=vec4(c,1.); }`);
    this.pu = { t: { value: null }, tH: { value: null }, tD: { value: null }, b0: { value: this.bl[0].texture }, b1: { value: this.bl[1].texture }, b2: { value: this.bl[2].texture }, b3: { value: this.bl[3].texture }, uT: { value: 0 }, uFade: { value: 1 }, uRed: { value: 0 }, uHeat: { value: 0 }, uFear: { value: 0 }, uZb: { value: 0 }, uBl: { value: 0 }, uTi: { value: 0 }, tBl: { value: bloodTex() }, uBri: { value: 1 }, uPx: { value: new THREE.Vector2() }, uHp: { value: new THREE.Vector2() } };
    this.pm = mk(this.pu, `uniform sampler2D t,tH,tD,b0,b1,b2,b3; uniform float uT,uFade,uRed,uHeat,uFear,uBri,uZb,uBl,uTi; uniform sampler2D tBl; uniform vec2 uPx,uHp;
     float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
     float z(vec2 u){ float d=texture2D(tD,(floor(u/uPx)+.5)*uPx).r; return .06*90./(90.-d*(90.-.06)); }
     vec4 half4(vec2 u){ float c=z(u); vec4 s=vec4(0.); float w=0.; vec2 b=(floor(u/uHp-.5)+.5)*uHp,f=(u-b)/uHp; for(int i=0;i<4;i++){ vec2 q=vec2(mod(float(i),2.),floor(float(i)*.5)),o=b+q*uHp-u; vec2 m=mix(1.-f,f,q); float k=(m.x*m.y+.001)*(exp(-abs(z(u+o)-c)/c*30.)+1e-4); s+=texture2D(tH,u+o)*k; w+=k; } return s/w; }
     vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
     void main(){ vec2 c=v-.5; float r2=dot(c,c); vec2 u=.5+c*(1.-uFear*.045*(1.-r2)); u.x+=sin(v.y*26.+uT*5.)*.0035*uHeat; u.y+=sin(v.x*20.+uT*4.)*.0028*uHeat; float ab=uFear*.0035*r2*4.; vec3 k=vec3(texture2D(t,u+c*ab).r,texture2D(t,u).g,texture2D(t,u-c*ab).b);
      if(uZb>0.){ float j=h(v*3.1); for(int i=1;i<9;i++) k+=texture2D(t,.5+(u-.5)*(1.-uZb*(float(i)+j)/9.)).rgb; k/=9.; }
      vec4 hf=half4(u); float lm=dot(k,vec3(.33)); k*=mix(mix(hf.a,1.,uTi),1.,smoothstep(.6,2.5,lm)); k+=hf.rgb; k+=texture2D(b0,u).rgb*.12+texture2D(b1,u).rgb*.12+texture2D(b2,u).rgb*.13+texture2D(b3,u).rgb*.13;
      if(uBl>0.){ float b=texture2D(tBl,v).r, q=1.-uBl*.42, e=smoothstep(q-.02,q+.05,b), rim=smoothstep(q-.02,q+.02,b)*(1.-smoothstep(q+.02,q+.09,b)); k=mix(k,k*vec3(.42,.05,.04)+vec3(.02,.0008,.0006)+rim*vec3(.035,.002,.002),e); }
      k*=1.-r2*(.95+uFear*1.0); k=aces(k*uBri); k=max(k-.0025,0.)*1.0025; k=mix(k,k*k*(3.-2.*k),.28); float g=dot(k,vec3(.3,.6,.1)); k=mix(vec3(g),k,.8); k=mix(k*mix(vec3(.9,1.,1.07),vec3(1.02,1.,.97),smoothstep(0.,.5,g)),vec3(g*1.25,g*.13,g*.09),uRed); k=pow(max(k,0.),vec3(1./2.2)); k+=(h(v*1.37+fract(uT*.731))-.5)*(.02+uFear*.025); gl_FragColor=vec4(k*uFade,1.); }`);
    this.size(); addEventListener('resize', () => this.size()); return this;
  },
  mkMain() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); } this.rt = new THREE.WebGLRenderTarget(4, 4, { type: this.half, samples: this.tier > 0 ? 4 : 0, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); },
  size() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 3), k = Math.min(1, (matchMedia('(pointer:coarse)').matches ? 900 : 1200) / Math.max(1, Math.min(w, h) * dpr)) * this.q; this.r.setPixelRatio(Math.min(dpr, 2)); this.r.setSize(w, h, false); this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
    const W = Math.max(16, w * dpr * k | 0), Hh = Math.max(16, h * dpr * k | 0); this.rt.setSize(W, Hh); U.uRes.value.set(W, Hh); this.mir.setSize(W >> 1, Hh >> 1); this.hf.setSize(W >> 1, Hh >> 1); this.hb.setSize(W >> 1, Hh >> 1); this.bl.forEach((b, i) => b.setSize(Math.max(2, W >> (i + 2)), Math.max(2, Hh >> (i + 2)))); this.pu.uPx.value.set(1 / W, 1 / Hh); this.pu.uHp.value.set(2 / W, 2 / Hh); this.W = W; this.Hh = Hh;
    this.cam.aspect = w / h; this.cam.fov = this.fov = h > w ? 74 : 62; this.cam.updateProjectionMatrix(); this.fx.un.uH.value = Hh * .8;
  },
  slower() { if (this.q > .8) this.q = .78; else if (this.tier > 1) { this.tier = 1; this.hm.defines.AOS = 6; this.hm.defines.VS = 6; this.hm.needsUpdate = true; } else if (this.tier > 0) { this.tier = 0; this.mkMain(); } else if (this.q > .5) this.q -= .1; else return; this.size(); try { localStorage.setItem('deadrun-gfx', this.tier + ',' + this.q); } catch (e) { } },
  pass(m, to) { this.pq.material = m; this.r.setRenderTarget(to); this.r.render(this.ps, this.pc); },
  draw() {
    const r = this.r, c = this.cam, S = this.scene; c.updateMatrixWorld();
    if (U.uFI.value > .02) { const l = this.lc; l.position.copy(U.uFP.value); l.lookAt(l.position.clone().add(U.uFD.value)); l.updateMatrixWorld(); U.uSV.value.multiplyMatrices(l.projectionMatrix, l.matrixWorldInverse); const f = this.fx.mesh.visible, bg = S.background; this.fx.mesh.visible = false; S.background = null; S.overrideMaterial = this.sMat; U.tSM.value = null; r.setRenderTarget(this.sm); r.clear(); r.render(S, l); S.overrideMaterial = null; S.background = bg; this.fx.mesh.visible = f; U.tSM.value = this.sm.depthTexture; U.uShd.value = 1; }
    const mir = this.refl && this.tier > 0; U.uRf.value = mir ? 1 : 0; if (mir) { const m = this.mc; m.position.set(c.position.x, 2 * (this.mirY || 0) - c.position.y, c.position.z); m.rotation.set(-c.rotation.x, c.rotation.y, -c.rotation.z); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse); m.updateMatrixWorld(); U.tR.value = null; r.setRenderTarget(this.mir); r.render(S, m); U.tR.value = this.mir.texture; }
    r.setRenderTarget(this.rt); r.render(S, c);
    const D = this.rt.depthTexture; this.hu.tD.value = D; this.hu.uIVP.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); this.hu.uPx.value.set(1 / this.W, 1 / this.Hh); this.hu.uK.value = c.projectionMatrix.elements[5] * .5; this.hu.uFr.value = 0; this.pass(this.hm, this.hf); this.su.tD.value = D; this.su.uHp.value.copy(this.pu.uHp.value); this.pass(this.sb, this.hb);
    let src = this.rt, w = this.W, h = this.Hh; this.bl.forEach((b, i) => { this.bu.t.value = src.texture; this.bu.uPx.value.set(1 / w, 1 / h); this.bu.uTh.value = i ? 0 : 1.1; this.pass(this.bm, b); src = b; w = b.width; h = b.height; });
    this.pu.t.value = this.rt.texture; this.pu.tH.value = this.hb.texture; this.pu.tD.value = D; this.pass(this.pm, null);
  }
};

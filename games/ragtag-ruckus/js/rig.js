// Ragtag Ruckus: one puppet interface over four kinds of toy: sewn plush, storybook toys, carved robots and bricks.
import * as THREE from 'three';
import { MAT, compile, MODELS, folk, partCache, SH } from './lib/parts.js';
import { Plush, LOOK, FUR, forget } from './seam/plush.js';
import { sew } from './seam/cast/sew.js';
import { LOOKS } from './seam/cast/looks.js';
import { S, carve, ROBOTS, robotBody, FOLK as STONES, BODY } from './lib/shard.js';
import { THING, TOOL, BRICKS, brick } from './toys.js';
const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler, PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const rng = s => { let a = Math.imul(s, 2654435761) >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/* ---------- materials ---------- */
// painted toy: vertex colour, a fine surface grain, and the four numbers the toy kit stores per vertex (sway, metal, glow, roughness)
function toyMat() {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: .25, clearcoatRoughness: .35, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fx; varying vec4 vFx; varying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFx=fx; vOb=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vFx; varying vec3 vOb;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n1(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float weave(vec3 p){vec3 q=p*58.;float a=sin(q.x)*sin(q.y+q.z),b=sin(q.y)*sin(q.z-q.x);return a*.5+b*.5;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float gr=n1(vOb*9.),fi=n1(vOb*46.); float cl=smoothstep(.5,.62,vFx.w)*(1.-vFx.y); float fd=clamp(1.2-length(vViewPosition)*.045,0.,1.);
 diffuseColor.rgb*=.90+.2*gr; diffuseColor.rgb*=1.+cl*fd*(weave(vOb)*.16+(fi-.5)*.14);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vFx.w*(.86+.3*gr),.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFx.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { float e=.006; float k=mix(.25,.9,cl)*fd; vec3 o=vOb*34.; vec3 g=vec3(n1(o+vec3(.35,0,0))-n1(o-vec3(.35,0,0)),n1(o+vec3(0,.35,0))-n1(o-vec3(0,.35,0)),n1(o+vec3(0,0,.35))-n1(o-vec3(0,0,.35))); normal=normalize(normal-k*.22*g); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*vFx.z*2.4; { float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); totalEmissiveRadiance+=diffuseColor.rgb*fr*.22; }`);
  }; m.customProgramCacheKey = () => 'toy1'; return m;
}
function botMat(a, b, g, seed, stone) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: stone ? .62 : .42, metalness: stone ? .05 : .42, clearcoat: stone ? .15 : .7, clearcoatRoughness: .25 }), u = { cA: { value: new THREE.Color(a) }, cB: { value: new THREE.Color(b) }, cG: { value: new THREE.Color(g) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAO; attribute vec3 aP; varying float vAO; varying vec3 vP; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAO=aAO; vP=aP; vL=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vAO; varying vec3 vP; varying vec3 vL; uniform vec3 cA,cB,cG; float wear1;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n1(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', stone ? `#include <color_fragment>
 float ba=n1(vP*vec3(2.,7.,2.)+${seed % 9}.); float ve=smoothstep(.46,.5,ba)*smoothstep(.56,.5,ba); wear1=n1(vP*14.); diffuseColor.rgb=mix(cA,cB,smoothstep(.42,.62,ba)*.55+ve*.3)*(.72+.5*wear1)*mix(.45,1.,vAO);` : `#include <color_fragment>
 vec3 ln=normalize(vL); vec3 pg=abs(fract(vP*vec3(3.1,2.7,3.1)+.5)-.5); float pl=min(min(pg.x+step(.6,abs(ln.x))*9.,pg.y+step(.6,abs(ln.y))*9.),pg.z+step(.6,abs(ln.z))*9.); float li=smoothstep(.026,.012,pl); float ns=n1(vP*5.)*.6+n1(vP*19.)*.4; wear1=smoothstep(.62,.7,ns+(1.-vAO)*.12);
 float bn=${['step(.5,fract((vP.x+vP.y)*3.2))*step(abs(fract(vP.y*.9)-.35),.12)', 'smoothstep(.01,-.01,abs(vP.x)-.07)', 'step(.72,h1(floor(vP*vec3(3.1,2.7,3.1)+.5)))', 'smoothstep(.02,.0,abs(fract(vP.y*1.6)-.5)-.1)'][seed % 4]};
 vec3 pt=mix(cA,cB,bn); pt=mix(pt,vec3(.34,.33,.34),wear1*.85); pt*=1.-li*.65; diffuseColor.rgb=pt*mix(.4,1.,vAO)*(.9+.2*ns);`)
      .replace('#include <roughnessmap_fragment>', stone ? 'float roughnessFactor=roughness;' : 'float roughnessFactor=mix(roughness,.3,wear1);').replace('#include <metalnessmap_fragment>', stone ? 'float metalnessFactor=metalness;' : 'float metalnessFactor=mix(metalness,.95,wear1);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); totalEmissiveRadiance+=cG*fr*.16; }');
  }; m.customProgramCacheKey = () => 'bot' + (stone ? 's' : '') + seed % 36; return m;
}
/* ---------- cloth pictures for the plush outfits ---------- */
const clothTex = (() => { const T = {}; return n => { if (T[n]) return T[n]; const s = 256, mk = f => { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), d = x.createImageData(s, s); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const v = f(i / s, j / s), k = (j * s + i) * 4; d.data[k] = v[0]; d.data[k + 1] = v[1]; d.data[k + 2] = v[2]; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const nz = new Float32Array(s * s).map(() => Math.random()), N = (u, v) => nz[((v * s | 0) % s + s) % s * s + ((u * s | 0) % s + s) % s];
  const H = n === 'knit' ? (u, v) => { const a = (u * 16) % 1, b = (v * 20 + Math.abs(a - .5) * 1.2) % 1; return Math.sin(a * PI) * .6 + Math.sin(b * PI) * .4; } : n === 'felt' || n === 'leather' ? (u, v) => N(u, v) * .5 + N(u * 3, v * 2) * .5 : (u, v) => (Math.sin(u * 200) * .5 + .5) * .5 + (Math.sin(v * 200) * .5 + .5) * .5;
  const map = mk((u, v) => { const k = 176 + 79 * H(u, v), st = n === 'ticking' && (u * 8 % 1) < .22; return st ? [k * .5, k * .6, k] : [k, k, k]; }); map.colorSpace = THREE.SRGBColorSpace;
  const rm = mk(() => [255, n === 'leather' ? 120 : 225, 0]); const e = 1 / s, nm = mk((u, v) => { const a = (H(u + e, v) - H(u - e, v)) * 70, b = (H(u, v + e) - H(u, v - e)) * 70; return [128 - a, 128 + b, 230]; }); return T[n] = { map, roughnessMap: rm, metalnessMap: rm, normalMap: nm }; }; })();
const TEX = { get: clothTex, mats: {} };
/* ---------- plush recipes ---------- */
export const SEW = {}; for (const t of LOOKS.trim().split('\n')) { if (!t.trim() || t[0] === '#') continue; const p = t.split('|'); SEW[p[0].toLowerCase().replace(/[^a-z0-9]/g, '')] = { pal: p[4], rec: p[5] }; }
const hx = h => new THREE.Color(h), hs = c => '#' + c.getHexString();
const mixc = (a, b, t) => hs(hx(a).lerp(hx(b), t));
// spec.pl: base animal; c: new main colours; wear: extra trimmings; bare: drop the base animal's own props
function plushId(sp) {
  if (!sp.c && !sp.wear && !sp.crew && !sp.bare) return sp.pl; const id = 'rr_' + hash(JSON.stringify(sp)).toString(36); if (LOOK[id]) return id;
  if (sp.crew) { LOOK[id] = () => { const L = LOOK[sp.crew](), tint = new THREE.Color(sp.tint || '#4a5560'), k = sp.k ?? .55, f = c => hs(hx(c).lerp(tint, k).multiplyScalar(sp.dim || .8)); L.v.forEach(q => q.c = f(q.c)); L.paint.forEach(q => q[2] = f(q[2])); if (L.pads) L.pads = f(L.pads); if (sp.eye) L.eye[4] = sp.eye; L.worn = sp.worn ? 1 : L.worn; if (sp.wearC) L.wear = sp.wearC; if (L.stripe) L.stripe = [f(L.stripe[0]), L.stripe[1]]; return L; }; return id; }
  const b = SEW[sp.pl] || SEW.raccoon, pal = b.pal.split(' '); if (sp.c) sp.c.forEach((c, i) => { if (c) pal[i] = c; });
  let rec = b.rec; if (sp.bare || sp.wear) rec = rec.split(' ').filter(w => !(w[0] === '+' && !/^\+(mouth|face)/.test(w))).join(' '); if (sp.wear) rec += ' ' + sp.wear;
  LOOK[id] = () => sew(pal.join(' '), rec); return id;
}
/* ---------- rigs ---------- */
const X1 = new V(1, 0, 0), t1 = new V(), t2 = new V(), q1 = new Q(), q2 = new Q(), e1 = new E();
export const P0 = () => ({ y: 0, rx: 0, ry: 0, rz: 0, sq: 1, bx: 0, by: 0, bz: 0, hx: 0, hy: 0, aLx: 0, aLz: .2, eL: .2, aRx: 0, aRz: .2, eR: .2, lLx: 0, kL: 0, lRx: 0, kR: 0, lz: 0, wing: 0 });
class Rig {
  constructor() { this.root = new THREE.Group(); this.flip = new THREE.Group(); this.in = new THREE.Group(); this.root.add(this.flip); this.flip.add(this.in); this.mats = []; this.t = Math.random() * 9; this.hit = 0; this.tintC = new THREE.Color(0, 0, 0); }
  fit(h, H, w = 1) { this.s = H / h; this.in.scale.setScalar(this.s); this.H = H; this.mid = H * .46; this.in.position.y = -this.mid; this.flip.position.y = this.mid; }
  base(P) { const f = this.flip; f.position.y = this.mid + P.y * this.H; f.rotation.set(P.rx, P.ry, P.rz); const s = P.sq; f.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
  glow(c, k) { for (const m of this.mats) { if (!m.emissive) continue; if (!m.userData.e0) m.userData.e0 = m.emissive.clone(); m.emissive.copy(m.userData.e0).addScaledVector ? 0 : 0; m.emissive.copy(m.userData.e0); m.emissive.r += c.r * k; m.emissive.g += c.g * k; m.emissive.b += c.b * k; } }
  hand(out, side = 1) { const h = this.hands?.[side > 0 ? 1 : 0]; if (h) { h.getWorldPosition(out); } else { this.root.getWorldPosition(out); out.y += this.H * .5; } return out; }
}
class PlushRig extends Rig {
  constructor(sp, H) { super(); const id = plushId(sp); this.p = new Plush(id, TEX, {}); const p = this.p; p.root.scale.setScalar(1); this.in.add(p.root); this.fit(Math.max(1.12, Math.min(1.5, p.tall)), H); this.RS = p.RS; const d = (a, b) => new V(...this.RS[a]).sub(new V(...this.RS[b])).normalize(); this.rl = d('foreL', 'armL'); this.rr = d('foreR', 'armR'); this.hands = [p.B.foreR, p.B.foreL]; p.root.traverse(o => { if (o.material) for (const m of [o.material].flat()) if (!this.mats.includes(m)) this.mats.push(m); }); p.sh.material.colorWrite = false; this.hipY = p.B.hips.position.y; this.tail0 = p.B.tail.quaternion.clone(); }
  pose(P, dt, vx = 0, vy = 0) {
    this.base(P); this.t += dt; const B = this.p.B, t = this.t; B.hips.rotation.set(P.bx * .35, P.by * .5, P.bz * .4); B.spine.rotation.set(P.bx * .65, P.by * .6, P.bz * .6); B.head.rotation.set(P.hx - P.bx * .3, P.hy + Math.sin(t * .8) * .05, Math.sin(t * 1.1) * .03);
    const arm = (b, f, rest, x, z, el, s) => { const zz = Math.max(z, .55 - Math.min(.4, Math.abs(x) * .3)); t1.set(s * Math.sin(zz), -Math.cos(zz) * Math.cos(x), -Math.cos(zz) * Math.sin(x)).normalize(); b.quaternion.setFromUnitVectors(rest, t1); t2.set(0, 0, 1).applyQuaternion(q2.copy(b.quaternion).invert()); t2.crossVectors(rest, t2).normalize(); f.quaternion.setFromAxisAngle(t2, el * .9); };
    arm(B.armL, B.foreL, this.rl, P.aRx, P.aRz, P.eR, 1); arm(B.armR, B.foreR, this.rr, P.aLx, P.aLz, P.eL, -1);
    B.legL.rotation.set(P.lRx, 0, P.lz); B.shinL.rotation.x = P.kR; B.legR.rotation.set(P.lLx, 0, -P.lz); B.shinR.rotation.x = P.kL; B.footL.rotation.x = -P.lRx * .4 - P.kR * .5; B.footR.rotation.x = -P.lLx * .4 - P.kL * .5;
    B.tail.rotation.set(clamp(vy * .05, -.6, .6), Math.sin(t * 4) * .25, 0); const e = clamp(-vy * .04, -.5, .6); B.earL.rotation.set(Math.sin(t * 2.3) * .03 + e * .3, 0, e); B.earR.rotation.set(Math.sin(t * 2.1) * .03 + e * .3, 0, -e);
    const u = this.p.u; u.uBend.value.set(Math.sin(t * 1.7) * .05, clamp(-vy * .03, -.35, .35), clamp(-Math.abs(vx) * .03, -.35, 0));
  }
  shells(n) { if (this.p.n !== n) this.p.setShells(n); }
  dispose() { this.p.dispose(); this.root.removeFromParent(); }
}
// storybook toys: loose parts are hung on a torso joint so that leaning carries the head and arms along
class ToyRig extends Rig {
  constructor(parts, key, H) {
    super(); const list = partCache['rr' + key] || (partCache['rr' + key] = compile(parts)); const mat = toyMat(); this.mats.push(mat); this.J = {}; const tor = this.tor = new THREE.Group(); let top = 0, wide = 0; const TY = .38; tor.position.y = TY; this.in.add(tor); this.hands = [];
    for (const c of list) { const j = new THREE.Group(), m = new THREE.Mesh(c.g, mat); m.castShadow = m.receiveShadow = true; j.add(m); const leg = /^leg/.test(c.n); j.position.set(c.p[0], c.p[1] - (leg ? 0 : TY), c.p[2]); if (c.r) j.rotation.set(...c.r); j.userData = { p: j.position.clone(), r: j.rotation.clone() }; (leg ? this.in : tor).add(j); if (c.n) this.J[c.n] = j; c.g.computeBoundingBox(); if (!/^arm|wing/.test(c.n)) { const bb = c.g.boundingBox; top = Math.max(top, bb.max.y + c.p[1]); wide = Math.max(wide, Math.abs(bb.min.x + c.p[0]), Math.abs(bb.max.x + c.p[0]), Math.abs(bb.min.z + c.p[2]), Math.abs(bb.max.z + c.p[2])); } if (c.eye) { const e = new THREE.Mesh(c.eye.g, mat); e.position.y = c.eye.y; j.add(e); (this.eyes ||= []).push(e); } if (/^arm/.test(c.n)) { const h = new THREE.Object3D(); h.position.set(0, -.34, .05); j.add(h); this.hands[c.n === 'armR' ? 1 : 0] = h; } }
    if (!this.hands[1]) this.hands = null; this.legs = !!this.J.legL; this.fit(Math.max(.7, top, wide * 1.35), H); this.extra = Object.keys(this.J).filter(k => /^(w|f|x-?)\d/.test(k));
  }
  pose(P, dt, vx = 0, vy = 0) {
    this.base(P); this.t += dt; const J = this.J, t = this.t, sp = Math.min(1, Math.abs(vx) / 6); this.tor.rotation.set(P.bx, P.by, P.bz); if (!this.legs && sp > .1) { this.flip.position.y += Math.abs(Math.sin(t * 9)) * .12 * this.H * sp; }
    if (J.head) J.head.rotation.set(P.hx - P.bx * .45, P.hy + Math.sin(t * .8) * .05, Math.sin(t * 1.1) * .03); const A = (j, x, z, s) => { if (j) { const r = j.userData.r; j.rotation.set(r.x + x, r.y, r.z + s * z); } };
    A(J.armR, P.aRx - P.eR * .25, P.aRz, 1); A(J.armL, P.aLx - P.eL * .25, P.aLz, -1); if (J.legR) J.legR.rotation.set(P.lRx + P.kR * .3, 0, P.lz); if (J.legL) J.legL.rotation.set(P.lLx + P.kL * .3, 0, -P.lz);
    const f = Math.sin(t * (18 + P.wing * 14)) * (.3 + P.wing * .5) ; if (J.wingL) J.wingL.rotation.y = f; if (J.wingR) J.wingR.rotation.y = -f; if (J.tail) J.tail.rotation.set(J.tail.userData.r.x + clamp(vy * .04, -.5, .5), Math.sin(t * 4) * .35, 0); if (J.jaw) J.jaw.rotation.x = .12 + Math.sin(t * 3) * .12; if (J.top) J.top.position.y = J.top.userData.p.y + Math.sin(t * 3) * .02; if (J.spin) J.spin.rotation.z = t * 2.2; if (J.roll) J.roll.rotation.x = t * 4 * sp;
    for (const k of this.extra) J[k].rotation.z = J[k].userData.r.z + Math.sin(t * (4 + sp * 14) + k.charCodeAt(k.length - 1)) * .16; if (this.eyes) { const q = t % 3.7, k = P.shut ? .12 : q < .14 ? Math.abs(q / .07 - 1) * .9 + .1 : 1; for (const e of this.eyes) e.scale.y = k; }
  }
  dispose() { this.mats.forEach(m => m.dispose()); this.root.removeFromParent(); }
}
const BG = {};
class BotRig extends Rig {
  constructor(sp, H) {
    super(); const f = sp.f, b = f.stoneFolk ? BODY[f.id] : robotBody(f), id = f.stoneFolk ? f.id : 'n' + f.num + '_' + f.fam, st = !!f.stoneFolk, mat = botMat(f.stone, f.band, f.gem, hash(id), st); this.mats.push(mat); const gem = new THREE.MeshStandardMaterial({ color: f.gem, emissive: new THREE.Color(f.eye || f.gem).multiplyScalar(2.2), roughness: .2 }); this.mats.push(gem); this.gem = gem;
    const G = BG[id] || (BG[id] = this.build(b, st)); const mk = (g, p, x, y, z, m = mat) => { const j = new THREE.Group(); j.position.set(x, y, z); if (g) { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; j.add(k); } p.add(j); return j; };
    const tor = this.tor = mk(G.torso, this.in, 0, b.hip, 0), hd = this.hd = mk(G.head, tor, ...b.head), ey = b.eye || [.12, b.vy || .2, b.vz || .25, .055]; if (b.visor !== undefined && !b.eye) { const v = new THREE.Mesh(b.visor === 1 ? new THREE.SphereGeometry(.1, 20, 14) : b.visor === 2 ? new THREE.BoxGeometry(.34, .05, .06) : b.visor === 3 ? new THREE.BoxGeometry(.07, .2, .06) : new THREE.SphereGeometry(.055, 16, 12), gem); v.position.set(b.visor === 1 || b.visor === 2 || b.visor === 3 ? 0 : .11, b.vy, b.vz); hd.add(v); if (!(b.visor >= 1 && b.visor <= 3)) { const w = v.clone(); w.position.x = -.11; hd.add(w); } } else for (const k of [-1, 1]) { const v = new THREE.Mesh(new THREE.SphereGeometry(ey[3], 18, 14), gem); v.position.set(k * ey[0], ey[1], ey[2]); hd.add(v); }
    this.arm = []; this.elb = []; this.leg = []; this.kn = []; this.hands = []; for (const k of [-1, 1]) { const a = mk(G.ua, tor, k * b.sh[0], b.sh[1], b.sh[2] || 0), e = mk(G.fa, a, 0, -b.arm[0], 0), h = mk(G.hand, e, 0, -b.arm[1], 0); if (k < 0) h.scale.x = -1; h.scale.multiplyScalar(b.hs1 || 1); this.arm.push(a); this.elb.push(e); this.hands.push(h); const hx2 = Math.max(.14, b.tb[0] * .36), l = mk(G.ul, this.in, k * hx2, b.hip + .02, 0), n = mk(G.ll, l, 0, -b.leg[0], 0); mk(G.foot, n, 0, -b.leg[1], .02); this.leg.push(l); this.kn.push(n); }
    if (G.tail) this.tl = mk(G.tail, tor, 0, .05, -.25); this.fit(b.hip + b.head[1] + b.hb[2] * .8, H);
  }
  build(b, st) {
    const AP = (g, o = 0) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) + o; a[i * 3 + 1] = p.getY(i) + o; a[i * 3 + 2] = p.getZ(i); } g.setAttribute('aP', new THREE.BufferAttribute(a, 3)); return g; }, { cap, mix, add, ball, cyl, facet, rough } = S, R = f => st ? rough(f, .012, 7, 3) : f, G = {}, [tx, t0, t1a] = b.tb;
    const nr = st ? .17 : .07, neck = mix(st ? .09 : .015, b.torso, cap(0, .3, 0, 0, b.head[1] + .08, b.head[2], nr * 1.25, nr)), tt = Math.max(t1a, b.head[1] + .2); G.torso = AP(carve(R(neck), [-tx, t0, -tx * .85], [tx, tt, tx * .95], 56)); const [hx1, h0, h1, hz] = b.hb; G.head = AP(carve(R(b.hs), [-hx1, h0, -hz - .1], [hx1, h1, hz + .3], 54), 3);
    const limb = (len, a, c, k) => AP(carve(st ? R(facet(mix(.04, cap(0, 0, 0, 0, -len, 0, a, c)), 3 + k, 12, Math.max(len, a) * 1.02, .05)) : add(cap(0, 0, 0, 0, -len, 0, a * .55, a * .5), ball(0, 0, 0, a * 1.05), cyl(0, -len * .55, 0, a, len * .26, .015), cyl(0, -len * .3, 0, a * 1.15, .02, .006)), [-a * 1.4, -len - c * 1.3, -a * 1.4], [a * 1.4, a * 1.4, a * 1.4], 24), k * 2);
    G.ua = limb(b.arm[0], b.arm[2], b.arm[3], 1); G.fa = limb(b.arm[1], b.arm[3], b.arm[3] * .9, 2); G.ul = limb(b.leg[0], b.leg[2], b.leg[3], 3); G.ll = limb(b.leg[1], b.leg[3], b.leg[3] * .9, 4); const [bx, b0, b1] = b.hbx; G.hand = AP(carve(R(b.hand), [-bx, b0 - .06, -Math.max(bx, .2) - .3], [bx, b1 + .04, Math.max(bx, .32)], 30), 9); G.foot = AP(carve(R(b.foot), [-.36, -.18, -.28], [.36, .24, .52], 30), 11); if (b.tail) G.tail = AP(carve(R(b.tail), [-.3, -.4, -(b.tbx || .75)], [.3, .85, .26], 34), 13); return G;
  }
  pose(P, dt, vx = 0, vy = 0) { this.base(P); this.t += dt; const t = this.t; this.tor.rotation.set(P.bx, P.by, P.bz); this.hd.rotation.set(P.hx - P.bx * .45, P.hy + Math.sin(t * .8) * .06, 0); this.arm[1].rotation.set(P.aRx, 0, P.aRz + .1); this.arm[0].rotation.set(P.aLx, 0, -P.aLz - .1); this.elb[1].rotation.x = -P.eR; this.elb[0].rotation.x = -P.eL; this.leg[1].rotation.set(P.lRx, 0, P.lz); this.leg[0].rotation.set(P.lLx, 0, -P.lz); this.kn[1].rotation.x = P.kR; this.kn[0].rotation.x = P.kL; if (this.tl) this.tl.rotation.y = Math.sin(t * 3) * .3; }
  dispose() { this.mats.forEach(m => m.dispose()); this.root.removeFromParent(); }
}
MAT.c = toyMat();
// H: how tall the fighter stands, in world units
export function makeRig(sp, H) {
  if (sp.pl || sp.crew) return new PlushRig(sp, H); if (sp.f) return new BotRig(sp, H);
  if (sp.br) return new ToyRig(brick(BRICKS[sp.br]), 'b' + sp.br, H); if (sp.m) return new ToyRig(MODELS[sp.m](sp.v || {}), 'm' + sp.m + JSON.stringify(sp.v || 0), H);
  if (sp.t) return new ToyRig(THING[sp.t](sp.c[0], sp.c[1], sp.c[2], sp.n || 1), 't' + JSON.stringify(sp), H); const o = { ...sp.h }; if (typeof o.tool === 'string') o.tool = TOOL[o.tool](o.toolc); if (typeof o.toolL === 'string') o.toolL = TOOL[o.toolL](o.toolc); return new ToyRig(folk(o), 'h' + JSON.stringify(sp), H);
}
export { LOOK, FUR, STONES, ROBOTS, forget };

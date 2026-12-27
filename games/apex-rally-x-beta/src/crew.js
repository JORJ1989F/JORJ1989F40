// Apex Rally Beta: marshals, onlookers, farm animals and service vehicles with real outlines. The extras in rallylife.js used
// to be built from boxes; they stand, wave and graze exactly where and how they did.
// Produced by Jack Orville Rose Jr
import * as THREE from 'three/webgpu';
import { vertexColor } from 'three/tsl';
const C = h => new THREE.Color(h).multiplyScalar(0.58), V = (x, y, z) => new THREE.Vector3(x, y, z);
class Shape {
  constructor() { this.p = []; this.i = []; this.c = []; }
  // a body, a leg, an arm: rings [x, y, z, half width, half height, colour?] joined into one smooth skin and closed at both ends
  loft(rings, n, col) {
    const base = this.p.length / 3, t = V(), side = V(), up = V(), q = V(), k0 = C(col);
    rings.forEach((r, k) => { const a = rings[Math.max(0, k - 1)], b = rings[Math.min(rings.length - 1, k + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); side.crossVectors(Math.abs(t.y) > 0.75 ? V(0, 0, t.y > 0 ? -1 : 1) : V(0, 1, 0), t).normalize(); up.crossVectors(t, side); const c = r[5] != null ? C(r[5]) : k0;
      for (let j = 0; j < n; j++) { const w = j / n * Math.PI * 2; q.set(r[0], r[1], r[2]).addScaledVector(side, Math.cos(w) * r[3]).addScaledVector(up, Math.sin(w) * r[4]); this.p.push(q.x, q.y, q.z); this.c.push(c.r, c.g, c.b); } });
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < n; j++) { const a = base + k * n + j, b = base + k * n + (j + 1) % n; this.i.push(a, b, a + n, b, b + n, a + n); }
    for (const [k, f] of [[0, 1], [rings.length - 1, 0]]) { const m = this.p.length / 3, r = rings[k], c = r[5] != null ? C(r[5]) : k0; this.p.push(r[0], r[1], r[2]); this.c.push(c.r, c.g, c.b); for (let j = 0; j < n; j++) { const a = base + k * n + j, b = base + k * n + (j + 1) % n; f ? this.i.push(m, b, a) : this.i.push(m, a, b); } }
    return this;
  }
  add(g, col, x = 0, y = 0, z = 0) { const o = this.p.length / 3, a = g.attributes.position, c = C(col); for (let k = 0; k < a.count; k++) { this.p.push(a.getX(k) + x, a.getY(k) + y, a.getZ(k) + z); this.c.push(c.r, c.g, c.b); } if (g.index) for (const i of g.index.array) this.i.push(i + o); else for (let k = 0; k < a.count; k++) this.i.push(o + k); g.dispose(); return this; }
  ball(x, y, z, a, b, c, col, n = 10, m = 7) { return this.add(new THREE.SphereGeometry(1, n, m).scale(a, b, c), col, x, y, z); }
  done(flat) { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.computeBoundingSphere(); return g; }
}
const SKIN = ['#b07a5a', '#8c5a3a', '#6a432c', '#c9977a'], HAIR = ['#2a1d14', '#14110f', '#5a3b22', '#6f665c'];
const memo = new Map(), once = (k, f) => memo.has(k) ? memo.get(k) : (memo.set(k, f()), memo.get(k));
let CLOTH = null, SHELL = null;
export function crew(fill) {
  if (!CLOTH) { const mk = (r, m) => { const a = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: r, metalness: m, envMapIntensity: 0.7 }); a.emissiveNode = vertexColor().rgb.mul(fill()).mul(0.7); return a; }; CLOTH = mk(0.86, 0); SHELL = mk(0.34, 0.1); }
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
  return {
    person(top, legs, seed = 0) {
      const official = top === 0xff6a13 || top === 0xff9a10 || top === 0x2a8a3a, t = '#' + new THREE.Color(top).getHexString(), l = '#' + new THREE.Color(legs).getHexString(), s = SKIN[seed % 4], h = HAIR[(seed * 3) % 4], band = official ? '#c9ccc4' : t;
      const body = once('b' + top + legs + seed % 4, () => { const S = new Shape();
        S.loft([[0, .86, 0, .175, .12, l], [0, .97, 0, .185, .128, t], [0, 1.04, .004, .18, .125, band], [0, 1.1, .006, .178, .122, t], [0, 1.24, .008, .195, .128, band], [0, 1.31, .006, .205, .126, t], [0, 1.42, 0, .19, .104, t], [0, 1.48, -.005, .09, .07, t]], 12, t).loft([[0, 1.46, 0, .052, .054], [0, 1.56, .006, .048, .05]], 8, s);
        S.ball(0, 1.645, .01, .078, .108, .094, s, 12, 9).ball(0, 1.64, .102, .013, .019, .016, s, 5, 4);
        if (official) S.ball(0, 1.69, 0, .103, .082, .118, top === 0x2a8a3a ? '#e9e9e4' : '#e8e6df', 12, 6).loft([[0, 1.675, .06, .09, .02], [0, 1.668, .16, .066, .008]], 8, '#d9d6cc'); else S.ball(0, 1.69, -.018, .089, .085, .1, h, 10, 7);
        for (const x of [-1, 1]) S.loft([[x * .08, .92, 0, .085, .09], [x * .09, .68, .012, .075, .08], [x * .095, .47, .014, .056, .062], [x * .1, .24, 0, .05, .054], [x * .104, .08, -.006, .045, .048]], 8, l).loft([[x * .108, .045, -.08, .036, .04], [x * .112, .045, .04, .046, .042], [x * .118, .03, .14, .036, .024]], 8, '#17181a'); return S.done(); });
      const arm = once('a' + top + seed % 4, () => new Shape().loft([[0, .02, 0, .062, .062], [0, -.14, 0, .054, .056], [0, -.28, .004, .046, .048], [0, -.46, .03, .036, .038]], 8, t).ball(0, -.52, .036, .034, .055, .036, s, 7, 6).done());
      const g = new THREE.Group(), b = mesh(body, CLOTH), armL = mesh(arm, CLOTH, -.215, 1.4, 0), armR = mesh(arm, CLOTH, .215, 1.4, 0); armL.rotation.z = -.14; armR.rotation.z = .14; g.add(b, armL, armR); g.userData = { body: new THREE.Object3D(), armL, armR }; return g;
    },
    animal(kind) {
      // length, height at the back, half width, coat, points, belly depth
      const [c1, c2, L, H, W, D] = { sheep: ['#c9c3b2', '#2a2622', .95, .66, .23, .24], cow: ['#33241c', '#cfcabc', 1.75, 1.3, .32, .4], goat: ['#a08464', '#4a3828', .85, .64, .15, .18], reindeer: ['#6a5442', '#b9b0a0', 1.35, 1.0, .2, .25], deer: ['#8a5c38', '#c9b89c', 1.25, 1.0, .17, .21], fox: ['#a8501c', '#d0c8ba', .62, .36, .085, .1], horse: ['#4e3220', '#17110d', 1.75, 1.45, .26, .32] }[kind] || ['#c9c3b2', '#2a2622', .95, .66, .23, .24], h = L / 2, legC = kind === 'sheep' ? c2 : c1, foot = kind === 'fox' || kind === 'horse' ? c2 : '#1c1713', G = H - D * 1.7;
      const body = once('n' + kind, () => { const S = new Shape(), y = H - D;
        S.loft([[0, y + D * .28, -h * .98, W * .34, D * .34], [0, y + D * .12, -h * .82, W * .86, D * .82], [0, y, -h * .4, W * .98, D * .92, kind === 'cow' ? c2 : c1], [0, y - D * .05, h * .1, W, D, kind === 'cow' ? c2 : c1], [0, y, h * .6, W * .9, D * .95], [0, y + D * .22, h * .88, W * .62, D * .66]], 12, c1);
        // neck, up to where the head turns
        S.loft([[0, y + D * .25, h * .7, W * .62, D * .7], [0, H * 1.02, h * .98, W * .4, D * .46], [0, H * 1.14, h + .05, W * .32, D * .36]], 9, kind === 'reindeer' ? c2 : c1);
        if (kind === 'horse') S.loft([[0, H * 1.0, h * .62, .03, .1], [0, H * 1.12, h * .85, .03, .12], [0, H * 1.24, h + .02, .025, .06]], 6, c2);
        for (const sx of [-1, 1]) for (const f of [-1, 1]) { const x = sx * W * .58, z = f * h * .72, r = Math.max(.03, W * .24), kn = f > 0 ? .02 : -.05; S.loft([[x, y, z, r * 1.7, r * 2.0], [x, G * .78, z + kn * .4, r * 1.05, r * 1.2], [x, G * .42, z - kn, r * .62, r * .7], [x, G * .1, z, r * .56, r * .6], [x, .01, z + .01, r * .82, r * .9, foot]], 7, legC); }
        if (kind === 'fox') S.loft([[0, H * .86, -h * .9, .03, .03], [0, H * .8, -h - .16, .062, .062], [0, H * .6, -h - .34, .055, .055, c2], [0, H * .5, -h - .44, .012, .012, c2]], 8, c1); else { const tl = kind === 'cow' || kind === 'horse' ? H * .5 : H * .16, tw = kind === 'horse' ? .055 : .018; S.loft([[0, H - D * .4, -h, tw * .8, tw * .8], [0, H - tl * .6, -h - .07, tw, tw], [0, H - tl - .05, -h - .05, kind === 'cow' ? .035 : tw * .7, kind === 'cow' ? .035 : tw * .7]], 6, kind === 'horse' ? c2 : c1); }
        if (kind === 'sheep') for (let k = 0; k < 26; k++) { const a = k * 2.4, z = (k / 25 - .5) * L * .86; S.ball(Math.cos(a) * W * .86, y + Math.sin(a) * D * .82 + .02, z, .1, .09, .1, c1, 6, 5); } return S.done(); });
      const headG = once('h' + kind, () => { const S = new Shape(), r = kind === 'sheep' ? .078 : W * .42, f = { sheep: .25, cow: .5, goat: .25, reindeer: .34, deer: .3, fox: .19, horse: .58 }[kind] || .25, hc = kind === 'sheep' ? c2 : c1, d = kind === 'horse' ? -.62 : -.38;
        S.loft([[0, .02, -.1, r * .7, r * .8], [0, .02, 0, r, r * 1.1], [0, d * f * .5, f * .5, r * .72, r * .8], [0, d * f, f * .96, r * .5, r * .52, kind === 'cow' ? '#8a6a5c' : kind === 'fox' ? c2 : hc], [0, d * f - .01, f * 1.04, r * .28, r * .3, '#17120f']], 9, hc);
        for (const s of [-1, 1]) { const up = kind === 'fox' || kind === 'horse' || kind === 'deer' || kind === 'reindeer'; S.loft([[s * r * .7, r * .7, -.02, r * .26, .012], [s * r * (up ? .95 : 1.7), r * (up ? 1.7 : .8), -.03, r * .3, .012], [s * r * (up ? 1.05 : 2.5), r * (up ? 2.5 : .55), -.03, .006, .006]], 6, hc); S.ball(s * r * .82, r * .25, .05, .014, .018, .018, '#0c0a08', 5, 4);
          if (kind === 'reindeer' || kind === 'deer') { const a = kind === 'reindeer' ? 1.25 : 1; S.loft([[s * .04, r, -.03, .016, .016], [s * .16 * a, .28 * a, -.14, .013, .013], [s * .26 * a, .5 * a, -.02, .009, .009], [s * .22 * a, .62 * a, .1, .004, .004]], 6, '#b8a888').loft([[s * .13 * a, .24 * a, -.12, .01, .01], [s * .17 * a, .4 * a, .06, .004, .004]], 5, '#b8a888').loft([[s * .22 * a, .42 * a, -.07, .009, .009], [s * .34 * a, .56 * a, -.14, .004, .004]], 5, '#b8a888'); }
          if (kind === 'cow' || kind === 'goat') S.loft([[s * r * .5, r * .95, -.03, .022, .022], [s * r * (kind === 'cow' ? 1.5 : .8), r * 1.5, -.05, .014, .014], [s * r * (kind === 'cow' ? 1.8 : 1), r * 2.3, kind === 'cow' ? .02 : -.16, .004, .004]], 6, '#c9bfa6'); } return S.done(); });
      const g = new THREE.Group(), head = new THREE.Group(), b = mesh(body, CLOTH); head.position.set(0, H * 1.15, L / 2 + 0.05); head.add(mesh(headG, CLOTH)); g.add(b, head); g.userData = { head, body: b, L, kind }; return g;
    },
    vehicle(kind) {
      const col = { medical: '#d8d8d2', recovery: '#d99a08', course: '#b01c14' }[kind] || '#c8c8c4', truck = kind === 'recovery', L = truck ? 6.2 : 4.5, w = 1.86, hl = L / 2;
      const G = once('v' + kind, () => { const P = new Shape(), R = new Shape();
        const cut = (pts, wd, cl, S = P, bev = .05) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: wd - bev * 2, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .8, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -(wd / 2 - bev)); g.rotateY(-Math.PI / 2); g.deleteAttribute('uv'); g.deleteAttribute('normal'); S.add(g, cl); };
        const wy = .4, fr = hl - .92, rr = -hl + (truck ? 1.25 : .9), arch = (x, r, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI * (1 - k / n); return [x - Math.cos(Math.PI - a) * r, wy + Math.sin(a) * r]; });
        // the lower body with real wheel arches, then the glass, then the roof on its pillars
        const low = [[-hl + .04, .42], ...arch(rr, .47).map(p => p), ...arch(fr, .47), [hl - .05, .42], [hl, .7], [hl - .06, .98]];
        if (truck) { cut([...low, [hl - .1, 1.12], [hl - 1.95, 1.12], [hl - 1.95, .92], [-hl, .92]], w, col); cut([[hl - .14, 1.1], [hl - .62, 1.98], [hl - 1.9, 1.98], [hl - 1.95, 1.1]], w - .1, '#0b0e11', R, .03); cut([[hl - .6, 1.95], [hl - .72, 2.08], [hl - 1.85, 2.08], [hl - 1.95, 1.95]], w - .06, col); cut([[hl - 1.7, 1.08], [hl - 1.98, 1.08], [hl - 1.98, 2.0], [hl - 1.76, 2.0]], w - .02, col);
          cut([[-hl, .92], [hl - 2.02, .92], [hl - 2.02, 1.02], [-hl, 1.02]], w + .06, '#2a2c2f'); for (const s of [-1, 1]) P.loft([[s * .42, 1.0, -hl + 1.7, .07, .07], [s * .14, 2.35, -hl + .1, .05, .05]], 6, '#26282b'); P.loft([[-.2, 2.33, -hl + .1, .06, .06], [.2, 2.33, -hl + .1, .06, .06]], 8, '#8a8d90'); P.loft([[0, 2.3, -hl + .08, .012, .012], [0, 1.5, -hl + .06, .012, .012]], 5, '#8a8d90'); P.ball(0, 1.42, -hl + .06, .07, .1, .05, '#c9201a', 7, 5); }
        else { cut([...low, [hl - .95, 1.12], [hl - 1.2, 1.16], [-hl + .1, 1.14], [-hl, .86]], w, col); cut([[hl - 1.12, 1.12], [hl - 1.82, 1.68], [-hl + .5, 1.7], [-hl + .1, 1.12]], w - .14, '#0b0e11', R, .05); cut([[hl - 1.78, 1.66], [hl - 1.95, 1.76], [-hl + .62, 1.78], [-hl + .44, 1.68]], w - .2, col); for (const x of [hl - 2.35, -hl + 1.25]) cut([[x, 1.1], [x - .02, 1.7], [x + .08, 1.7], [x + .1, 1.1]], w - .11, col); cut([[-hl + .1, 1.1], [-hl + .52, 1.7], [-hl + .64, 1.7], [-hl + .24, 1.1]], w - .1, col); }
        const bx = (a, b, c, x, y, z, cl, S = P) => S.add(new THREE.BoxGeometry(a, b, c), cl, x, y, z);
        for (const s of [-1, 1]) { bx(.36, .15, .05, s * .66, .84, hl - .02, '#e9e6da'); bx(.16, .24, .05, s * .8, .84, -hl + .02, '#8a1010'); bx(.1, .14, .16, s * (w / 2 + .1), 1.18, hl - 1.3, col); if (kind === 'medical') bx(.02, .2, L * .72, s * (w / 2 + .006), .78, -.1, '#c4341a'); if (kind === 'course') bx(.02, .3, .5, s * (w / 2 + .006), .8, -.1, '#e8e4d8'); }
        bx(w - .2, .2, .1, 0, .5, hl + .02, '#17181a'); bx(w - .2, .2, .1, 0, .5, -hl - .02, '#17181a'); bx(.8, .13, .04, 0, .84, hl - .005, '#101113'); bx(.52, .11, .02, 0, .66, -hl - .02, '#d8d4c4');
        for (const z of [fr, rr]) for (const s of [-1, 1]) { const t = new THREE.CylinderGeometry(.39, .39, .25, 20).rotateZ(Math.PI / 2), h = new THREE.CylinderGeometry(.22, .24, .27, 12).rotateZ(Math.PI / 2); R.add(t, '#101113', s * (w / 2 - .12), .39, z); P.add(h, '#8f9396', s * (w / 2 - .12), .39, z); }
        return [P.done(true), R.done(true)]; });
      const g = new THREE.Group(); g.add(mesh(G[0], SHELL), mesh(G[1], SHELL)); const bar = new THREE.Mesh(once('bar' + kind, () => new THREE.CapsuleGeometry(.07, .9, 4, 8).rotateZ(Math.PI / 2)), once('barm' + kind, () => new THREE.MeshBasicMaterial({ color: kind === 'medical' ? 0x2a6aff : 0xff9a10 }))); bar.position.set(0, truck ? 2.16 : 1.86, truck ? hl - 1.3 : -.2); bar.userData.isBar = true; g.add(bar); g.userData = { bar, kind }; return g;
    },
  };
}

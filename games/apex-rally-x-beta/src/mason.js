// Apex Rally Beta: the builder's yard. Walls, columns, domes, roofs and rigs are put together from solid shapes, each with real
// thickness, and sorted by material, so a whole village is a handful of draws. The surfaces are the same CC0 photographs as
// the ground, evened out so that a building's own colour is painted over their grain.
// Produced by Jack Orville Rose Jr
import * as THREE from 'three/webgpu';
import { texture, uv, vec3, vec4, float, attribute, normalWorld, cameraViewMatrix, normalize, uniform, sin, positionWorld, smoothstep, time as clock } from 'three/tsl';
import { makeCanvas } from './util.js';
import { loadBitmap } from './surfaces.js';
import { treeModels } from './flora.js';

// photograph, metres it covers, roughness, metalness
const MAT = { plaster: ['plaster', 3, 0.9, 0], stone: ['wallstone2', 2.6, 0.92, 0], brick: ['brick', 2.2, 0.9, 0], plank: ['plank', 2.4, 0.86, 0], grey: ['greywood', 2.2, 0.9, 0], tile: ['rooft', 2.6, 0.75, 0], slate: ['slab', 2.4, 0.6, 0], tin: ['corr', 2.4, 0.5, 0.4], conc: ['conc', 4, 0.88, 0], ashlar: ['stone', 3.2, 0.8, 0], rock: ['cliff', 9, 0.92, 0], lava: ['ballast', 5, 0.9, 0], snow: ['wsnow', 6, 0.7, 0], ice: ['ice2', 3.5, 0.12, 0], thatch: ['thatch2', 2.4, 0.95, 0], sand: ['wsand', 3, 0.95, 0], bark: ['leaf/b_oak', 2.4, 0.95, 0], paint: [null, 1, 0.42, 0], metal: [null, 1, 0.35, 0.8], gold: [null, 1, 0.28, 1], glass: [null, 1, 0.08, 0], lamp: [null, 1, 0.5, 0], glow: [null, 1, 1, 0], cloth: [null, 1, 0.85, 0], beam: [null, 1, 1, 0] };
const maps = new Map();
export async function evened(name) {
  if (maps.has(name)) return maps.get(name);
  const [cb, nb] = await Promise.all([loadBitmap('s/' + name + '_c.webp'), name.startsWith('leaf/') ? null : loadBitmap('s/' + name + '_n.webp')]), N = 512;
  const mk = (b, even) => { const cv = makeCanvas(N, N), c = cv.getContext('2d', { willReadFrequently: true }); if (b) c.drawImage(b, 0, 0, N, N); else { c.fillStyle = even ? '#bbb' : '#8080ff'; c.fillRect(0, 0, N, N); }
    const im = c.getImageData(0, 0, N, N), d = im.data; if (even) { let m = 0; for (let k = 0; k < d.length; k += 4) m += (d[k] * 0.3 + d[k + 1] * 0.55 + d[k + 2] * 0.15); m /= N * N; const mr = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) { mr[0] += d[k]; mr[1] += d[k + 1]; mr[2] += d[k + 2]; } for (let j = 0; j < 3; j++) mr[j] /= N * N; for (let k = 0; k < d.length; k += 4) { const l = (d[k] * 0.3 + d[k + 1] * 0.55 + d[k + 2] * 0.15) / m; for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, (l * 0.55 + d[k + j] / Math.max(4, mr[j]) * 0.45) * 188); } }
    else for (let k = 0; k < d.length; k += 4) { const x = d[k] / 127.5 - 1, y = d[k + 1] / 127.5 - 1; d[k + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); }
    c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.shared = true; if (even) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const o = { c: mk(cb, true), n: mk(nb, false) }; maps.set(name, o); return o;
}
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

export class Mason {
  constructor(x = 0, y = 0, z = 0, yaw = 0) { this.out = {}; this.at(x, y, z, yaw); this.moving = []; }
  at(x, y, z, yaw = 0) { this.M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); return this; }
  // any shape: placed, turned, painted, and its picture laid on in metres from whichever side it faces
  geo(mat, g, x, y, z, col = '#fff', rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); h.deleteAttribute('uv'); if (!h.attributes.normal) h.computeVertexNormals();
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); h.applyMatrix4(_m);
    const p = h.attributes.position, n = h.attributes.normal, A = this.out[mat] || (this.out[mat] = { p: [], n: [], c: [], uv: [] }), T = MAT[mat][1], w = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(this.M); _c.set(col); const cr = _c.r, cg = _c.g, cb = _c.b;
    for (let k = 0; k < p.count; k += 3) {
      const ax = (n.getX(k) + n.getX(k + 1) + n.getX(k + 2)), ay = (n.getY(k) + n.getY(k + 1) + n.getY(k + 2)), az = (n.getZ(k) + n.getZ(k + 1) + n.getZ(k + 2)), side = Math.abs(ay) > Math.abs(ax) * 1.1 && Math.abs(ay) > Math.abs(az) * 1.1 ? 1 : Math.abs(ax) > Math.abs(az) ? 0 : 2;
      for (let j = k; j < k + 3; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j); A.uv.push((side === 0 ? Z : X) / T, (side === 1 ? Z : Y) / T); w.set(X, Y, Z).applyMatrix4(this.M); A.p.push(w.x, w.y, w.z); w.set(n.getX(j), n.getY(j), n.getZ(j)).applyMatrix3(nm).normalize(); A.n.push(w.x, w.y, w.z); A.c.push(cr, cg, cb); }
    }
    h.dispose(); return this;
  }
  box(m, x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { return this.geo(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, col, rx, ry, rz); }
  cyl(m, x, y, z, r0, r1, h, col, seg = 18, rx = 0, rz = 0) { return this.geo(m, new THREE.CylinderGeometry(r1, r0, h, seg, 1), x, y + h / 2, z, col, rx, 0, rz); }
  ball(m, x, y, z, r, col, sy = 1, half = false, seg = 20) { return this.geo(m, new THREE.SphereGeometry(r, seg, half ? 8 : 14, 0, 6.2832, 0, half ? 1.5708 : 3.1416), x, y, z, col, 0, 0, 0, 1, sy, 1); }
  lathe(m, x, y, z, prof, col, seg = 24, half = 6.2832) { return this.geo(m, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg, 0, half), x, y, z, col); }
  // a beam between two points
  bar(m, a, b, w, col, d = w) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pit = -Math.asin((b[1] - a[1]) / L); const g = new THREE.BoxGeometry(w, d, L); g.applyMatrix4(new THREE.Matrix4().makeRotationX(pit)); return this.geo(m, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, col, 0, yaw, 0); }
  limb(m, a, b, r0, r1, col) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 9, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.geo(m, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, col); }
  // a clump of real leaves, drawn with the trees
  leaves(x, y, z, s, col) { const p = new THREE.Vector3(x, y, z).applyMatrix4(this.M); (this.leafy || (this.leafy = [])).push([p.x, p.y - s * 0.6, p.z, x * 3.1, s, s * 0.8, 1, col]); return this; }
  // a solid from an outline (x, y), d deep
  slab(m, pts, x, y, z, d, col, ry = 0, holes = []) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -d / 2); return this.geo(m, g, x, y, z, col, 0, ry, 0); }
  // a roof with two slopes, ridge along z, with real eaves and thickness
  gable(m, x, y, z, w, d, h, col, o = {}) { const ov = o.over ?? 0.45, t = o.t ?? 0.16, hw = w / 2, sl = h / hw, ex = hw + ov, ey = -ov * sl; for (const s of [-1, 1]) this.slab(m, s > 0 ? [[0, h], [ex, ey], [ex, ey + t], [0, h + t * 1.25]] : [[0, h], [0, h + t * 1.25], [-ex, ey + t], [-ex, ey]], x, y, z, d + ov * 2, col); if (o.trim) { for (const s of [-1, 1]) for (const e of [-1, 1]) this.slab('paint', s > 0 ? [[0, h - 0.18], [ex, ey - 0.18], [ex, ey + 0.05], [0, h + 0.05]] : [[0, h - 0.18], [0, h + 0.05], [-ex, ey + 0.05], [-ex, ey - 0.18]], x, y, z + e * (d / 2 + ov - 0.02), 0.07, o.trim); } return this; }
  window(x, y, z, w, h, face, frame = '#e8e6de', o = {}) { // face: turn about y, 0 looks to +z
    const c = Math.cos(face), s = Math.sin(face), P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c]; const put = (m, dx, y0, dz, ww, hh, dd, col) => { const q = P(dx, dz); this.box(m, q[0], y0, q[1], ww, hh, dd, col, face); };
    put('glass', 0, y, 0.0, w, h, 0.05, '#1c262e'); put('lamp', 0, y + 0.03, -0.012, w * 0.96, h * 0.94, 0.05, '#ffbf70'); for (const e of [-1, 1]) put('paint', e * (w / 2 + 0.05), y - 0.05, 0.03, 0.1, h + 0.1, 0.12, frame); put('paint', 0, y + h, 0.03, w + 0.2, 0.1, 0.12, frame); put('paint', 0, y - 0.12, 0.06, w + 0.3, 0.1, 0.22, frame); put('paint', 0, y, 0.03, 0.045, h, 0.07, frame); put('paint', 0, y + h * 0.5, 0.03, w, 0.045, 0.07, frame);
    if (o.shut) for (const e of [-1, 1]) put('plank', e * (w / 2 + 0.1 + w * 0.26), y - 0.03, 0.04, w * 0.48, h + 0.06, 0.06, o.shut); return this; }
  door(x, y, z, w, h, face, col = '#4a3626', frame = '#e8e6de') { const c = Math.cos(face), s = Math.sin(face), put = (m, dx, y0, dz, ww, hh, dd, k) => this.box(m, x + dx * c + dz * s, y0, z - dx * s + dz * c, ww, hh, dd, k, face); put('plank', 0, y, 0.02, w, h, 0.08, col); for (const e of [-1, 1]) put('paint', e * (w / 2 + 0.06), y, 0.04, 0.13, h + 0.12, 0.13, frame); put('paint', 0, y + h, 0.04, w + 0.26, 0.13, 0.15, frame); put('metal', w * 0.36, y + h * 0.46, 0.09, 0.05, 0.14, 0.05, '#777'); return this; }
  // a whole house: stands from below the ground, so a slope never shows under it
  house(x, z, w, d, h, rh, o = {}) {
    const wall = o.wall || 'plaster', wc = o.wc || '#e8e4da', fr = o.frame || '#ece9e0', T = 0.02, base = o.base ?? -1.8; this.box(wall, x, base, z, w, h - base, d, wc); this.box('stone', x, base, z, w + 0.14, 0.45 - base, d + 0.14, o.plinth || '#8d867a');
    for (const e of [-1, 1]) this.slab(wall, [[-w / 2, 0], [w / 2, 0], [0, rh]], x, h, z + e * (d / 2 - 0.1), 0.2, wc); this.gable(o.roof || 'tile', x, h, z, w, d, rh, o.rc || '#9a5238', { trim: o.trim, over: o.over, t: o.rt }); if (o.snow) this.gable('snow', x, h + 0.15, z, w - 0.1, d - 0.2, rh, '#f2f6fa', { t: 0.22 });
    const nz = Math.max(1, Math.floor(d / 3.2)), floors = Math.max(1, Math.floor(h / 2.8)); for (let f = 0; f < floors; f++) for (let k = 0; k < nz; k++) for (const e of [-1, 1]) this.window(x + e * (w / 2 + T), 0.95 + f * 2.8, z + (k - (nz - 1) / 2) * (d / nz), o.ww || 0.9, 1.15, e * Math.PI / 2, fr, o);
    if (!o.noDoor) this.door(x + (o.dx || 0), 0, z + d / 2 + T, 1.0, 2.05, 0, o.doorC, fr); const nx = Math.max(2, Math.floor(w / 2.6)); for (let f = 0; f < floors; f++) for (let k = 0; k < nx; k++) { const px = (k - (nx - 1) / 2) * (w / nx); if (!f && !o.noDoor && Math.abs(px - (o.dx || 0)) < 1.1) continue; for (const e of [1, -1]) this.window(x + px, 0.95 + f * 2.8, z + e * (d / 2 + T), o.ww || 0.9, 1.15, e > 0 ? 0 : Math.PI, fr, o); }
    if (o.chimney !== false) { const cx = x + w * 0.2, cz = z - d * 0.22, cy = h + rh * 0.35; this.box('brick', cx, cy, cz, 0.62, rh * 0.65 + 0.9, 0.62, o.cc || '#8a5a48'); this.box('conc', cx, cy + rh * 0.65 + 0.9, cz, 0.76, 0.12, 0.76, '#8a857c'); } return this;
  }
  // something that turns or moves: its own mesh, spun by update(t)
  part(build, spin) { const m = new Mason(); build(m); this.moving.push({ m, spin, M: this.M.clone() }); return this; }

  async meshes(w) {
    const g = new THREE.Group(), add = async (out, parent) => {
      for (const [name, A] of Object.entries(out)) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); G.computeBoundingSphere(); const m = new THREE.Mesh(G, await material(name, w)); m.castShadow = name !== 'glow' && name !== 'lamp' && name !== 'beam'; m.receiveShadow = true; m.userData.solid = true; parent.add(m); } };
    if (this.leafy) { const B = treeModels('bush', { detail: 1 }), bc = new THREE.Color('#6a7e44'); w.treeMesh(B.near, this.leafy.map(l => { const c = new THREE.Color(l[7]); return [l[0], l[1], l[2], l[3], l[4], l[5], l[6], c.r / bc.r, c.g / bc.g, c.b / bc.b]; }), w.treeMaterial('back')); }
    await add(this.out, g); for (const q of this.moving) { const p = new THREE.Group(), i = new THREE.Group(); p.applyMatrix4(q.M); p.add(i); await add(q.m.out, i); q.g = i; g.add(p); } return g;
  }
}
// materials belong to one stage (they know its shade and its light) and are made once each
export async function material(name, w) {
  const C = w.masonMats || (w.masonMats = {}); if (C[name]) return C[name];
  const [photo, , rough, metal] = MAT[name], m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMapIntensity: metal ? 1.2 : name === 'glass' || name === 'ice' ? 1.3 : 0.6 }), vc = attribute('color', 'vec3');
  let c = vc; if (photo) { const t = await evened(photo); c = texture(t.c, uv()).rgb.mul(vc).mul(1.95); m.normalMap = t.n; m.normalMap.userData.shared = true; m.normalScale = new THREE.Vector2(0.9, 0.9); }
  m.colorNode = vec4(name === 'glass' ? c.mul(0.6) : c, 1);
  if (name === 'lamp') { m.emissiveNode = vc.mul(w.nightU.mul(2.4)); m.colorNode = vec4(vc.mul(0.06), 1); }
  else if (name === 'beam') { m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending; m.side = THREE.DoubleSide; m.colorNode = vec4(0, 0, 0, 1); m.emissiveNode = vc.mul(w.nightU.mul(0.35).add(0.05)); m.opacityNode = smoothstep(0, 0.6, w.nightU.mul(0.5).add(0.12)); }
  else if (name === 'glow') { m.emissiveNode = vc.mul(sin(clock.mul(1.7).add(positionWorld.x.mul(0.31)).add(positionWorld.y.mul(0.6))).mul(0.2).add(1)).mul(5); m.colorNode = vec4(0.02, 0.01, 0.01, 1); }
  else { const top = w.loc.surface === 'snow' || w.loc.trees.snowy; if (top && name !== 'glass' && name !== 'ice') { const k = smoothstep(0.45, 0.75, normalWorld.y); m.colorNode = vec4(c.mul(k.oneMinus()).add(vec3(0.86, 0.9, 0.95).mul(k)), 1); } m.emissiveNode = c.mul(w.fillNode()).mul(name === 'ice' ? 2.4 : 1); if (name === 'ice') m.emissiveNode = m.emissiveNode.add(vec3(0.02, 0.10, 0.16).mul(w.nightU.mul(3).add(0.5))); }
  return (C[name] = m);
}

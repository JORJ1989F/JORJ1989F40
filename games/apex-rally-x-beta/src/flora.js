// Apex Rally Beta: the woods. Every leaf, needle, frond and bark comes from a photograph (tex/leaf, see LICENSES.txt), pressed
// into one 2048 picture when the game starts. Trees are grown from it in code: a trunk that bends, limbs that split, and
// boughs of real leaves, as a near model with branches and a light far model for the hillsides.
// Produced by Jack Orville Rose Jr
import * as THREE from 'three/webgpu';
import { mulberry32, clamp, lerp, makeCanvas } from './util.js';
import { loadBitmap } from './surfaces.js';

const AT = 2048;
export const CELL = {
  oak: [0, 0, 512, 512], maple: [512, 0, 512, 512], birch: [1024, 0, 512, 512], olive: [1536, 0, 512, 512],
  pine: [0, 512, 512, 512], bough: [512, 512, 512, 512], shrub: [1024, 512, 512, 512], blossom: [1536, 512, 512, 512],
  conifer: [4, 1028, 504, 1016], palm: [512, 1024, 256, 512], fern: [768, 1024, 256, 512], tuft: [1024, 1024, 512, 512], flowers: [1536, 1024, 512, 512],
  b_oak: [512, 1540, 256, 504], b_pine: [772, 1540, 252, 504], b_birch: [1028, 1540, 252, 504], b_palm: [1284, 1540, 252, 504], b_willow: [1540, 1540, 252, 504], bamboo: [1796, 1540, 248, 504],
};
let atlasP = null, atlasT = null; export const LUM = {}; // the average light of each picture, so a leaf's own colour comes out true
export const foliageAtlas = () => atlasT;
export function prepareFlora(aniso = 4, small = false) { return atlasP || (atlasP = makeAtlas(aniso, small).then(t => (atlasT = t))); }
async function makeAtlas(aniso, small) {
  const names = ['oak', 'maple', 'aspen', 'olive', 'pine', 'spruce', 'shrub', 'blossom', 'palm', 'fern', 'tuft', 'flowers', 'willow', 'b_oak_c', 'b_pine_c', 'b_birch_c', 'b_palm_c', 'b_willow_c'], I = {};
  await Promise.all(names.map(async n => { I[n] = await loadBitmap((small ? 's/' : '') + 'leaf/' + n + '.webp'); }));
  const cv = makeCanvas(AT, AT), c = cv.getContext('2d', { willReadFrequently: true }), r = mulberry32(2029);
  // red is how light the leaf is, green marks the wood: turned into three near-white leaves, dark, middle and bright, for each tree's own tint
  const cut = (n, lo = 0.62, S = 384, flat = 0.45) => { const b = I[n]; if (!b) return null; const w = S, h = Math.round(S * b.height / b.width), a = makeCanvas(w, h), x = a.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data; let m = 0, k2 = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { m += d[k]; k2++; } m = m / Math.max(1, k2) / 255 || 0.5;
    return [0.5, 0.78, 1.08].map(g => { const o = makeCanvas(w, h), y = o.getContext('2d'), q = new ImageData(new Uint8ClampedArray(d), w, h), e = q.data;
      for (let k = 0; k < e.length; k += 4) { const wood = d[k + 1] > 60 && d[k] < 170 ? 1 : 0, l = clamp(lo * (flat + (1 - flat) * (d[k] / 255) / m), 0, 1.1) * g * 255; if (wood) { e[k] = 96 * g; e[k + 1] = 84 * g; e[k + 2] = 70 * g; } else { e[k] = l * 0.95; e[k + 1] = l; e[k + 2] = l * 0.8; } }
      y.putImageData(q, 0, 0); return o; }); };
  const put = (im, x, y, size, ang) => { if (!im) return; const h = size * im.height / im.width; c.save(); c.translate(x, y); c.rotate(ang); c.drawImage(im, -size / 2, -h * 0.94, size, h); c.restore(); };
  // a clump of the crown: branches springing outwards from the middle, the dark ones first and the bright ones last
  const clump = (cell, src, count, size, reach = 0.36) => { if (!src) return; const [x0, y0, w, h] = CELL[cell], cx = x0 + w / 2, cy = y0 + h / 2; c.save(); c.beginPath(); c.rect(x0 + 3, y0 + 3, w - 6, h - 6); c.clip();
    for (let k = 0; k < count; k++) { const t = k / count, a = r() * 6.283, d = Math.sqrt(r()) * reach * w * (1 - t * 0.25), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.92, lit = t + (r() - 0.5) * 0.4 - (y - cy) / h * 0.7; put(src[lit < 0.36 ? 0 : lit < 0.78 ? 1 : 2], x, y + size * 0.3, size * (0.75 + r() * 0.5), a + Math.PI / 2 + (r() - 0.5) * 0.9); } c.restore(); };
  const S = { oak: cut('oak'), maple: cut('maple'), aspen: cut('aspen'), olive: cut('olive'), pine: cut('pine', 0.56), spruce: cut('spruce', 0.56, 512), shrub: cut('shrub'), blossom: cut('blossom', 0.86), palm: cut('palm', 0.62, 256), fern: cut('fern', 0.62, 256), tuft: cut('tuft', 0.72, 512, 0.68) };
  clump('oak', S.oak, 74, 160, 0.27); clump('maple', S.maple, 66, 170, 0.27); clump('birch', S.aspen, 58, 160, 0.28); clump('olive', S.olive, 30, 200, 0.22); clump('pine', S.pine, 52, 175, 0.26); clump('shrub', S.shrub, 26, 215, 0.2); clump('blossom', S.blossom, 28, 200, 0.24);
  // one bough of spruce, base at the left edge, tip at the right
  if (S.spruce) { const [x0, y0, w, h] = CELL.bough; for (const g of [1, 2]) { c.save(); c.translate(x0 + 2, y0 + h / 2); c.rotate(Math.PI / 2); const s = h * (g === 1 ? 0.98 : 0.86); c.drawImage(S.spruce[g], -s / 2, -w * 0.99, s, w * 0.98); c.restore(); } }
  // a whole spruce, tier over tier, for the far models and the heart of the near ones
  if (S.spruce) { const [x0, y0, w, h] = CELL.conifer, cx = x0 + w / 2, T = 21; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.strokeStyle = '#4a4238'; c.lineWidth = 12; c.beginPath(); c.moveTo(cx, y0 + h); c.lineTo(cx, y0 + 40); c.stroke();
    for (let t = T - 1; t >= 0; t--) { const u = t / (T - 1), y = y0 + 6 + (h - 70) * Math.pow(u, 0.9), half = (w / 2 - 6) * (0.09 + 0.91 * Math.pow(u, 0.82)); for (const f of [-1, 1, -0.62, 0.62, -0.25, 0.25, 0]) { const len = half * (f === 0 ? 0.62 : 0.62 + Math.abs(f) * 0.42) * (0.88 + r() * 0.24), an = f * (1.98 - u * 0.22) + (r() - 0.5) * 0.16, im = S.spruce[Math.abs(f) > 0.8 ? 0 : Math.abs(f) > 0.4 ? 1 : 2 - (r() < 0.35 ? 1 : 0)]; c.save(); c.translate(cx, y); c.rotate(f === 0 ? Math.PI : an + (Math.abs(f) < 0.5 ? Math.sign(f) * 0.9 : 0)); const lw = len * 0.74; c.drawImage(im, -lw / 2, -len, lw, len); c.restore(); } } c.restore(); }
  const flat = (n, cell, src) => { if (!src) return; const [x, y, w, h] = CELL[cell]; c.drawImage(src, x + 2, y + 2, w - 4, h - 4); }; flat('palm', 'palm', S.palm && S.palm[2]); flat('fern', 'fern', S.fern && S.fern[2]); flat('tuft', 'tuft', S.tuft && S.tuft[2]); if (I.flowers) { const [x, y, w, h] = CELL.flowers; c.drawImage(I.flowers, x, y, w, h); }
  const img = c.getImageData(0, 0, AT, AT), d = img.data;
  for (let k = 0; k < d.length; k += 4) if (d[k + 3] < 12) { d[k] = 118; d[k + 1] = 124; d[k + 2] = 96; d[k + 3] = 0; }
  c.putImageData(img, 0, 0);
  for (const b of ['b_oak', 'b_pine', 'b_birch', 'b_palm', 'b_willow']) if (I[b + '_c']) { const [x, y, w, h] = CELL[b]; c.drawImage(I[b + '_c'], x - 1, y - 2, w + 3, h + 5); }
  { const [x, y, w, h] = CELL.bamboo; const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#7f8f55'); g.addColorStop(0.5, '#b7c583'); g.addColorStop(1, '#7f8f55'); c.fillStyle = g; c.fillRect(x, y, w, h); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(60,70,30,.6)'; c.fillRect(x, y + k * h / 6, w, 7); c.fillStyle = 'rgba(240,240,210,.5)'; c.fillRect(x, y + k * h / 6 + 7, w, 5); } }
  { const e = c.getImageData(0, 0, AT, AT).data; for (const [k, [x, y, w, h]] of Object.entries(CELL)) { let m = 0, n = 0; for (let j = y; j < y + h; j += 3) for (let i = x; i < x + w; i += 3) { const q = (j * AT + i) * 4; if (e[q + 3] > 128) { m += Math.pow((e[q] * 0.3 + e[q + 1] * 0.55 + e[q + 2] * 0.15) / 255, 2.2); n++; } } LUM[k] = Math.max(0.03, m / Math.max(1, n)); } }
  const out = c.getImageData(0, 0, AT, AT), t = new THREE.DataTexture(new Uint8Array(out.data.buffer), AT, AT, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  for (const n of names) I[n] && I[n].close && I[n].close();
  return t;
}

// a model is plain arrays until it is finished: position, normal, colour, uv and aFx (how far the wind moves it, how leafy it is)
class Builder {
  constructor(seed) { this.p = []; this.n = []; this.c = []; this.uv = []; this.fx = []; this.idx = []; this.r = mulberry32(seed); }
  v(x, y, z, nx, ny, nz, col, u, v, leaf) { const l = Math.hypot(nx, ny, nz) || 1, h = Math.max(y - 1.2, 0); this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.c.push(col[0], col[1], col[2]); this.uv.push(u, v); this.fx.push(h * h * 0.008 * (leaf ? 1.25 : 1), leaf ? 1 : 0); return this.p.length / 3 - 1; }
  uvOf(cell, s, t) { return [(cell[0] + cell[2] * s) / AT, (cell[1] + cell[3] * t) / AT]; }
  card(o, a, b, cell, colF, norF, flip = false) { const id = []; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = o[0] + a[0] * s + b[0] * t, y = o[1] + a[1] * s + b[1] * t, z = o[2] + a[2] * s + b[2] * t, nn = norF(x, y, z), uv = this.uvOf(cell, flip ? 0.5 - s * 0.5 : s * 0.5 + 0.5, 0.5 - t * 0.5); id.push(this.v(x, y, z, nn[0], nn[1], nn[2], colF(x, y, z), uv[0], uv[1], true)); } this.idx.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
  tri(o, a, b, cell, colF, norF) { const id = []; for (const [s, t, us] of [[-1.12, -1, 0], [1.12, -1, 1], [0, 1.04, 0.5]]) { const x = o[0] + a[0] * s + b[0] * t, y = o[1] + a[1] * s + b[1] * t, z = o[2] + a[2] * s + b[2] * t, nn = norF(x, y, z), uv = this.uvOf(cell, us, 0.5 - t * 0.5); id.push(this.v(x, y, z, nn[0], nn[1], nn[2], colF(x, y, z), uv[0], uv[1], true)); } this.idx.push(id[0], id[1], id[2]); }
  // a leaf or bough that bends: a strip along a path, base first
  strip(pts, side, wid, cell, colF, norF, vert) { let a = null; for (let k = 0; k < pts.length; k++) { const t = k / (pts.length - 1), q = pts[k], w = wid; const L = [q[0] - side[0] * w, q[1] - side[1] * w, q[2] - side[2] * w], R = [q[0] + side[0] * w, q[1] + side[1] * w, q[2] + side[2] * w], n = norF(q[0], q[1], q[2]), u0 = vert ? this.uvOf(cell, 0, 1 - t) : this.uvOf(cell, t, 0), u1 = vert ? this.uvOf(cell, 1, 1 - t) : this.uvOf(cell, t, 1), c = colF(q[0], q[1], q[2]); const i = this.v(...L, ...n, c, u0[0], u0[1], true), j = this.v(...R, ...n, c, u1[0], u1[1], true); if (a) this.idx.push(a[0], a[1], i, a[1], j, i); a = [i, j]; } }
  tube(pts, sides, col, bark, vScale = 0.24) { let prev = null, acc = 0; for (let k = 0; k < pts.length; k++) { const [x, y, z, rad] = pts[k], ring = []; if (k) acc += Math.hypot(x - pts[k - 1][0], y - pts[k - 1][1], z - pts[k - 1][2]); const vv = (acc * vScale) % 2, v2 = vv > 1 ? 2 - vv : vv; for (let s = 0; s <= sides; s++) { const a = s / sides * 6.2832, cx = Math.cos(a), cz = Math.sin(a), uv = this.uvOf(CELL[bark], 0.02 + 0.96 * (s / sides), 0.02 + 0.96 * v2); ring.push(this.v(x + cx * rad, y, z + cz * rad, cx, 0.15, cz, col, uv[0], uv[1], false)); } if (prev) for (let s = 0; s < sides; s++) this.idx.push(prev[s], ring[s], prev[s + 1], prev[s + 1], ring[s], ring[s + 1]); prev = ring; } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.fx, 2)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
}
// a leaf's own colour, a little greyer than the paint box says: real woods are quiet
const rgb = (hex, k = 1) => { const c = new THREE.Color(hex), g = (c.r * 0.3 + c.g * 0.55 + c.b * 0.15), q = k === 1 ? 0 : 0.2; return [lerp(c.r, g, q) * k, lerp(c.g, g, q) * k, lerp(c.b, g, q) * k]; };
const SNOW = [1.7, 1.78, 1.86], mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Broadleaf: trunk, limbs that reach into the crown, and clumps of real branches over an uneven dome
function broadleaf(B, o, far, D) {
  const r = B.r, bark = rgb(o.barkC || '#b8b0a4', 0.9), leaf = rgb(o.leaf, 1.05 / LUM[o.cell]), cell = CELL[o.cell], H = o.trunkH, R = o.r0, [cw, ch] = o.crown, cy = o.cy, lean = o.lean || 0;
  if (H > 0) B.tube(far ? [[0, -0.3, 0, R * 1.2], [lean, cy, 0, R * 0.45]] : [[0, -0.3, 0, R * 1.9], [lean * 0.05, 0.35, 0, R * 1.18], [lean * 0.3, H * 0.4, 0.06, R], [lean * 0.7, H * 0.85, -0.05, R * 0.78], [lean, cy, 0, R * 0.42]], far ? 3 : D > 1 ? 8 : 6, bark, o.bark);
  const y0 = cy - ch, yT = cy + ch, N = far ? o.clumps[0] : o.clumps[1], K = o.size;
  const colF = (x, y, z) => { const h = clamp((y - y0) / (yT - y0), 0, 1), out = clamp(Math.hypot(x / cw, (y - cy) / ch, z / cw), 0, 1.2); let c = leaf.map(v => v * lerp(0.46, 1.06, h) * (0.55 + 0.45 * out)); if (o.snow && h > 0.3) c = mixc(c, SNOW, 0.6 * h); return c; };
  const norF = (x, y, z) => [x - lean, (y - cy) * 0.9 + ch * 0.62, z];
  for (let k = 0; k < N; k++) {
    // spread evenly over the dome, some inside it, each a little out of place
    const g = k * 2.39996, u = (k + 0.5) / N, dy = 1 - u * (o.flat ? 1.25 : 1.75), s = Math.sqrt(Math.max(0, 1 - dy * dy)), q = (k % 4 === 3 ? 0.42 : 0.74) + (r() - 0.5) * 0.24, bx = lean + Math.cos(g) * s * cw * q, by = cy + dy * ch * q, bz = Math.sin(g) * s * cw * q, sz = K * (0.82 + r() * 0.4);
    if (far) { const a = g + 1.57 + (r() - 0.5) * 0.8; B.card([bx, by, bz], [Math.cos(a) * sz * 1.22, (r() - 0.5) * 0.3, Math.sin(a) * sz * 1.22], [0, sz * 1.1, 0], cell, colF, norF, r() < 0.5); if (k % 2 === 0) B.card([bx, by + 0.1, bz], [Math.cos(a + 1.5) * sz * 1.2, 0.1, Math.sin(a + 1.5) * sz * 1.2], [Math.cos(a) * 0.5, sz * 0.95, Math.sin(a) * 0.5], cell, colF, norF); continue; }
    if (H > 0 && k < (D > 1 ? 9 : 5)) { const h0 = lerp(H * 0.62, cy, r()); B.tube([[lean * h0 / cy, h0, 0, R * 0.44], [lerp(lean * h0 / cy, bx, 0.5) + (r() - 0.5) * 0.3, lerp(h0, by, 0.42) + 0.15, bz * 0.5, R * 0.28], [bx, by, bz, R * 0.1]], 4, bark, o.bark); }
    const m = D > 1 ? 4 : D ? 3 : 2; // cards crossing in each clump: across the line of sight, along it, and tilted
    for (let j = 0; j < m; j++) { const a = g + 1.57 + j * (3.1416 / m) + (r() - 0.5) * 0.7, ti = (r() - 0.5) * 0.9, ox = (r() - 0.5) * K * 0.5, oy = (r() - 0.5) * K * 0.4, oz = (r() - 0.5) * K * 0.5, s2 = sz * (0.82 + r() * 0.32); B.card([bx + ox, by + oy, bz + oz], [Math.cos(a) * s2, (r() - 0.5) * 0.3 * s2, Math.sin(a) * s2], [-Math.sin(a) * Math.sin(ti) * s2, Math.cos(ti) * s2 * 0.95, Math.cos(a) * Math.sin(ti) * s2], cell, colF, norF, r() < 0.5); }
  }
}
// Conifer: rings of drooping boughs round a straight trunk, with the whole tree's picture through the middle for depth
function conifer(B, o, far, D) {
  const r = B.r, bark = rgb(o.barkC || '#8a8078', 0.9), leaf = rgb(o.leaf, 1.1 / LUM.bough), leafC = rgb(o.leaf, 1.1 / LUM.conifer), H = o.H, y0 = o.clear, R = o.R;
  const colAt = (y, rad, k = 1, C = leaf) => { const h = clamp((y - y0) / (H - y0), 0, 1), e = clamp(rad / (R * (1.05 - 0.8 * h)), 0, 1); let c = C.map(v => v * lerp(0.62, 1.08, h) * (0.55 + 0.45 * e) * k); if (o.snow) c = mixc(c, SNOW, (0.34 + 0.34 * h) * (0.55 + 0.45 * e)); return c; };
  const sil = (a, k) => { const ax = [Math.cos(a) * R * 1.02, 0, Math.sin(a) * R * 1.02], hh = (H - y0 * 0.7) / 2; B[far ? 'tri' : 'card']([0, y0 * 0.7 + hh, 0], ax, [0, hh, 0], CELL.conifer, (x, y, z) => colAt(y, Math.max(Math.hypot(x, z), R * 0.5), k, leafC), (x, y, z) => [x, R * 0.5, z], r() < 0.5); };
  if (far) { const a0 = r() * 3.14; for (let k = 0; k < 3; k++) sil(a0 + k * 1.0472, 0.98); return; }
  B.tube([[0, -0.3, 0, o.r0 * 1.7], [0, 0.4, 0, o.r0 * 1.1], [0, H * 0.5, 0, o.r0 * 0.6], [0, H * 0.97, 0, o.r0 * 0.1]], D > 1 ? 8 : 6, bark, o.bark); const a0 = r() * 3.14; sil(a0, 0.62); if (D < 2) sil(a0 + 1.5708, 0.62);
  const T = D > 1 ? o.tiers + 6 : D ? o.tiers + 2 : o.tiers, per = D > 1 ? o.per + 1 : o.per;
  for (let t = 0; t < T; t++) { const u = t / (T - 1), y = lerp(y0, H * 0.965, Math.pow(u, 0.94)), L = R * (0.1 + 0.9 * Math.pow(1 - u, o.taper)) * (0.86 + (t % 3) * 0.09), n = Math.max(3, Math.round(per * (0.55 + 0.45 * (1 - u)))), off = r() * 6.283;
    for (let k = 0; k < n; k++) { const a = off + k / n * 6.283 + (r() - 0.5) * 0.5, len = L * (0.82 + r() * 0.36), dr = o.droop * (0.7 + r() * 0.6), dx = Math.cos(a), dz = Math.sin(a), roll = (r() - 0.5) * 0.6, w = len * 0.4, side = [-dz * Math.cos(roll), Math.sin(roll), dx * Math.cos(roll)];
      const pt = q => [dx * len * q, y + 0.12 * len * q - dr * len * q * q, dz * len * q], pts = D ? [pt(0.04), pt(0.55), pt(1)] : [pt(0.04), pt(1)];
      B.strip(pts, side, w, CELL.bough, (x, yy, z) => colAt(yy + 0.3, Math.hypot(x, z)), (x, yy, z) => [x * 0.7, len * 0.75, z * 0.7], false); } }
  B.card([0, H * 0.965, 0], [R * 0.16, 0, 0], [0, H * 0.055, 0], CELL.conifer, (x, y) => colAt(y, 1), () => [0, 1, 0.3]);
}
function palm(B, o, far, D) {
  const r = B.r, H = o.H, ln = o.lean, leaf = rgb(o.leaf, 1.2 / LUM.palm), top = [ln, H, 0]; B.tube(far ? [[0, -0.3, 0, 0.24], [ln, H, 0, 0.13]] : [[0, -0.3, 0, 0.34], [ln * 0.06, H * 0.12, 0, 0.21], [ln * 0.32, H * 0.45, 0, 0.17], [ln * 0.7, H * 0.78, 0, 0.15], [ln, H, 0, 0.15]], far ? 3 : 7, rgb('#c8bda6'), 'b_palm', 0.4);
  const N = far ? 9 : D > 1 ? 24 : 16; for (let k = 0; k < N; k++) { const a = k * 2.4 + r() * 0.3, u = k / N, up = lerp(1.05, -0.35, u), L = o.R * (0.85 + r() * 0.3), dx = Math.cos(a), dz = Math.sin(a), pts = [], S = far ? 3 : 5; for (let j = 0; j < S; j++) { const q = j / (S - 1), rr = L * q * (1 - 0.12 * q); pts.push([top[0] + dx * rr, top[1] + up * L * 0.55 * q - L * 0.72 * q * q, top[2] + dz * rr]); } const k2 = 0.7 + 0.4 * (1 - u); B.strip(pts, [-dz, 0.1, dx], L * 0.2, CELL.palm, () => leaf.map(v => v * k2), (x, y, z) => [(x - top[0]) * 0.4, 1, (z - top[2]) * 0.4], true); }
}
function bamboo(B, o, far, D) {
  const r = B.r, leaf = rgb(o.leaf, 1.25 / LUM.olive), N = far ? 3 : 8; for (let k = 0; k < N; k++) { const a = k * 2.4, d = 0.25 + r() * 0.7, x = Math.cos(a) * d, z = Math.sin(a) * d, H = o.H * (0.75 + r() * 0.4), lx = Math.cos(a) * 1.3, lz = Math.sin(a) * 1.3; B.tube([[x, -0.2, z, 0.055], [x + lx * 0.25, H * 0.55, z + lz * 0.25, 0.045], [x + lx, H, z + lz, 0.015]], far ? 3 : 5, rgb('#c9d69a'), 'bamboo', 0.5);
    const M = far ? 2 : 5; for (let j = 0; j < M; j++) { const q = 0.5 + 0.5 * (j + r()) / M, cx = x + lx * q * q, cz = z + lz * q * q, y = H * q, s = (far ? 1.35 : 0.8) * (1.1 - q * 0.35), b = r() * 3.14; B.card([cx, y, cz], [Math.cos(b) * s, -0.2 * s, Math.sin(b) * s], [0, s * 0.8, 0], CELL.olive, () => leaf.map(v => v * (0.5 + 0.55 * q)), (px, py, pz) => [px, 1.2, pz], r() < 0.5); } }
}
function plant(B, o) {
  const r = B.r, leaf = rgb(o.leaf, 1.15 / LUM[o.cell || 'fern']);
  if (o.type === 'fern') { for (let k = 0; k < 9; k++) { const a = k * 0.698 + r() * 0.3, L = 0.62 + r() * 0.3, dx = Math.cos(a), dz = Math.sin(a), pts = []; for (let j = 0; j < 4; j++) { const q = j / 3; pts.push([dx * L * q, 0.04 + L * (0.85 * q - 0.72 * q * q), dz * L * q]); } B.strip(pts, [-dz, 0, dx], L * 0.24, CELL.fern, (x, y) => leaf.map(v => v * (0.55 + y)), (x, y, z) => [x * 0.4, 1, z * 0.4], true); } }
  else if (o.type === 'flowers') { const c = CELL.flowers, W = c[2] / 4; for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = r() * 0.6, h = 0.34 + r() * 0.3, w = h * 0.26, f = o.which[k % o.which.length], b = r() * 3.14; B.card([Math.cos(a) * d, h * 0.94, Math.sin(a) * d], [Math.cos(b) * w, 0, Math.sin(b) * w], [0, h, 0], [c[0] + W * f, c[1], W, c[3]], () => [1.1, 1.1, 1.1], () => [0, 1, 0.2]); } }
  else for (const [bx, by, bz, s] of o.blobs) for (let j = 0; j < 4; j++) { const a = r() * 3.14 + j * 0.8, s2 = s * (0.8 + r() * 0.4); B.card([bx + (r() - 0.5) * s * 0.7, by + (r() - 0.4) * s * 0.4, bz + (r() - 0.5) * s * 0.7], [Math.cos(a) * s2, 0, Math.sin(a) * s2], [Math.sin(a) * 0.25 * s2, s2 * 0.85, -Math.cos(a) * 0.25 * s2], CELL[o.cell], (x, y) => leaf.map(v => v * clamp(0.4 + y * 0.7, 0.4, 1.08)), (x, y, z) => [x * 0.8, 0.7, z * 0.8], r() < 0.5); }
}

// Apex Rally X Beta: what grows in the deserts and the fantasy realm of the merged games. These stand still in the wind.
function cactus(B, o, far, D) {
  // a saguaro: a fluted column, a few arms that bend up, the ribs a shade darker in their grooves and pale at the crests
  const r = B.r, base = rgb(o.leaf, 0.95), H = o.H * (0.75 + r() * 0.5), ribs = far ? 6 : 12, seg = far ? 6 : ribs * 2;
  const fluted = (pts) => { let prev = null; for (let k = 0; k < pts.length; k++) { const [x, y, z, rad] = pts[k], ring = []; for (let s = 0; s <= seg; s++) { const a = s / seg * 6.2832, f = Math.cos(a * ribs), q = rad * (1 + 0.09 * f), cx = Math.cos(a), cz = Math.sin(a), sh = 0.78 + 0.3 * (f * 0.5 + 0.5), uv = B.uvOf(CELL.b_birch, 0.5, 0.5);
      ring.push(B.v(x + cx * q, y, z + cz * q, cx, 0.1, cz, [base[0] * sh, base[1] * sh, base[2] * sh], uv[0], uv[1], false)); } if (prev) for (let s = 0; s < seg; s++) B.idx.push(prev[s], ring[s], prev[s + 1], prev[s + 1], ring[s], ring[s + 1]); prev = ring; } };
  fluted([[0, -0.3, 0, o.R * 1.05], [0, H * 0.3, 0, o.R], [0, H * 0.85, 0, o.R * 0.92], [0, H * 0.97, 0, o.R * 0.6], [0, H, 0, o.R * 0.15]]);
  const n = far ? (r() < 0.6 ? 1 : 0) : (r() * 3.2) | 0; for (let k = 0; k < n; k++) { const a = k * 2.4 + r() * 1.2, y = H * (0.34 + r() * 0.26), out = o.R * (2.2 + r() * 0.8), up = H * (0.18 + r() * 0.22), dx = Math.cos(a), dz = Math.sin(a), ar = o.R * 0.6;
    fluted([[dx * o.R * 0.5, y, dz * o.R * 0.5, ar], [dx * out * 0.8, y + 0.05, dz * out * 0.8, ar], [dx * out, y + 0.45, dz * out, ar * 0.97], [dx * out, y + up, dz * out, ar * 0.9], [dx * out, y + up + 0.35, dz * out, ar * 0.25]]); }
}
function shroom(B, o, far, D) {
  const stem = rgb('#efe6d8', 0.95), cap = rgb(o.leaf, 1.0), H = o.H, R = o.R, sides = far ? 6 : D > 1 ? 16 : 12;
  B.tube([[0, -0.3, 0, R * 0.22], [0.1, H * 0.5, 0, R * 0.16], [0, H * 0.92, 0, R * 0.2]], far ? 5 : 9, stem, 'b_birch', 0.3);
  B.tube([[0, H * 0.86, 0, R * 0.2], [0, H * 0.9, 0, R * 0.86], [0, H * 0.98, 0, R], [0, H * 1.1, 0, R * 0.86], [0, H * 1.2, 0, R * 0.5], [0, H * 1.24, 0, 0.04]], sides, cap, 'b_birch', 0.25);
}
function crystal(B, o, far, D) {
  const r = B.r, col = rgb(o.leaf, 1.15), n = far ? 3 : 6; for (let k = 0; k < n; k++) { const a = k * 2.4 + r() * 0.6, d = k ? 0.4 + r() * 0.9 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = o.H * (k ? 0.45 + r() * 0.4 : 1), lean = k ? 0.35 + r() * 0.3 : 0.05, w = o.R * (k ? 0.45 + r() * 0.3 : 0.75);
    B.tube([[x, -0.3, z, w], [x + Math.cos(a) * lean * h * 0.55, h * 0.72, z + Math.sin(a) * lean * h * 0.55, w * 0.92], [x + Math.cos(a) * lean * h, h, z + Math.sin(a) * lean * h, 0.02]], 5, col, 'b_birch', 0.2); }
}

const SPEC = {
  // Apex Rally X Beta
  jungle: () => ({ f: broadleaf, cell: 'oak', bark: 'b_oak', barkC: '#c8b8a0', leaf: '#2f6a2a', trunkH: 9.5, r0: 0.42, lean: 0.25, cy: 12.2, crown: [4.4, 2.8], clumps: [10, 28], size: 1.7, r: 0.5 }),
  fae: () => ({ f: broadleaf, cell: 'blossom', bark: 'b_birch', barkC: '#e8e0f4', leaf: '#c070e0', trunkH: 7.4, r0: 0.16, lean: 0.4, cy: 8.6, crown: [2.3, 2.6], clumps: [7, 18], size: 1.15, r: 0.24 }),
  cactus: () => ({ f: cactus, leaf: '#6d8159', H: 5.2, R: 0.34, r: 0.4, still: true }),
  shroom: () => ({ f: shroom, leaf: '#c8324a', H: 5.4, R: 3.4, r: 0.55, still: true }),
  crystal: () => ({ f: crystal, leaf: '#7fe0f0', H: 8.5, R: 0.7, r: 0.4, still: true }),
  pine: s => ({ f: broadleaf, cell: 'pine', bark: 'b_pine', barkC: '#d8b49a', leaf: s ? '#4c6446' : '#44683a', trunkH: 9.4, r0: 0.2, lean: 0.35, cy: 10.6, crown: [2.5, 2.7], clumps: [7, 15], size: 1.25, r: 0.3 }),
  spruce: () => ({ f: conifer, bark: 'b_willow', leaf: '#2f5636', H: 13.5, clear: 0.5, R: 2.7, r0: 0.2, tiers: 13, per: 7, droop: 0.42, taper: 0.86, r: 0.32 }),
  cedar: () => ({ f: conifer, bark: 'b_pine', leaf: '#3a6a34', H: 19, clear: 5, R: 2.3, r0: 0.27, tiers: 13, per: 6, droop: 0.24, taper: 0.62, r: 0.36 }),
  birch: () => ({ f: broadleaf, cell: 'birch', bark: 'b_birch', barkC: '#ffffff', leaf: '#7d9b42', trunkH: 6.5, r0: 0.13, lean: 0.3, cy: 8.6, crown: [1.9, 3.7], clumps: [7, 17], size: 1.0, r: 0.22 }),
  oak: () => ({ f: broadleaf, cell: 'oak', bark: 'b_oak', leaf: '#4c7434', trunkH: 3.6, r0: 0.36, lean: 0.2, cy: 6.9, crown: [3.7, 3.1], clumps: [9, 26], size: 1.55, r: 0.42 }),
  maple: () => ({ f: broadleaf, cell: 'maple', bark: 'b_oak', leaf: '#567c34', trunkH: 3.6, r0: 0.34, lean: 0.15, cy: 7.0, crown: [3.3, 3.3], clumps: [9, 24], size: 1.5, r: 0.42 }),
  cherry: () => ({ f: broadleaf, cell: 'blossom', bark: 'b_willow', leaf: '#e8b8c4', trunkH: 2.4, r0: 0.3, lean: 0.4, cy: 4.9, crown: [3.4, 2.1], clumps: [8, 22], size: 1.35, r: 0.42 }),
  acacia: () => ({ f: broadleaf, cell: 'olive', bark: 'b_oak', barkC: '#b8a088', leaf: '#76863c', trunkH: 3.6, r0: 0.22, lean: 0.5, cy: 5.3, crown: [4.4, 0.85], flat: true, clumps: [8, 22], size: 1.35, r: 0.3 }),
  olive: () => ({ f: broadleaf, cell: 'olive', bark: 'b_oak', barkC: '#c0b4a0', leaf: '#8a9a72', trunkH: 1.7, r0: 0.3, lean: 0.35, cy: 3.2, crown: [2.1, 1.5], clumps: [6, 16], size: 0.95, r: 0.35 }),
  cypress: () => ({ f: conifer, bark: 'b_willow', leaf: '#33552f', H: 10, clear: 0.2, R: 0.95, r0: 0.18, tiers: 15, per: 6, droop: -0.9, taper: 0.5, r: 0.35 }),
  eucalyptus: () => ({ f: broadleaf, cell: 'olive', bark: 'b_birch', barkC: '#efe2cc', leaf: '#6c8a56', trunkH: 9.5, r0: 0.25, lean: 0.6, cy: 11, crown: [2.9, 3.9], clumps: [8, 20], size: 1.35, r: 0.3 }),
  palm: () => ({ f: palm, leaf: '#5c8a34', H: 10.5, lean: 1.7, R: 3.5, r: 0.3 }),
  bamboo: () => ({ f: bamboo, leaf: '#7f9f48', H: 10, r: 0.42 }),
  bush: () => ({ f: plant, cell: 'shrub', leaf: '#6a7e44', blobs: [[0, 0.75, 0, 1.0], [0.8, 0.55, 0.3, 0.75], [-0.7, 0.5, -0.4, 0.7]], r: 0, crossFar: true }),
  shrub: () => ({ f: plant, cell: 'shrub', leaf: '#587233', blobs: [[0, 0.5, 0, 0.72], [0.5, 0.36, 0.25, 0.5]], r: 0, nearOnly: true }),
  fern: () => ({ f: plant, type: 'fern', leaf: '#587233', r: 0, nearOnly: true }),
  flowers: () => ({ f: plant, type: 'flowers', which: [0, 1, 2, 3], leaf: '#587233', r: 0, nearOnly: true, plain: true }),
  heather: () => ({ f: plant, type: 'flowers', which: [1, 0, 1, 3], leaf: '#587233', r: 0, nearOnly: true, plain: true }),
  drygrass: () => ({ f: plant, cell: 'tuft', leaf: '#b09a58', k: 2.6, blobs: [[0, 0.36, 0, 0.42], [0.4, 0.3, 0.2, 0.36], [-0.35, 0.28, -0.2, 0.34]], r: 0, nearOnly: true }),
};
// what each kind looks like through the year
const AUTUMN = { birch: ['#e3b12c', '#d9a21f', '#c8b23a'], oak: ['#b8551c', '#c9772a', '#8a4a22', '#a8892e'], maple: ['#c8401c', '#d8661c', '#d89a26', '#a82c1c'], cherry: ['#c8501c', '#b8401c'], olive: null, bush: ['#a8642a', '#8a7a30'], shrub: ['#b06a28', '#9a8a34', '#7a8234'], fern: ['#b07a30', '#9a8a34'], flowers: null, heather: null, drygrass: null, acacia: ['#a88a3a'], eucalyptus: null, pine: null, spruce: null, cedar: null, cypress: null, palm: null, bamboo: null };
const DECID = new Set(['birch', 'oak', 'maple', 'cherry', 'bush', 'shrub', 'acacia']);
// -> { near, far, r, tint(rng) }: far is null for undergrowth. detail 0, 1 or 2
export function treeModels(kind, { snowy = false, season = '', detail = 1 } = {}) {
  const o = (SPEC[kind] || SPEC.oak)(snowy); o.snow = snowy;
  if (snowy && DECID.has(kind)) { o.cell = kind === 'bush' || kind === 'shrub' ? 'shrub' : 'olive'; o.leaf = '#8a7a66'; if (o.clumps) o.clumps = [5, Math.round(o.clumps[1] * 0.6)]; }
  const make = far => { const B = new Builder(far ? 7 : 3); o.f(B, o, far, detail); if (o.still) for (let k = 0; k < B.fx.length; k += 2) B.fx[k] = 0; return B.geo(); };
  const base = new THREE.Color(o.leaf), au = !snowy && season === 'autumn' ? AUTUMN[kind] : null, spring = !snowy && season === 'spring' && DECID.has(kind), tmp = new THREE.Color();
  return { near: make(false), far: o.nearOnly ? null : make(true), r: o.r, plain: !!o.plain,
    tint(rng, out) { const v = 0.8 + rng() * 0.4;
      if (au) { tmp.set(au[(rng() * au.length) | 0]).lerp(base, rng() * 0.35); out[0] = tmp.r / base.r * v; out[1] = tmp.g / base.g * v; out[2] = tmp.b / base.b * v; }
      else if (spring) { out[0] = v * 1.12; out[1] = v * 1.16; out[2] = v * 0.86; }
      else { out[0] = v * (0.9 + rng() * 0.2); out[1] = v; out[2] = v * (0.86 + rng() * 0.26); }
      return out; } };
}

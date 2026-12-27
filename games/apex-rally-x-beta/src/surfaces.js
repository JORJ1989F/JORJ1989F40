// Apex Rally Beta: photographed ground. Six surfaces for each rally (grass, verge, rock, forest floor, loose road, packed
// road) are packed into two texture arrays, so the whole land and the road cost two texture slots.
// Each picture is divided by its own average, so it carries only the grain, the stones and the small changes of hue;
// the rally's own colours are multiplied back in. That keeps every rally's palette and never shows a flat area.
// The photographs are CC0 (Poly Haven and ambientCG); see LICENSES.txt.
// Produced by Jack Orville Rose Jr
import * as THREE from 'three/webgpu';
import { makeCanvas } from './util.js';

const BASE = new URL('../tex/', import.meta.url);
// a file that fails is asked for once more, then skipped: the game goes on with a plain surface
export async function loadBitmap(name) {
  for (let k = 0; k < 2; k++) {
    try { const r = await fetch(new URL(name, BASE)); if (!r.ok) throw new Error(r.status); const b = await r.blob(); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { return await createImageBitmap(b); } }
    catch (e) { if (k) { console.warn('picture skipped', name, e.message || e); return null; } }
  }
}
function pixels(bmp, N) {
  const cv = makeCanvas(N, N), c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high';
  if (bmp) c.drawImage(bmp, 0, 0, N, N); else { c.fillStyle = '#808080'; c.fillRect(0, 0, N, N); }
  return c.getImageData(0, 0, N, N).data;
}
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }

// which photographs each rally is made of: [grass or snow, verge, rock, forest floor, loose road, packed road], and how many metres each covers
export const GROUND = {
  fin: ['wturf', 'wgravel', 'wrockg', 'wneedles', 'wgravel', 'wsoil'], swe: ['wsnow', 'wsnow', 'wrockg', 'wsnow', 'wsnow', 'ice2'],
  mon: ['wturf', 'wgravel', 'cliff', 'wneedles', 'asphalt', 'asphalt'], wal: ['wmoss', 'wmud', 'wrockt', 'wneedles', 'wgravel', 'wmud'],
  ken: ['ash', 'sandst', 'wstrata', 'wsoil', 'sandst', 'wsoil'], gre: ['wturf', 'wgravel', 'cliff', 'wsoil', 'wgravel', 'sandst'],
  jap: ['wmoss', 'wsoil', 'wrockt', 'wlitter', 'asphalt', 'asphalt'], chl: ['wturf', 'wsoil', 'wrockt', 'wneedles', 'wgravel', 'wsoil'],
  sar: ['wturf', 'wsand', 'wrockg', 'wsoil', 'wsand', 'wdune'], isl: ['wmoss', 'ballast', 'ballast', 'ballast', 'ballast', 'wgravel'],
  wva: ['wgrass', 'wgravel', 'wrockt', 'wlitter', 'wgravel', 'wsoil'], oh: ['wgrass', 'wsoil', 'wrockt', 'wlitter', 'wgravel', 'wsoil'],
  ri: ['wgrass', 'wsoil', 'wrockg', 'wlitter', 'wgravel', 'wsoil'], vt: ['wgrass', 'wsoil', 'wrockg', 'wlitter', 'wsoil', 'wmud'],
  sd: ['ash', 'wsoil', 'wstrata', 'wneedles', 'wgravel', 'wsoil'], wy: ['wturf', 'wgravel', 'cliff', 'wneedles', 'wgravel', 'wsoil'],
  hi: ['wmoss', 'wsoil', 'ballast', 'wlitter', 'wsoil', 'wmud'], de: ['wgrass', 'wsand', 'wrockg', 'wlitter', 'wgravel', 'wsand'],
  dc: ['wgrass', 'wsoil', 'wrockt', 'wlitter', 'wgravel', 'wsoil'], gl: ['wmoss', 'wgravel', 'wrockg', 'wmoss', 'wgravel', 'wsoil'],
  aq: ['wsnow', 'wsnow', 'wrockt', 'wsnow', 'wsnow', 'ice2'], nh: ['wmoss', 'wgravel', 'wrockg', 'wneedles', 'wgravel', 'wsoil'],
  wvi: ['wgrass', 'wgravel', 'wrockt', 'wlitter', 'asphalt', 'asphalt'], chs: ['wgrass', 'wgravel', 'wstrata', 'wlitter', 'asphalt', 'asphalt'],
  cln: ['wgrass', 'wmud', 'wrockt', 'wlitter', 'wgravel', 'wmud'],
  // Apex Rally X Beta
  me: ['wmoss', 'wgravel', 'wrockg', 'wneedles', 'wgravel', 'wsoil'], ms: ['wgrass', 'wsoil', 'wrockt', 'wneedles', 'wgravel', 'wsoil'],
  mt: ['wturf', 'wgravel', 'cliff', 'wneedles', 'wgravel', 'wsoil'], ne: ['ash', 'wsoil', 'wrockt', 'wlitter', 'wgravel', 'wsoil'],
  pr: ['wmoss', 'wsoil', 'wrockt', 'wlitter', 'wsoil', 'wmud'], mex: ['ash', 'sandst', 'wstrata', 'wsoil', 'sandst', 'wsoil'],
  por: ['wturf', 'wsoil', 'wrockg', 'wlitter', 'wgravel', 'wsoil'], aus: ['ash', 'sandst', 'wstrata', 'wsoil', 'sandst', 'wsoil'],
  sco: ['wmoss', 'wmud', 'wrockg', 'wmoss', 'wgravel', 'wmud'], nor: ['wsnow', 'wsnow', 'wrockg', 'wsnow', 'wsnow', 'ice2'],
  cro: ['wturf', 'wgravel', 'cliff', 'wsoil', 'asphalt', 'asphalt'], arg: ['ash', 'wsoil', 'wrockt', 'wlitter', 'wgravel', 'wsoil'],
  nzl: ['wgrass', 'wgravel', 'wrockg', 'wlitter', 'wgravel', 'wsoil'], mar: ['wdune', 'wsand', 'sandst', 'wsand', 'wsand', 'wdune'],
  can: ['wgrass', 'wgravel', 'wrockg', 'wlitter', 'wgravel', 'wsoil'], ita: ['wturf', 'wgravel', 'cliff', 'wsoil', 'wgravel', 'wsoil'],
  irl: ['wgrass', 'wmud', 'wrockg', 'wmoss', 'wgravel', 'wmud'], egy: ['wdune', 'wsand', 'sandst', 'wsand', 'wsand', 'wdune'],
  bra: ['wmoss', 'wmud', 'wrockt', 'wlitter', 'wmud', 'wmud'], sui: ['wturf', 'wgravel', 'cliff', 'wneedles', 'asphalt', 'asphalt'],
  fra: ['wturf', 'wgravel', 'wrockt', 'wneedles', 'asphalt', 'asphalt'], tha: ['wmoss', 'wmud', 'wrockt', 'wlitter', 'wmud', 'wmud'],
  mtn: ['ash', 'wgravel', 'wrockt', 'wneedles', 'wgravel', 'wsoil'], usa: ['wturf', 'wgravel', 'wrockg', 'wlitter', 'wgravel', 'wsoil'],
  ufl: ['wturf', 'wsand', 'wrockg', 'wlitter', 'wsand', 'wsand'], uaz: ['ash', 'sandst', 'wstrata', 'wsoil', 'sandst', 'wsoil'],
  uco: ['wgrass', 'wgravel', 'cliff', 'wneedles', 'wgravel', 'wsoil'], uak: ['wsnow', 'wsnow', 'wrockt', 'wsnow', 'wsnow', 'ice2'],
  uhi: ['wmoss', 'wsoil', 'ballast', 'wlitter', 'ballast', 'wsoil'], offr: ['wgrass', 'wmud', 'wrockt', 'wlitter', 'wmud', 'wsoil'],
  fan: ['wmoss', 'wsoil', 'wrockg', 'wmoss', 'wgravel', 'wsoil'],
};
export const METRES = { wturf: 3.4, wgrass: 2.6, wmoss: 3.1, wneedles: 2.4, wlitter: 2.6, wgravel: 2.3, wsoil: 2.7, wmud: 2.6, wsand: 2.6, wdune: 3.6, wsnow: 5.5, ice2: 4.2, wrockg: 4.2, wrockt: 5.4, wstrata: 6.2, cliff: 6.8, rock: 4, ash: 3.2, sandst: 3.6, asphalt: 2.9, ballast: 2.2 };

const one = new Map(); // decoded layers, shared between rallies, a few at a time
async function layer(name, N) {
  const key = name + N; let L = one.get(key); if (L) { one.delete(key); one.set(key, L); return L; }
  const dir = N <= 512 ? 's/' : '', [cb, nb] = await Promise.all([loadBitmap(dir + name + '_c.webp'), loadBitmap(dir + name + '_n.webp')]); // the smaller levels download smaller photographs
  const c = pixels(cb, N), n = pixels(nb, N), P = N * N, col = new Uint8Array(P * 4), nor = new Uint8Array(P * 4);
  if (!nb) for (let k = 0; k < P * 4; k += 4) { n[k] = n[k + 1] = 128; n[k + 2] = 220; }
  let r = 0, g = 0, b = 0, nx = 0, ny = 0; for (let k = 0; k < P * 4; k += 4) { r += LIN[c[k]]; g += LIN[c[k + 1]]; b += LIN[c[k + 2]]; nx += n[k]; ny += n[k + 1]; }
  r /= P; g /= P; b /= P; nx /= P; ny /= P; const gl = (r + g + b) / 3, soft = 0.55; // hue changes inside a photograph are kept, but calmed a little
  for (let k = 0; k < P * 4; k += 4) {
    const lr = LIN[c[k]] / (r + 1e-4), lg = LIN[c[k + 1]] / (g + 1e-4), lb = LIN[c[k + 2]] / (b + 1e-4), l = lr * 0.3 + lg * 0.55 + lb * 0.15;
    col[k] = Math.min(255, Math.sqrt((l + (lr - l) * soft) * 0.25) * 255); col[k + 1] = Math.min(255, Math.sqrt((l + (lg - l) * soft) * 0.25) * 255); col[k + 2] = Math.min(255, Math.sqrt((l + (lb - l) * soft) * 0.25) * 255);
    col[k + 3] = Math.min(255, l * 0.5 * 255); // how high the grain stands: decides which surface wins where two meet
    nor[k] = Math.max(0, Math.min(255, n[k] - nx + 128)); nor[k + 1] = Math.max(0, Math.min(255, n[k + 1] - ny + 128)); nor[k + 2] = n[k + 2]; nor[k + 3] = 255;
  }
  cb && cb.close && cb.close(); nb && nb.close && nb.close();
  L = { col, nor }; one.set(key, L); while (one.size > 8) one.delete(one.keys().next().value); return L;
}
let made = null; // the arrays for the rally in use: freed when another takes their place
export async function groundSet(id, N, aniso) {
  const names = GROUND[id] || GROUND.wva, key = names.join() + N; if (made && made.key === key) { made.col.anisotropy = made.nor.anisotropy = aniso; return made; }
  const D = names.length, P = N * N * 4, C = new Uint8Array(P * D), M = new Uint8Array(P * D);
  for (let i = 0; i < D; i++) { const L = await layer(names[i], N); C.set(L.col, i * P); M.set(L.nor, i * P); }
  const mk = d => { const t = new THREE.DataArrayTexture(d, N, N, D); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  if (made) { made.col.dispose(); made.nor.dispose(); }
  return (made = { key, names, col: mk(C), nor: mk(M), m: names.map(n => METRES[n] || 3) });
}
// one photograph as an ordinary texture, for buildings and landmarks
const texs = new Map();
export async function photo(name, { srgb = true, N = 512 } = {}) {
  let t = texs.get(name); if (t) return t;
  const b = await loadBitmap(name + '.webp'), cv = makeCanvas(N, N), c = cv.getContext('2d'); if (b) c.drawImage(b, 0, 0, N, N); else { c.fillStyle = srgb ? '#999' : '#8080ff'; c.fillRect(0, 0, N, N); }
  t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; texs.set(name, t); return t;
}

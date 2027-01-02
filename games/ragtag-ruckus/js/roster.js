// Ragtag Ruckus: turns the roster lists into fighters with a look, numbers and a set of moves.
import { GAMES, BLOWS } from './roster-data.js';
import { hash, rng, SEW, ROBOTS, STONES } from './rig.js';
import { CAST, MOVES } from './seam/cast/index.js';
import { KITS, special, normals, ult } from './moves.js';
import { BRICKS } from './toys.js';
import * as THREE from 'three';
const pick = (r, a) => a[Math.floor(r() * a.length)], hsl = (h, s, l) => '#' + new THREE.Color().setHSL((h % 1 + 1) % 1, s, l, THREE.SRGBColorSpace).getHexString();
const SKIN = ['#f3c9a8', '#e0a27a', '#8a5638', '#c98d66', '#6d4330', '#f0b68e'], HAIRC = ['#3d2430', '#a0673c', '#d9a441', '#2a2230', '#c9c3cf', '#7a3b2a', '#c4622d', '#1f1a1a'], COAT = ['#c25a6b', '#4d8a7a', '#c98a3a', '#5a6fa0', '#8a5a8c', '#7a9a4a', '#b8553a', '#3f7d95', '#3a4a6a', '#a83a4a', '#2f7a5a', '#d8a03a'], CUT = ['short', 'bob', 'bun', 'long', 'pony', 'spiky', 'braid', 'afro', 'short', 'short'];
const ACC = { Seamrippers: '#ff6a8a', 'Brick Squad': '#ffc21a', 'Hollow Woods': '#dfe6f2', Lockdown: '#9ab0c8', Threadbare: '#e8b06a', Post: '#3ac0b0', Farm: '#8ad04a', Shardfolk: '#ff9a4a', FreePlay: '#ff4ad0', 'Pew Pew': '#4af0c0' };
function look(str, name, g) {
  const s = hash(g + name), r = rng(s), T = str.split(' '), kind = T[0], o = {}, pos = [], fl = []; for (const t of T.slice(1)) { const i = t.indexOf('='); if (i > 0 && !t.startsWith('+')) o[t.slice(0, i)] = t.slice(i + 1); else if (t[0] === '#') pos.push(t); else fl.push(t); }
  const H = +o.H || 0;
  if (kind === 'pl') { const id = fl[0], sp = { pl: id }; if (o.c) sp.c = o.c.split(','); if (o.w) sp.wear = (o.w + ' ' + fl.filter(q => q[0] === '+').join(' ')).replace(/,\+/g, ' +'); if (fl.includes('bare')) sp.bare = 1; if (fl.includes('~')) { const p = (SEW[id] || SEW.raccoon).pal.split(' ').map(c => new THREE.Color(c)), h = {}; p[0].getHSL(h); const w = COLORWORD(name); sp.bare = 1; const m = w ? new THREE.Color(w) : new THREE.Color().setHSL((h.h + (r() - .5) * .12 + 1) % 1, Math.min(1, h.s * (.8 + r() * .5)), Math.min(.86, Math.max(.12, h.l * (.8 + r() * .45)))); sp.c = ['#' + p[0].lerp(m, w ? .8 : .85).getHexString()]; } return [sp, H]; }
  if (kind === 'crew') return [{ pl: fl[0] }, H]; if (kind === 'haunt') { const [c, t, k, e] = T.slice(1).join(' ').split('|'); return [{ crew: c, tint: t, k: +k, eye: e, worn: 1, dim: .85 }, H]; }
  if (kind === 'br') { const b = T.slice(1).join(' '); return [{ br: b }, BRICKS[b].big ? 2.15 : BRICKS[b].small ? 1.3 : 0]; }
  if (kind === 'hundred') return [{ f: ROBOTS[+fl[0]] }, H]; if (kind === 'stone') return [{ f: { ...STONES[+fl[0]], stoneFolk: 1 } }, H];
  if (kind === 'b') { const fam = fl[0] !== undefined ? +fl[0] : Math.floor(r() * 10), h = r(); return [{ f: { num: 101 + s % 800, fam, stone: pos[0] || hsl(h, .6, .5), band: pos[1] || hsl(h + .5, .5, .8), gem: pos[2] || hsl(h + .3, 1, .65) } }, H]; }
  if (kind === 't') { const h = s % 1000 / 1000, d = { rock: [hsl(.08 + r() * .08, .12, .42 + r() * .16), '#5a7a3a', pick(r, ['#ffb03a', '#8affc0', '#8ad8ff', '#ff8a5a'])], imp: [hsl(h, .45, .45), hsl(h + .1, .5, .8), '#fff'] }[fl[0]] || [hsl(h, .55, .55), hsl(h + .12, .6, .8), hsl(h + .5, .8, .7)]; return [{ t: fl[0], c: [0, 1, 2].map(i => pos[i] || d[i]), n: +o.n || 1 + s % 9 }, H]; }
  if (kind === 'm') { const v = {}; for (const k in o) if (k !== 'H') v[k] = k === 'i' || k === 'off' ? +o[k] : o[k]; return [{ m: fl[0], v }, H || (/^(mumble|stamper|quill|drake|seg|bloom|topiary|whale|press|desk|ledger|unwritten|cabinet|boss_stamp|seal|grub|racket)$/.test(fl[0]) ? 2.1 : 0)]; }
  if (kind === 'wr') { const c = pick(r, COAT), m = r(); return [{ h: { skin: pick(r, SKIN), hair: pick(r, HAIRC), cut: pick(r, CUT), coat: hsl(r(), .7, .45), leg: hsl(r(), .6, .3), boot: hsl(r(), .8, .5), sleeve: pick(r, SKIN), belt: '#22242a', wide: 1 + r() * .45, ...(m < .4 ? { hat: 'mask', hatc: hsl(r(), .75, .4) } : m < .6 ? { hat: 'band', hatc: c } : {}), ...(r() < .4 ? { cape: hsl(r(), .7, .35) } : {}) } }, 1.6 + r() * .35]; }
  const coat = pick(r, COAT), h = { skin: pick(r, SKIN), hair: pick(r, HAIRC), cut: pick(r, CUT), coat, leg: pick(r, ['#4a3a44', '#3a4658', '#5a4634', '#33383f']), wide: .94 + r() * .2, ...(r() < .35 ? { collar: '#fff3e8' } : {}), ...(r() < .3 ? { buttons: '#ffc845' } : {}), ...(r() < .25 ? { hat: pick(r, ['cap', 'beanie', 'straw', 'beret', 'scarf']), hatc: pick(r, COAT) } : {}), ...(r() < .18 ? { specs: 1 } : {}) };
  for (const k in o) if (k !== 'H') h[k] = /^(wide|blush)$/.test(k) ? +o[k] : o[k]; for (const f of fl) h[f] = f === 'epau' || f === 'buttons' ? '#ffc845' : f === 'belt' ? '#2d2026' : f === 'sash' ? '#ffc845' : 1; if (h.hat === 'none') delete h.hat; if (h.hat === '1') h.hat = 1; if (h.head === 'snow' || h.head === 'skull') h.blush = 0; return [{ h }, H];
}
const CW = { red: '#d8323c', frost: '#b8e0f8', ice: '#b8e0f8', ember: '#e8662a', cinder: '#4a2f2a', hedge: '#6a7a4a', moss: '#6f9a4a', night: '#22242f', jade: '#3ab88a', black: '#22242a', grumble: '#8a5a3a', bramble: '#6a5a3a', scree: '#9a8a78', gold: '#e8b03a' }, COLORWORD = n => { for (const k in CW) if (n.toLowerCase().startsWith(k)) return CW[k]; return null; };
export const ALL = []; export const GROUPS = GAMES.map(([g, l], gi) => {
  const G = { id: gi, n: g, c: ACC[g] || hsl(hash(g) % 360 / 360, .7, .66), l: [] };
  for (const [n, sec, str, also] of l) { if (sec === '@') { G.l.push([str, also]); continue; } const f = { id: ALL.length, n, g: G, sec, str, also: also || [], seed: hash(g + n) }; ALL.push(f); G.l.push(f); } return G; });
// a character who is in several games is kept once, and stands in each of those groups
for (const G of GROUPS) G.l = G.l.map(f => { if (!Array.isArray(f)) return f; const t = ALL.find(q => q.g.n === f[0] && q.n === f[1]); (t.in ||= []).push(G.n); return t; });
const CASTN = new Map(CAST.map(c => [c.n, c]));
// numbers and moves are worked out the first time somebody looks at a fighter
export function full(f) {
  if (f.look) return f; const r = rng(f.seed ^ 0x5bd1), [lk, H0] = look(f.str, f.n, f.g.n); f.look = lk; const c = f.g.n === 'Seamrippers' && CASTN.get(f.n), foe = f.sec === 'foe', boss = f.sec === 'boss';
  const stone = lk.f, tk = lk.t || lk.m || ''; let w = 1, sp = 1, ju = 1, po = 1;
  if (c) { const q = c.st.map(v => (v - 5.5) / 10); w = .72 + c.wt * .075; ju = 1 + q[0] * .3; sp = 1 + q[1] * .45; po = 1 + q[4] * .3 + (c.wt - 5) * .035; f.air = 1 + q[2] * .5; } else if (stone && stone.w) { w = stone.w; sp = stone.sp; ju = stone.ju; po = stone.po; } else { w = .85 + r() * .35; sp = .88 + r() * .3; ju = .92 + r() * .2; po = .92 + r() * .2; }
  if (/^(golem|tree|stamper|topiary|bloom|whale|mumble|press|vacuum|waffle)$/.test(tk) || lk.h?.wide > 1.24) { w *= 1.18; sp *= .88; po *= 1.1; } if (/^(wasp|ghost|cloud|star|flame|firefly|drone|night|notice)$/.test(tk)) { w *= .82; ju *= 1.08; }
  let H = H0 || 1.62 * (.9 + (w - 1) * .32 + r() * .08); if (boss && !H0) H = 1.85; if (H > 1.95) { w = Math.max(w, 1.3); sp *= .94; po *= 1.06; } if (foe) H *= .95; f.H = H; f.w = +Math.min(1.7, w).toFixed(2); f.sp = sp; f.ju = ju; f.po = po; f.air ||= 1;
  f.bio = c ? c.bio : ''; f.sew = c ? c.kind : ''; f.fly = /^(wasp|ghost|ghosty|cloud|star|firefly|drone|notice|night|eye|seye)$/.test(tk) || (c && /birds/.test(c.g)); f.kit = KITS(f, r); const B = BLOWS[f.n], M = c && MOVES[c.id];
  f.spec = ['n', 's', 'u', 'd'].map((k, i) => { const q = special(f, k, r); if (M) { if (k === 's') q.n = M.rail.n; if (k === 'u') q.n = M.air.n; } if (B) { if (k === 'n') q.n = B[1]; if (k === 's') q.n = B[0]; if (k === 'n') { q.col = B[3]; q.el = { burn: 'fire', weak: q.el, doze: 'sleep', daze: 'zap', ink: 'ink', stamp: 'plain' }[B[2]] || q.el; } } if (stone?.spec) q.n = stone.spec[[0, 1, 2, 3][i]]; return q; }); f.atk = normals(f, r); f.ult = ult(f, r); return f;
}
export const find = (g, n) => ALL.find(f => f.g.n === g && f.n.startsWith(n));

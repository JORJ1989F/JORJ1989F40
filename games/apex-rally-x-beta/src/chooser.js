// Apex Rally X Beta: the first question. How should it look? Nothing large is downloaded until it is answered.
// Works with a mouse, a finger, a keyboard or a controller; storage that is blocked does not stop it.
// Produced by Jack Orville Rose Jr
import { FILES, SIZE } from './files.js';
const $ = id => document.getElementById(id), KEY = 'apexrallyxbeta.';
const get = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* blocked: this visit only */ } };
// what each level downloads before the first stage, measured (see REMASTER.md), in megabytes
const LEVELS = [
  ['low', 'Quick', 'Light and smooth. Older laptops, Intel graphics, any phone.', 'q', 720],
  ['medium', 'Medium', 'Full woods, sun shadows under every tree. Most laptops and new phones.', 'm', 1080],
  ['high', 'High', 'Close-up detail and soft shade in every corner. A gaming laptop or desktop.', 'h', 1440],
  ['ultra', '4K Ultra', 'Everything, drawn at 3840 × 2160. A strong graphics card.', 'u', 2160],
  ['auto', 'Auto', 'Starts where this device should be comfortable, and changes between stages.', 'a', 0],
];
export const device = (() => { const o = { gl: null, name: '', max: 0, gpu: !!navigator.gpu, touch: matchMedia('(pointer:coarse)').matches, mem: navigator.deviceMemory || 0 }; try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (g) { o.gl = true; o.max = g.getParameter(g.MAX_TEXTURE_SIZE); const d = g.getExtension('WEBGL_debug_renderer_info'); o.name = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; const x = g.getExtension('WEBGL_lose_context'); x && x.loseContext(); } } catch (e) { /* none */ } return o; })();
const weak = /Intel/i.test(device.name) && !/Arc|Iris\(R\) Xe|Iris Xe/i.test(device.name) || /Mali|Adreno [1-5]|PowerVR|SwiftShader|llvmpipe/i.test(device.name), strong = /RTX|RX [6-9]\d{3}|RX 5[67]|GTX 1[06][6-8]0|Arc.*[AB][57]|M[1-9] (Pro|Max|Ultra)/i.test(device.name);
const tries = get('starting', 0), failed = tries > 0; // the last start never reached the menu
const best = failed || weak || device.touch ? 'low' : strong ? 'high' : 'medium';
function why(id) { if (!device.gl && !device.gpu) return 'This browser has no 3D graphics (WebGL 2) switched on.'; if (id === 'ultra' && device.max && device.max < 8192) return 'This device cannot hold pictures that large.'; if (id === 'ultra' && device.touch && innerWidth * devicePixelRatio < 2000) return 'Too heavy for a phone.'; return ''; }
let S = get('settings', {}) || {}, sel = 0, keep = !!get('noask', false), gone = false, hold = null;
const list = $('chList');
list.innerHTML = LEVELS.map(([id, n, t, z, px], i) => { const no = why(id); return `<button class="lv${no ? ' no' : ''}" data-i="${i}" ${no ? 'aria-disabled="true"' : ''}><b>${n}</b><span>${no || t}</span><em>${no ? '' : (px ? `up to ${px}p` : '') }<i>${no ? '' : SIZE[z] + ' MB'}</i></em>${id === best && !no ? '<u>Recommended</u>' : ''}</button>`; }).join('');
const items = [...list.children, $('chKeep')];
const focus = i => { sel = Math.max(0, Math.min(items.length - 1, i)); items.forEach((b, k) => b.classList.toggle('f', k === sel)); items[sel].focus({ preventScroll: true }); items[sel].scrollIntoView({ block: 'nearest' }); };
const setKeep = v => { keep = v; $('chKeep').classList.toggle('on', keep); };
$('chWhy').textContent = !device.gl && !device.gpu ? 'Apex Rally X needs WebGL 2 or WebGPU. Turn on hardware acceleration in the browser’s settings, or try another browser.' : failed ? 'The last start did not reach the menu, so Quick is picked for you.' : 'You can change this later under Settings.';
const last = LEVELS.findIndex(l => l[0] === (failed ? 'low' : S.quality)), start = last >= 0 && get('asked', false) && !why(LEVELS[last][0]) ? last : LEVELS.findIndex(l => l[0] === best);
list.addEventListener('click', e => { const b = e.target.closest('.lv'); if (b) pick(+b.dataset.i); }); $('chKeep').onclick = () => setKeep(!keep);
list.addEventListener('pointermove', e => { const b = e.target.closest('.lv'); if (b && +b.dataset.i !== sel) focus(+b.dataset.i); });
const act = () => sel < LEVELS.length ? pick(sel) : setKeep(!keep);
const key = e => { if (gone) return; const c = e.code; if (c === 'ArrowDown' || c === 'KeyS') focus(sel + 1); else if (c === 'ArrowUp' || c === 'KeyW') focus(sel - 1); else if (c === 'Enter' || c === 'Space') { if (!e.repeat) act(); } else return; e.preventDefault(); e.stopPropagation(); };
addEventListener('keydown', key, true);
let prev = null, wait = 0; const pad = () => { if (gone) return; const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(x => x && x.connected); if (p) { const b = p.buttons.map(x => x.pressed), y = p.axes[1] || 0, now = performance.now(); if (prev) { const hit = i => b[i] && !prev.b[i], d = (b[13] || y > 0.6) ? 1 : (b[12] || y < -0.6) ? -1 : 0; if (d && (d !== prev.d || now > wait)) { focus(sel + d); wait = now + (d !== prev.d ? 380 : 130); } if (hit(0)) act(); prev = { b, d }; } else prev = { b: b.map(() => true), d: 0 }; /* the press that wakes a controller never chooses */ } requestAnimationFrame(pad); }; pad();

async function pick(i) {
  const [id] = LEVELS[i]; if (gone || why(id)) return; gone = true; removeEventListener('keydown', key, true);
  if (keep) put('noask', true); put('asked', true); S = get('settings', {}) || {}; S.quality = id; S.gfxo = S.quality === get('lastq', id) ? S.gfxo : undefined; put('lastq', id); put('settings', S); put('starting', tries + 1);
  window.__apexAudioGo = true; $('choose').hidden = true; $('boot').hidden = false; load();
}
// real progress: every file of the program is fetched and counted, then the game itself reports how far it has got
async function load() {
  const bar = p => { $('bootBar').style.width = (p * 100) + '%'; }; let done = 0; const total = FILES.reduce((a, f) => a + f[1], 0);
  try {
    window.ATR_ENGINE = ''; window.ATR_BASE = ''; // the kit's builders look for these
    for (const s of ['src/looks', 'src/extras', 'kit/rich', 'kit/views', 'kit/classics', 'kit/military', 'kit/guests', 'kit/modern', 'src/parts', 'src/drone', 'src/rallylife']) { const e = document.createElement('script'); e.src = s + '.js'; e.async = false; document.head.appendChild(e); }
    await Promise.all(FILES.map(async f => { for (let k = 0; k < 2; k++) try { const r = await fetch(f[0]); if (!r.ok) throw new Error(f[0] + ' ' + r.status); await r.arrayBuffer(); break; } catch (e) { if (k) throw e; } done += f[1]; bar(done / total * 0.3); }));
    await import('./main.js');
  } catch (e) { console.error(e); $('bootTxt').textContent = 'A file did not arrive. Check the connection, then reload the page.'; }
}
$('bootBack').onclick = () => { put('noask', false); put('starting', 0); location.reload(); };
if (keep && get('asked', false) && !failed && start >= 0 && !why(LEVELS[start][0])) { setKeep(true); pick(start); } else { setKeep(false); focus(start); document.documentElement.classList.add('ready'); }

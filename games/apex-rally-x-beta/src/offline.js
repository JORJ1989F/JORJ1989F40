// Settings > Loading and offline: download every stage, the 3D engine and the game itself in one go, so stages load
// at once and the game works without a connection. sw.js keeps the copy and refreshes it in the background.
const CACHE = 'apex-rally-x-beta-v1', $ = (id) => document.getElementById(id);
const mb = (n) => (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB';
export function setupOffline(store, tell = () => {}) {
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
  let words = 'Checking…', busy = false; const say = t => { words = t; tell(); };
  if (!('caches' in window)) { say('This browser cannot keep a copy of the game.'); return { get() {}, del() {}, text: () => words }; }
  const status = async () => {
    const have = store.get('offline'); let man = null; try { man = await (await fetch('offline.json', { cache: 'no-store' })).json(); } catch (e) { man = null; } const size = man ? mb(man.bytes) : '';
    say(!have ? `Downloads everything (${size || 'about 100 MB'}): every stage in every state loads at once, and the game runs without a connection. Otherwise each file is kept the first time it is used.` : man && have.v !== man.version ? `Downloaded ${new Date(have.t).toLocaleDateString()}. An update is ready (${size}).` : `All of the game is on this device (${mb(have.b)}). Stages load at once, even offline.`); return man; };
  const get = async () => {
    if (busy) return; busy = true; const man = await status(); if (!man) { say('Could not reach the game files. Check the connection and try again.'); busy = false; return; }
    const c = await caches.open(CACHE), base = new URL('.', location.href), list = man.files.map(([f, n]) => [new URL(f, base).href, n]); let done = 0, bytes = 0, fail = 0;
    const one = async ([u, n]) => { try { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw 0; await c.put(u, r); bytes += n; } catch (e) { fail++; } done++; say(`Downloading: ${done} of ${list.length} files, ${mb(bytes)}`); };
    for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(one));
    busy = false; if (fail) { say(`${fail} files did not arrive. Choose it again to finish.`); return; } store.set('offline', { v: man.version, b: man.bytes, t: Date.now() }); status(); };
  const del = async () => { await caches.delete(CACHE); store.set('offline', null); status(); };
  status(); return { get, del, text: () => words };
}

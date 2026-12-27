// Writes the map list, the light plan and the landmark list for REMASTER.md from the game's own data, so the document
// says what the code does. node tools/doc_tables.mjs > tools/tables.md   Produced by Jack Orville Rose Jr
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { LOCATIONS } = await import(root + '/src/data.js');
const { LIGHT, FLORA } = await import(root + '/src/region.js');
const { SOURCES } = await import(root + '/src/packs.js');
const lmSrc = fs.readFileSync(root + '/src/landmarks.js', 'utf8'), LM = {}; for (const m of lmSrc.matchAll(/^  ([a-z]+): \{ name: '([^']+)'/gm)) LM[m[1]] = m[2].replace(/\\'/g, "'");
const plural = (u, n) => n === 1 ? u : u.endsWith('y') ? u.slice(0, -1) + 'ies' : u + 's';
const W = s => String(s).replace(/\|/g, '/');
let out = '## Every map\n\n| # | Rally or map | What it is | Surface | Stages | Landmark |\n| --- | --- | --- | --- | --- | --- |\n', tot = 0;
LOCATIONS.forEach((l, i) => {
  let n = l.stages ? l.stages.length : 0, what = n ? n + ' generated special stages' : '';
  const dir = l.dir; if (l.real === 'interstate') { const w = JSON.parse(fs.readFileSync(root + '/data/wvi/index.json', 'utf8')); n = w.length; what = n + ' interstate runs'; }
  else if (dir && fs.existsSync(root + '/data/' + dir + '/index.json')) { const ix = JSON.parse(fs.readFileSync(root + '/data/' + dir + '/index.json', 'utf8')); const k = ix.reduce((a, c) => a + (c.gen ? 0 : c.stages.length), 0); what = (l.stages && l.stages.length ? l.stages.length + ' generated + ' : '') + k + (l.kit ? ' fixed stages' : ' real roads') + ' in ' + ix.length + ' ' + (l.kit ? 'games or areas' : plural((l.unit || 'county').toLowerCase(), ix.length)); n = k + (l.stages ? l.stages.length : 0); }
  tot += n; out += `| ${i + 1} | ${W(l.name)} | ${W(l.title)} | ${l.surface} | ${what} | ${LM[l.id] || '-'} |\n`;
});
out += `\n${LOCATIONS.length} rallies and maps, ${tot.toLocaleString('en')} named stages and roads, and any number of generated stages from a stage code.\n\n`;
out += '## Light plan\n\nOn "Rally default", every stage without an hour of its own takes this light. A road or fixed stage that came from another game with its own hour (night, storm, snow, dawn) keeps it; "Time and weather" still offers all of them in every rally.\n\n| Map | Hour | Key light (sun height, bearing, colour, strength) | Fill (sky colour, strength) | Haze | Exposure | What is in the air, and the light | The eye goes to first |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
for (const l of LOCATIONS) { const L = LIGHT[l.id]; if (!L) { out += `| ${W(l.name)} | (no plan) | | | | | | |\n`; continue; } out += `| ${W(l.name)} | ${L.base} | ${L.el}° up, ${L.az}°, ${L.sun}, ${L.sunI} | ${L.hemi}, ${L.hemiI} | ${L.fog} × ${L.fogK}${L.fall ? ', lying low' : ''} | ${L.exp} | ${W(L.key)} | ${W(L.focus)} |\n`; }
out += '\n## What grows there\n\n| Map | Trees (as the original) | Verges | Woods beyond the course |\n| --- | --- | --- | --- |\n';
for (const l of LOCATIONS) { const F = FLORA[l.id] || FLORA.wva; out += `| ${W(l.name)} | ${(l.trees.types || []).map(t => (F.swap[t] && F.swap[t] !== t ? t + '→' + F.swap[t] : t)).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'none'} | ${(F.under || []).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'none'} | ${F.back ?? 0} |\n`; }
process.stdout.write(out);

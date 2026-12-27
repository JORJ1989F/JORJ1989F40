// Apex Rally: renderer, atmosphere, menus, race flow, pace notes, ghosts, replays, adaptive quality.
import * as THREE from 'three/webgpu';
import { Law, PATROL, rankOf, nextRank, poster } from './law.js';
import { Club, cr, quiltSVG, fitAccessories } from './club.js';
import { Guns, gunOf, WEAPONS } from './weapons.js';
import { filmView } from './kitcams.js';
import { kitScenes, sceneLoc, aurora } from './kitscene.js';
import { Fn, uv, texture, time, sin, pass, mrt, normalWorld, cameraViewMatrix, output, normalView, screenUV, vec2, vec3, vec4, float, uniform, luminance, mix, dot, min, max, select, renderOutput, fog, positionWorld, positionView, cameraPosition, normalize, exp, pow, smoothstep } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { LOCATIONS, TIMES, CLASSES, CARS, QUALITY, WV_TARMAC } from './data.js';
import { World } from './world.js';
import { buildCar, STYLES } from './car.js';
import { buildModelCar, loadModel, modelReady, isModelCar } from './models.js';
import { SunMoon } from './sky.js';
import { classModel, estimateTop, countParameters } from './realism.js';
import { Vehicle } from './physics.js';
import { Particles, Skids, Snowfall, Rain, makeStars } from './fx.js';
import { AudioFX, SOUND_DEFAULTS } from './audio.js';
import { Score, SCORE_DEFAULTS } from './score.js';
import { setupOffline } from './offline.js';
import { initGPU } from './gpu.js';
import { CAMS, CAM_GROUPS } from './cameras.js';
import { LEVELS, SEASONS as CUPS, parTimes, makeField, order, newSeason, stageOf, record, rallyTable, pointsTable } from './rivals.js';
import { Flat2D, VIEWS2D } from './flat2d.js';
import { CarPicture, LAYER_CAR, LAYER_HIDDEN, LAYER_GHOST, skyLight, flatSkidMaterial } from './sprites.js';
import { clamp, lerp, hashStr, wrapAngle } from './util.js';
import { stageLoc, SOURCES } from './packs.js';
import { reliefFor, reliefState } from './relief.js';
import { kitSpec, registerKit, isKitCar, buildKitCar, classFor, kitLoad, kitReady } from './kitcars.js';
import { registerMore, isMoreCar, buildMoreCar } from './morecars.js';
const GARAGE = { kit: registerKit(CLASSES, CARS), more: registerMore(CLASSES, CARS) }; // every vehicle from the other rally games, in the one list
import { LIGHT } from './region.js';
import { clearView, unfold } from './roadside.js';
import { GROUND } from './surfaces.js';
import { crew } from './crew.js';
import { makeSettings, rowHTML, step, TABS } from './settings.js';
import { Clouds } from './clouds.js';
import { evened } from './mason.js';

const $ = id => document.getElementById(id);

const tidy = [];
const bootProg = (p, t) => { if (!$('bootBar')) return; $('bootBar').style.width = (30 + p * 70) + '%'; if (t) $('bootTxt').textContent = t; };

const store = {
  get(k, d) { try { const v = localStorage.getItem('apexrallyxbeta.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('apexrallyxbeta.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};
// the first start copies best times, ghosts and the season over from Apex Rally; the old save is only read
if (!store.get('moved', false)) { store.set('moved', true); try { for (const k of Object.keys(localStorage)) if (/^apexrallyx\.(best\.|ghostKeys$|season$|club$|rotd\.)/.test(k)) { const n = 'apexrallyxbeta.' + k.slice(11); if (localStorage.getItem(n) == null) localStorage.setItem(n, localStorage.getItem(k)); } } catch (e) { /* storage is blocked or full */ } }
const S = Object.assign({ renderer: 'webgpu', loc: 0, stage: 0, county: 19, seed: null, time: 'auto', car: 0, quality: 'low', voice: false, sound: true, units: 'kmh', level: 'club', blur: true, cam: 0, look: 'off', mode: '3d', v2: 0 }, store.get('settings', {}));
{ const q = new URLSearchParams(location.search); if (q.has('2d')) S.mode = '2d'; else if (q.has('3d')) S.mode = '3d'; } // links can open either mode: ?2d or ?3d
const is2D = () => S.mode === '2d';
// 2D mode has every 3D view, in the same order, followed by the flat ones seen from above
const ALL2D = [...CAMS, ...VIEWS2D.map(v => ({ ...v, group: 'Flat map' }))];
const isFlat = () => is2D() && S.v2 >= CAMS.length;      // a flat view from above (flat2d.js)
const isDrawn = () => is2D() && !isFlat();                // one of the 3D views, drawn with flat pictures (sprites.js)
const flatView = () => VIEWS2D[S.v2 - CAMS.length] || VIEWS2D[0];
const inCar = () => { const c = CAMS[camNow()] || {}; return c.t === 'mount' || !!c.in; }; // a view from inside or on the vehicle
const camNow = () => isDrawn() ? S.v2 : S.cam;            // which of the shared views is on
// new defaults (v2): a rally car rather than the motorhome, co-driver voice off, Low graphics. Applied once to saved settings too.
if ((S.defv || 0) < 2) { S.defv = 2; S.voice = false; if (CARS[S.car]?.cls === 'rv' || !CARS[S.car]) S.car = 0; store.set('settings', S); }
// v3: the default stage is the road from the Kanawha River up Hillcrest Drive East in Charleston, WV. Applied once to saved settings too.
if ((S.defv || 0) < 3) { const i = LOCATIONS.findIndex(l => l.id === 'chs'); if (i >= 0) { S.defv = 3; S.loc = i; S.county = 0; S.stage = 0; S.seed = null; S.countyBy = { ...(S.countyBy || {}), chs: 0 }; store.set('settings', S); } }
let leaving = false; // a restored save or a reset must not be written over by the page that is closing
const saveSettings = () => { if (!leaving) store.set('settings', S); };
S.acc = { shake: 100, flash: 1, hv: false, cv: 'off', txt: 1, hud: 1, still: matchMedia('(prefers-reduced-motion: reduce)').matches, ...(S.acc || {}) }; S.pic = { b: 100, c: 100, s: 100, v: 1, ...(S.pic || {}) };
S.pad = { map: {}, dz: 10, sens: 100, trig: 4, swap: false, inv: false, rumble: 1, glyph: 'auto', ...(S.pad || {}) }; S.tc = { mode: 'btn', size: 100, op: 70, left: false, ...(S.tc || {}) }; S.keys = S.keys || {}; S.gfxo = S.gfxo || {};
if ((S.camN || 325) !== CAMS.length) { if (S.v2 >= (S.camN || 325)) S.v2 += CAMS.length - (S.camN || 325); S.camN = CAMS.length; } // the flat views sit after all the others, and there are more others now
// film looks (Lemo-Opuscar): off by default, chosen in Settings
const Looks = window.OpuscarLooks || null;
function useLook(id) { if (!Looks) return; S.look = Looks.set(id) || 'off'; saveSettings(); }
if (Looks) Looks.set(S.look);
const isTouch = matchMedia('(pointer:coarse)').matches;
let stageTod = null; // the time of day and weather the chosen road came with
const timeId = () => S.time !== 'auto' && TIMES[S.time] ? S.time : stageTod && TIMES[stageTod] ? stageTod : LOCATIONS[S.loc].time;
// on "Rally default" each rally has a light of its own (region.js); picked by hand, or brought by a fixed stage, the hour is that one
// a road that came with plain 'noon' asked for no hour in particular, so it takes its rally's own light; a night, a storm or snow stays as the road had it
const todNow = (loc = LOCATIONS[S.loc]) => { const own = S.time !== 'auto' && TIMES[S.time] ? S.time : null, road = stageTod && stageTod !== 'noon' && TIMES[stageTod] ? stageTod : null, id = own || road || loc.time, L = LIGHT[loc.id]; return !own && !road && L ? { ...TIMES[id], ...L } : TIMES[id]; };
const timeKey = () => todNow().base || timeId(); // morning, noon, sunset or night: what the lighting code builds on
const wxNow = () => todNow().wx || {};
// season: tints the ground, grass and verges when the stage is built (snow rallies keep their snow); weather changes grip
const SEASONS = {
  spring: { g1: '#4f7d2c', g2: '#7a953e', verge: '#857a52', grass: ['#2f5a1a', '#b4d060'], k: 0.5 },
  summer: { g1: '#6b7334', g2: '#9d9748', verge: '#9a8660', grass: ['#4a5520', '#d2c272'], k: 0.45 },
  autumn: { g1: '#6e5a28', g2: '#a06c2c', verge: '#8a6a40', grass: ['#4b3a1a', '#cc8a36'], k: 0.6 },
  winter: { g1: '#e6ebf0', g2: '#d2dae2', verge: '#dde3e8', grass: null, k: 0.85, snowy: true },
};
const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function seasonLoc(loc) {
  const T = todNow(loc), se = SEASONS[T.season], wx = T.wx || {};
  if (!se && !wx.grip) return loc;
  const out = { ...loc, col: { ...loc.col }, grass: { ...loc.grass }, trees: { ...loc.trees } };
  if (se && loc.surface !== 'snow') {
    for (const c of ['g1', 'g2', 'verge']) out.col[c] = mixHex(loc.col[c], se[c], se.k);
    if (se.grass && out.grass.base) { out.grass.base = mixHex(out.grass.base, se.grass[0], se.k); out.grass.tip = mixHex(out.grass.tip, se.grass[1], se.k); }
    out.trees.season = T.season;
    if (se.snowy) { out.trees.snowy = true; out.grass.density = (out.grass.density || 0) * 0.2; out.col.bed = mixHex(loc.col.bed, '#d8e2ea', 0.6); out.road = { ...loc.road, light: mixHex(loc.road.light, '#eef2f6', 0.4) }; }
  }
  if (wx.grip) { out.mu = loc.mu * wx.grip; out.offMu = loc.offMu * (0.5 + wx.grip / 2); }
  if (wx.rain) out.wet = true; // rain soaks the road: darker, shinier, with standing water
  return out;
}
const groundKey = () => { const T = todNow(); return (T.season || '') + ':' + ((T.wx || {}).grip || 1); };

// ---------------- renderer (WebGPU, with three.js's automatic WebGL 2 fallback) ----------------
const renderer = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance', forceWebGL: S.renderer === 'webgl' });
renderer.toneMapping = THREE.AgXToneMapping; // one filmic curve for the whole game: it holds colour in a bright sky and detail in deep shade
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lostGfx(); }); renderer.onDeviceLost = () => lostGfx();
function lostGfx() { if (lostGfx.on) return; lostGfx.on = true; try { saveSettings(); store.set('starting', 1); store.set('noask', false); } catch (e) { /* blocked */ } ask('The graphics stopped', 'The graphics chip gave up this page. Your best times, season and settings are saved. Start again on a lighter level?', 'Start again', '', () => location.reload(), { safe: false }); }
const scene = new THREE.Scene();
const drone = window.RallyDrone ? window.RallyDrone.create(THREE) : null; // the TV drone that follows the car
// the low-sun dazzle belongs to a sun you can see: when a hill stands between it and the camera, it fades away
let sunHide = 0;
function sunHidden() {
  if (lightDir.y > 0.55 || lightDir.y < -0.03) return 0;
  const p = camera.position;
  for (const t of [12, 30, 60, 110, 180, 280, 420, 600]) if (world.height(p.x + lightDir.x * t, p.z + lightDir.z * t) > p.y + lightDir.y * t + 0.5) return 1;
  return 0;
}
// the bales, walls, hedges, logs, stones, heaps and fords along the road (rallylife.js) wear the same photographs as the land
const DRESS = {}; const dressReady = Promise.all(['wrockg', 'wstrata', 'wallstone2', 'wmoss', 'wgravel', 'thatch2', 'leaf/b_oak'].map(async n => { DRESS[n] = (await evened(n)).c; }));
const DRESSED = { 0xa0583a: ['wstrata', 4], 0xb86a44: ['wstrata', 4], 0x8a4a30: ['wstrata', 4], 0x55585c: ['wrockg', 3.4], 0x6a6c70: ['wrockg', 3.4], 0x4a4c50: ['wrockg', 3.4], 0x7a756a: ['wallstone2', 2.2], 0x8a8478: ['wallstone2', 2.2], 0x9a9488: ['wallstone2', 2.2], 0x6a655c: ['wrockg', 3.4], 0x7a7468: ['wrockg', 2.4], 0x3e6a26: ['wmoss', 1.7], 0x4a7a2c: ['wmoss', 1.7], 0xd8b860: ['thatch2', 1.6], 0x6a4a2e: ['leaf/b_oak', 1.6] };
window.RallyLifeDress = (c, rough) => {
  if (c === 0x3c4a52 && rough < 0.1) { const m = new THREE.MeshStandardNodeMaterial({ color: 0x24343a, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.82, envMapIntensity: 1.3 }), w = positionWorld.xz, t = time; const r = vec3(sin(w.x.mul(3.1).add(w.y.mul(1.7)).add(t.mul(2.2))).add(sin(w.x.mul(-5.3).add(w.y.mul(7.1)).add(t.mul(3.1)))).mul(0.05), 1, sin(w.y.mul(3.7).sub(w.x.mul(2.3)).add(t.mul(2.6))).add(sin(w.y.mul(8.9).add(w.x.mul(4.1)).sub(t.mul(2.9)))).mul(0.05)); m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(r), 0)).xyz); return m; }
  const d = DRESSED[c] || (rough > 0.97 ? ['wgravel', 2.2] : null); if (!d || !DRESS[d[0]]) return null; const T = DRESS[d[0]], p = positionWorld, n = normalWorld.abs(), k = smoothstep(0.45, 0.7, n.y), side = texture(T, vec2(p.x.add(p.z), p.y).div(d[1])).rgb, top = texture(T, p.xz.div(d[1])).rgb;
  const m = new THREE.MeshStandardNodeMaterial({ roughness: rough, metalness: 0, envMapIntensity: 0.5 }), C = new THREE.Color(c).lerp(new THREE.Color(0x5a5548), c === 0x3e6a26 || c === 0x4a7a2c ? 0.35 : 0), base = mix(side, top, k).mul(1.95).mul(vec3(C.r, C.g, C.b)); m.colorNode = vec4(base, 1); m.emissiveNode = base.mul(world.fillNode()); return m;
};
// what the extras throw up: soft puffs in place of little cubes
{ const LOOK = { snow: [0.75, 0.42, 0xf4f8fc], water: [0.42, 0.34, 0xd6e4ec], dust: [0.9, 0.22, 0xb8a888], mud: [0.16, 0.9, 0x6a5844], mote: [0.035, 0.5, 0xfff6c8], leaf: [0.11, 1, 0x5a6a30], leaf2: [0.1, 1, 0x8a6a2c] }, mats = {}; let leafT = null;
  window.RallyPuff = kind => { const L = LOOK[kind]; if (!L || !particles) return null; if (kind[0] === 'l' && !leafT) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 32; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(3, 29); x.quadraticCurveTo(3, 6, 29, 3); x.quadraticCurveTo(27, 27, 3, 29); x.fill(); x.strokeStyle = '#999'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(3, 29); x.lineTo(26, 7); x.stroke(); leafT = new THREE.CanvasTexture(c); }
    if (!mats[kind]) mats[kind] = kind[0] === 'l' ? new THREE.SpriteMaterial({ map: leafT, color: L[2], alphaTest: 0.5, rotation: kind === 'leaf' ? 0.4 : 2.2 }) : new THREE.SpriteMaterial({ map: particles.puff, color: L[2], transparent: true, opacity: L[1], depthWrite: false }); const m = new THREE.Sprite(mats[kind]); m.scale.setScalar(L[0]); return m; }; }
// earth dragged onto the tarmac by cut corners: thin, ragged, and gone at the edges
{ let mat = null, geo = null;
  window.RallyDirt = k => { if (!DRESS.wgravel) return null; if (!mat) { geo = new THREE.PlaneGeometry(2.6, 7).rotateX(-Math.PI / 2); mat = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const w = positionWorld.xz, c = texture(DRESS.wgravel, w.div(1.7)).rgb, e = uv().sub(0.5).mul(2), n = texture(DRESS.wgravel, w.div(9.3)).g.mul(0.75).add(texture(DRESS.wgravel, w.div(2.9)).r.mul(0.35)), base = c.mul(vec3(0.21, 0.15, 0.095)); mat.colorNode = vec4(base, 1); mat.emissiveNode = base.mul(world.fillNode()); mat.opacityNode = smoothstep(0.3, 0.75, float(1).sub(e.dot(e)).add(n.sub(0.55).mul(1.7))).mul(smoothstep(1.0, 0.7, e.dot(e))).mul(0.8); }
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.renderOrder = 1; return m; }; }
window.RallyCrew = () => crew(() => world.fillNode());
let life = null, lifeRoad = null, lifeX = null; // birds, animals, marshals, the media helicopter and more, from rallylife.js
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.15, 16000);
scene.fog = new THREE.FogExp2(0xbcd0e2, 0.0005);
// Haze with depth to it: thickest in the valleys and thinning with height, so far ridges stand clear above it,
// and glowing towards the sun. scene.fog keeps the colour and density; this node is what is drawn.
const fogU = { c: uniform(new THREE.Color(0xbcd0e2)), sun: uniform(new THREE.Color(0xbcd0e2)), d: uniform(0.0005), dir: uniform(new THREE.Vector3(0, 1, 0)), base: uniform(0), fall: uniform(1 / 170) };
{ const dist = positionView.z.negate(), thin = exp(max(positionWorld.y.sub(fogU.base), 0).mul(fogU.fall).negate()).mul(0.72).add(0.28);
  const k = dist.mul(fogU.d).mul(thin), glow = pow(max(dot(normalize(positionWorld.sub(cameraPosition)), fogU.dir), 0), 8);
  scene.fogNode = fog(mix(fogU.c, fogU.sun, glow), float(1).sub(exp(k.mul(k).negate()))); }
const flat = new Flat2D(); // the camera for 2D mode
const viewCam = () => isFlat() ? flat.cam : camera;

// integrated Intel graphics (HD, UHD and older Iris) can't hold a steady frame rate on Low: start those on Lowest, once
const gpuName = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
const weakGPU = /Intel/i.test(gpuName) && !/Arc|Iris\(R\) Xe|Iris Xe/i.test(gpuName) || /Mali|Adreno [1-5]|PowerVR/i.test(gpuName);
if (weakGPU && S.liteCars === undefined) { S.liteCars = true; store.set('settings', S); } // light versions of the vehicles, on those chips
const autoQ = () => S.autoAt && QUALITY[S.autoAt] ? S.autoAt : weakGPU || isTouch ? 'low' : 'medium';
let qKey = S.quality === 'auto' ? autoQ() : (QUALITY[S.quality] ? S.quality : 'low');
const makeQ = k => ({ ...QUALITY[k], ...(weakGPU && k === 'low' && !S.gfxo.px ? { px: 0.92 } : {}), ...S.gfxo });
let Q = makeQ(qKey);
// each level has a budget of pixels; 4K Ultra draws 3840 x 2160 whatever the screen
const prFor = q => { const want = Math.sqrt(q.px * 1e6 / Math.max(1, innerWidth * innerHeight)); return clamp(q.px > 8 ? want : Math.min(want, devicePixelRatio || 1), 0.4, 4); };
let prMax = prFor(Q), pr = prMax;

// post-processing graph in TSL: scene (+normals) -> ambient occlusion -> bloom fed by a firefly filter -> grade -> tone map -> FXAA
const texelU = uniform(new THREE.Vector2(1 / 1280, 1 / 720)), satU = uniform(1.08), vigU = uniform(0.32), tintU = uniform(new THREE.Color(1, 1, 1)), conU = uniform(1.16), userU = uniform(new THREE.Vector3(1, 1, 1)), cvU = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => uniform(new THREE.Vector3(...v)));
let pipeline = null, bloomNode = null; const blurU = uniform(0);
function clean(tex) {
  // isolated super-bright pixels (sun glints, specular sparkles) would bloom into squares: pull them down to their neighbours
  const f = o => min(tex.sample(screenUV.add(texelU.mul(vec2(o[0], o[1])))).rgb, vec3(64));
  const c = f([0, 0]), mx = max(max(f([1, 0]), f([-1, 0])), max(f([0, 1]), f([0, -1])));
  const lc = luminance(c);
  return select(lc.greaterThan(2).and(lc.greaterThan(luminance(mx).mul(3).add(0.5))), mx, c);
}
// the sky is much brighter at midday: keep image-based light and the bloom threshold in proportion
const TOD_ENV = { morning: 0.45, noon: 0.22, sunset: 0.6, night: 1.0 }, TOD_BLOOM = { morning: 4.5, noon: 7, sunset: 3.5, night: 1.8 };
function bloomThreshold() { const tk = timeKey(); return (TOD_BLOOM[tk] ?? 2) * (LOCATIONS[S.loc].overcast ? 1.4 : 1); }
function makePipeline() {
  if (pipeline) pipeline.dispose();
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
  texelU.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr));
  const useAO = Q.ao && !is2D(); // ambient occlusion is for the 3D picture
  const scenePass = pass(scene, viewCam(), { samples: useAO ? 0 : Q.ao ? 4 : Q.msaa });
  if (useAO) scenePass.setMRT(mrt({ output, normal: normalView }));
  const col = scenePass.getTextureNode('output');
  let c = col.rgb;
  if (Q.bloom && !is2D()) { // speed blur: the edges of the picture streak away from the middle, more the faster you go; the car and the road ahead stay sharp
    const off = screenUV.sub(vec2(0.5, 0.5)), k = smoothstep(0.24, 0.72, off.mul(vec2(1.15, 1)).length()).mul(blurU); let s = col.sample(screenUV).rgb;
    for (let i = 1; i < 6; i++) s = s.add(col.sample(screenUV.sub(off.mul(k.mul(i / 5)))).rgb); c = s.div(6);
  }
  if (useAO) {
    const aoPass = ao(scenePass.getTextureNode('depth'), scenePass.getTextureNode('normal'), camera);
    aoPass.resolutionScale = Q.aoScale; aoPass.radius.value = 1.1; aoPass.thickness.value = 1.5; aoPass.samples.value = 12;
    // contact shade matters near the car; far away it only speckles the hillsides, so it fades out with distance
    const near = float(1).sub(smoothstep(160, 420, scenePass.getViewZNode().negate()));
    c = c.mul(mix(float(1), aoPass.getTextureNode().sample(screenUV).r, near.mul(0.85)));
  }
  if (Q.bloom) { bloomNode = bloom(clean(col), 0.16 * (Q.bloomK ?? 1), 0.5, bloomThreshold()); c = c.add(bloomNode.rgb); } else bloomNode = null;
  c = c.mul(tintU);
  const d = screenUV.sub(0.5);
  c = c.mul(float(1).sub(dot(d, d).mul(2.2).mul(vigU)));
  let out = renderOutput(vec4(c, 1));
  { // the grade, on the finished picture: contrast about middle grey, colour, then the player's own brightness, contrast and colour
    let g = out.rgb; const l0 = luminance(g); g = mix(vec3(l0), g, satU.mul(userU.z)); g = g.sub(0.46).mul(conU.mul(userU.y)).add(0.46); g = max(g, vec3(0)).pow(vec3(userU.x)); g = vec3(dot(g, cvU[0]), dot(g, cvU[1]), dot(g, cvU[2])); out = vec4(g.clamp(0, 1), 1); }
  if (Q.fxaa) out = fxaa(out);
  pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputColorTransform = false;
  pipeline.outputNode = out;
}
makePipeline();
function applyPR() { renderer.setPixelRatio(pr); texelU.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); }

// ---------------- sky, lights, environment ----------------
const sky = new SkyMesh(); sky.scale.setScalar(12000); scene.add(sky);
const envScene = new THREE.Scene(); const envSky = new SkyMesh(); envSky.scale.setScalar(1000); envScene.add(envSky);
// the glow round a low sun is a hundred times brighter than the rest of the sky. It is eased down to a level that still shines
// without wiping out the road ahead; the sun's own disc keeps its full strength
for (const s of [sky, envSky]) { const c = s.material.colorNode; s.material.colorNode = Fn(() => { const v = vec4(c).toVar(), l = max(v.r, max(v.g, v.b)).toVar(), x = max(l.sub(0.5), 0); return vec4(v.rgb.mul(l.min(0.5).add(x.div(x.div(0.62).add(1))).div(max(l, 1e-4))), 1); })(); }
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
let northern = null; // the northern lights, made the first time they are wanted
const stars = makeStars(); stars.visible = false; scene.add(stars);
sky.showSunDisc.value = 0; // the sky shader's sun is twice the real size: sky.js draws a true-size, limb-darkened one
const sunMoon = new SunMoon(scene);
const clouds = new Clouds(); scene.add(clouds.build(Q.clouds || 1));
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd3ee, 0x4a4030, 0.5); scene.add(hemi);
const lightDir = new THREE.Vector3(0, 1, 0);
const expo = { base: 1, now: 1 }, EXPO = { morning: 1.22, noon: 1.22, sunset: 1.22, night: 1.7 };
const lightInfo = { sun: new THREE.Color(), amb: new THREE.Color(), fogC: new THREE.Color(), fogD: 0.0005 };
function setupShadow() {
  // seen from above, shadows have to reach the edges of the screen
  const size = isFlat() ? Math.max(2048, Q.shadow) : Q.shadow;
  sun.shadow.mapSize.set(size, size);
  const sc = sun.shadow.camera, R = isFlat() ? Flat2D.reach(flatView()) : Q.shadowR;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 900; sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = isFlat() ? 0.12 : 0.05; sun.shadow.radius = 2;
}
setupShadow();
let nightLevel = 0;

function applyAtmosphere() {
  const wx = wxNow(), loc0 = LOCATIONS[S.loc], tk = timeKey(), T = todNow(), plan = LIGHT[loc0.id] || {}, own = S.time === 'auto', D = Math.PI / 180;
  const loc = { ...loc0, overcast: loc0.overcast || !!wx.overcast, fog: loc0.fog * (wx.fog || 1), clouds: wx.clouds ?? (own ? plan.cloud : loc0.clouds) };
  snowfall.points.visible = !!(loc0.snowfall || wx.snow); rain.points.visible = !!wx.rain && !isFlat(); rain.amount.value = wx.rain || 0;
  snowfall.size.value = isFlat() ? 0.2 : wx.snow > 0.8 ? 0.1 : 0.07;
  const az = (own ? T.az : T.az + ((loc.id.charCodeAt(1) * 13) % 50) - 25) * D, el = T.el * D;
  const sdir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  for (const s of [sky, envSky]) {
    // under cloud the sun is only a brighter patch: a hazy sky with a strong halo round the sun whited out the whole picture
    s.turbidity.value = loc.overcast ? 9 : loc.sky.t;
    s.rayleigh.value = loc.overcast ? 2.4 : tk === 'sunset' ? loc.sky.r * 1.7 : loc.sky.r;
    s.mieCoefficient.value = loc.overcast ? 0.004 : 0.005;
    s.mieDirectionalG.value = loc.overcast ? 0.6 : T.mie;
    s.sunPosition.value.copy(sdir);
    s.cloudCoverage.value = loc.overcast ? 0.85 : tk === 'night' ? 0.15 : loc.clouds ?? 0.38;
    s.cloudDensity.value = loc.overcast ? 0.75 : 0.45;
  }
  if (!loc.overcast && Q.clouds) sky.cloudCoverage.value = 0; clouds.mesh.visible = !!Q.clouds && !loc.overcast && !isFlat();
  const mspec = T.moon || T.moonSky, mdir = mspec ? new THREE.Vector3(Math.cos(mspec.el * D) * Math.sin((mspec.az + ((loc.id.charCodeAt(2) * 7) % 20) - 10) * D), Math.sin(mspec.el * D), Math.cos(mspec.el * D) * Math.cos((mspec.az + ((loc.id.charCodeAt(2) * 7) % 20) - 10) * D)) : null;
  if (T.moon) lightDir.copy(mdir);
  else lightDir.copy(sdir);
  const bakeDir = lightDir.clone(); // the true direction, before the flat views lift it
  // straight down, a sun on the horizon leaves the ground black: 2D keeps its colour and direction but lifts it
  const flatLight = isFlat() ? { morning: [38, 1.15, 1.8], noon: [58, 0.95, 1.1], sunset: [36, 1.9, 3.6], night: [48, 3, 9] }[tk] : null;
  if (flatLight) { const y = Math.max(lightDir.y, Math.sin(flatLight[0] * D)), m = Math.sqrt(1 - y * y) / Math.max(1e-3, Math.hypot(lightDir.x, lightDir.z)); lightDir.set(lightDir.x * m, y, lightDir.z * m); }
  sunMoon.set(sdir, mdir, tk === 'night', !!loc.overcast, tk === 'sunset' || tk === 'morning');
  // Under a clear sky most of the light on the ground is the sun's own, and that is what gives shadows their weight.
  // It used to be about a third, with the rest from the sky, so the shade of trees, hills and clouds hardly showed.
  const clear = !loc.overcast && tk !== 'night', sunK = own ? 1.5 : clear ? (tk === 'noon' ? 1.6 : 1.5) : 1, skyK = 1;
  sun.color.set(T.sun); sun.intensity = T.sunI * (loc.overcast ? (own ? 1 : 0.6) : 1) * sunK;
  hemi.color.set(T.hemi); hemi.groundColor.set(loc.col.g1).multiplyScalar(0.45); // cloud spreads the light: with the sun low an overcast morning is nearly as bright as an overcast noon, so the sky makes up what the low sun loses (rain cloud stays dark)
  const grey = loc.overcast ? (tk === 'night' ? 2.0 : 2.3 + 1.6 * (1 - Math.max(0, bakeDir.y)) * (1 - Math.min(1, wx.rain || 0))) : 1;
  hemi.intensity = own ? T.hemiI * (loc.overcast ? 1 : 0.62) : T.hemiI * grey * (tk === 'night' ? 1.6 : 1.45);
  sun.shadow.intensity = clear ? 0.86 : 1; // leaves let some sun through: shade under trees is deep, not black
  if (loc.overcast && tk !== 'night') hemi.color.lerp(new THREE.Color('#d9dcdd'), 0.7); // cloud light is grey-white, not sky blue
  if (flatLight) { const soft = loc.overcast && tk !== 'night'; sun.intensity *= soft ? 1 : flatLight[1]; hemi.intensity *= soft ? 0.6 + flatLight[2] * 0.1 : flatLight[2]; }
  // grass and leaves are lit by hand from these: set them from this time of day's sun, not the one before it
  world.grassSun.value.copy(sun.color).multiplyScalar(sun.intensity * 0.3 * Math.max(0.15, lightDir.y + 0.35)); world.grassAmbC.value.copy(hemi.color).multiplyScalar(hemi.intensity * 0.55).addScalar(tk === 'night' ? 0 : 0.04);
  const fogc = new THREE.Color(T.fog);
  if (loc.overcast && tk !== 'night' && !own) fogc.set('#9aa2a6').multiplyScalar(1 - 0.45 * (wx.rain || 0)); // rain cloud is darker than plain overcast
  if (loc.surface === 'snow' && tk !== 'night') fogc.lerp(new THREE.Color('#dfe8f0'), 0.4);
  scene.fog.color.copy(fogc);
  { const k = tk === 'night' ? 0.05 : 1; clouds.cover.value = clamp(loc.clouds ?? 0.38, 0, 1); clouds.sun.value.copy(bakeDir); clouds.lit.value.set(T.sun).lerp(new THREE.Color('#ffffff'), 0.35).multiplyScalar(k * (1.0 + 0.8 * Math.max(0.1, bakeDir.y)) / Math.max(0.5, T.exp)); clouds.shade.value.set(T.hemi).lerp(fogc, 0.35).multiplyScalar(k * 0.5 / Math.max(0.5, T.exp)); clouds.haze.value.copy(fogc).multiplyScalar(k * 0.8); }
  scene.fog.density = 0.00042 * (own ? plan.fogK : loc.fog) * (tk === 'night' ? 1.5 : 1); fogU.fall.value = 1 / (own ? plan.fall || 170 : 170);
  fogU.c.value.copy(fogc); fogU.d.value = scene.fog.density * 1.25; fogU.dir.value.copy(lightDir);
  // towards a low sun the haze takes the sun's colour; under cloud or at night it stays even
  { const warm = loc.overcast || tk === 'night' ? 0 : tk === 'noon' ? 0.25 : 0.45; fogU.sun.value.copy(fogc).lerp(new THREE.Color(T.sun), warm); }
  expo.base = T.exp * (loc.surface === 'snow' ? 0.82 : 1) * (loc.overcast && tk !== 'night' ? 0.88 - 0.28 * (wx.rain || 0) : 1) * EXPO[tk] * (own && loc.surface === 'snow' ? 1 / 0.82 : 1) * (own && loc.overcast ? 1 / 0.88 : 1); expo.now = expo.base; renderer.toneMappingExposure = expo.now;
  stars.visible = tk === 'night' && !isFlat();
  { const on = !!TIMES[timeId()].aurora && !isFlat(); if (on && !northern) scene.add(northern = aurora()); if (northern) northern.visible = on; }
  world.nightU.value = tk === 'night' ? 1 : tk === 'sunset' ? 0.35 : 0;
  nightLevel = tk === 'night' ? 1 : T.el < 0 ? 0.7 : tk === 'sunset' ? 0.25 : wx.snow > 0.8 || wx.rain > 0.8 ? 0.6 : 0;
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0.04, 1, 3000);
  scene.environment = envRT.texture;
  scene.environmentIntensity = (TOD_ENV[tk] ?? 0.5) * 0.85 * (loc.overcast ? 0.45 : 1) // under cloud the light comes from the hemisphere light: a bright grey sky mirrored in the ground washed every colour out
     * (loc.surface === 'snow' && tk !== 'night' ? 0.8 : 1) * (Q.refl ?? 1);
  if (bloomNode) bloomNode.threshold.value = bloomThreshold();
  scene.background = null;
  const tint = { morning: [1.02, 1, 0.97], noon: [1, 1, 1], sunset: [1.05, 0.99, 0.92], night: [0.9, 0.97, 1.1] }[tk];
  tintU.value.setRGB(...tint);
  satU.value = own ? plan.sat * 0.98 : loc.overcast ? 1.02 : 1.08;
  lightInfo.sun.copy(sun.color).multiplyScalar(sun.intensity * (clear ? 0.25 : 0.32) * Math.max(0, lightDir.y + 0.15));
  lightInfo.amb.copy(hemi.color).multiplyScalar(hemi.intensity * 0.6);
  rimC.value.copy(hemi.color).lerp(sun.color, 0.3).multiplyScalar(tk === 'night' ? 0.35 : 1 / Math.max(0.6, T.exp)); applyWeather();
  particles.light.value.copy(lightInfo.sun).multiplyScalar(1.6).add(lightInfo.amb).addScalar(nightLevel * 0.05);
  snowfall.light.value.copy(lightInfo.amb).multiplyScalar(2).add(lightInfo.sun).addScalar(0.15);
  rain.light.value.copy(lightInfo.amb).multiplyScalar(1.4).add(lightInfo.sun).addScalar(0.08);
  { const k = { morning: [0.4, 0.43, 0.5], noon: [0.36, 0.46, 0.62], sunset: [0.46, 0.28, 0.2], night: [0.02, 0.026, 0.045] }[tk]; skyLight.value.setRGB(k[0], k[1], k[2]).multiplyScalar(loc.overcast && tk !== 'night' ? 2.6 : 1); if (tk !== 'night') { const h = new THREE.Color(hemi.color); skyLight.value.copy(h).multiplyScalar(0.4 * (own ? T.hemiI : loc.overcast ? 1.6 : 0.8)); } }
  updateHeadlights();
  world.bakeSun(bakeDir); // the hills' and the forests' shadows, right out to the horizon
  world.sunU.value.copy(lightDir); world.bounceU.value.copy(sun.color).multiplyScalar(sun.intensity * Math.max(0, lightDir.y) * 0.7 / Math.PI * (own && plan.bounce || 1)).multiply(new THREE.Color(loc.col.g1).lerp(new THREE.Color(loc.col.verge), 0.4).multiplyScalar(loc.surface === 'snow' ? 0.8 : 0.42)); world.cloudK.value = loc.overcast || tk === 'night' ? 0 : Math.min(0.5, (loc.clouds ?? 0.38) * 1.25); // broken cloud throws moving shadows; a full overcast or a clear sky throws none
}

// ---------------- world, car, effects ----------------
const world = new World(scene, renderer); world.flatFocus = flat.focus;
const particles = new Particles(QUALITY.ultra.particles); scene.add(particles.points);
// dust hangs behind the car, not over it: thinner than it was, and it clears right in front of the camera
particles.mat.opacityNode = particles.mat.opacityNode.mul(0.5).mul(smoothstep(1.5, 7, positionView.z.negate()));
const skids = new Skids(6000); scene.add(skids.mesh); skids.gloss = skids.mesh.material; const flatSkids = flatSkidMaterial();
const snowfall = new Snowfall(isTouch ? 2000 : 4000); snowfall.points.visible = false; scene.add(snowfall.points);
const rain = new Rain(isTouch ? 3000 : 6000); rain.points.visible = false; scene.add(rain.points);
let stageGround = '';
const audio = new AudioFX(), score = new Score(audio); window.__score = score;
function updatePointScale() { /* sprites are sized in world units now */ }

let carDef, carCls, carMesh, veh, carIdx = 0, ghostMesh = null, ghostDefIdx = -1;
const headL = [new THREE.SpotLight(0xfff1dc, 0, 180, 0.42, 0.55, 1.5), new THREE.SpotLight(0xfff1dc, 0, 180, 0.42, 0.55, 1.5), new THREE.SpotLight(0xfff6ea, 0, 140, 0.95, 0.7, 1.5)];
headL[0].castShadow = true; headL[0].shadow.mapSize.set(512, 512); headL[0].shadow.bias = -0.0008;
function disposeObj(o) {
  o.traverse(c => { if (c.userData.keep) return; if (c.geometry) c.geometry.dispose(); if (c.material) { const ms = Array.isArray(c.material) ? c.material : [c.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
}
let lightsSet = null; // null: automatic
let cutOn = false, dashT = 0;
// snow studs on the tyres for snow, ice and winter weather
function setStuds() { if (!carMesh || !window.RallyParts) return; const l = LOCATIONS[S.loc], T = TIMES[timeId()] || {}; RallyParts.studs(carMesh.model, l.surface === 'snow' || !!l.ice || !!(T.wx && T.wx.snow) || T.season === 'winter'); }
function updateHeadlights() {
  if (!carMesh) return;
  const on = lightsSet ?? nightLevel > 0.5;
  headL[0].intensity = headL[1].intensity = on ? (LOCATIONS[S.loc].surface === 'snow' ? 520 : 1000) * club.lamps(CARS[S.car].name) : 0;
  headL[2].intensity = on ? (LOCATIONS[S.loc].surface === 'snow' ? 320 : 650) * club.lamps(CARS[S.car].name) : 0;
  // the lights stay in the scene with their shadow switched on and only their brightness changes: adding or removing
  // a light, or a shadow, recompiles every shader in view, which was a visible stutter on L or at dusk
  headL[0].visible = headL[1].visible = headL[2].visible = true; headL[0].castShadow = true;
  headL[0].shadow.autoUpdate = on; if (on) headL[0].shadow.needsUpdate = true; // no shadow map work while they're off
  carMesh.pod.visible = on;
  carMesh.headMat.emissiveIntensity = on ? 3 : 0.25;
}
// cars built from a 3D model load their file first; anything chosen meanwhile wins
const club = new Club(store); let law = null, guns = null, gun = null, accs = null; // what is kept between stages; the police; what fires; what is bolted on
let spawnTok = 0;
async function spawnCar() {
  const tok = ++spawnTok, def = CARS[S.car];
  let fromModel = false;
  if (isModelCar(def)) {
    if (!modelReady(def)) { if (carMesh) showMsg(`<small>LOADING ${esc(def.name).toUpperCase()}</small>`, 1500); try { await loadModel(def); } catch (e) { console.warn('model', e); } }
    if (tok !== spawnTok) return;
    fromModel = modelReady(def);
  }
  if (isKitCar(def) && !kitReady(def)) { if (carMesh) showMsg(`<small>LOADING ${esc(def.name).toUpperCase()}</small>`, 1500); await Promise.race([kitLoad(def), new Promise(r => setTimeout(r, 8000))]); if (tok !== spawnTok) return; }
  if (carMesh) { scene.remove(carMesh.root); disposeObj(carMesh.root); }
  const own = club.peek(def.name), paint = own.paint; carDef = paint && !fromModel ? { ...def, colors: [paint[0], paint[1], def.colors[2]] } : def; carCls = club.figures(classFor(def, CLASSES), def.name);
  const fwdBias = classModel(carCls.key).fwdBias;
  carMesh = fromModel ? buildModelCar(carDef, { fwdBias }) : isKitCar(carDef) ? buildKitCar(carDef, { fwdBias, paint }) : isMoreCar(carDef) ? buildMoreCar(carDef, { fwdBias }) : buildCar(carDef, { fwdBias });
  // light versions: the whole body becomes one mesh per material, tiny parts left out; the wheels still turn and steer
  if (S.liteCars && window.RallyLife) {
    const vis = () => { let n = 0; carMesh.root.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; n++; }); return n; }, before = vis(), L = window.RallyLife.liteVehicle;
    const keep = new Set([carMesh.pod, ...(carMesh.moving || []), ...carMesh.wheels.map(w => w.pivot)].filter(Boolean)); L(THREE, carMesh.model, (o) => keep.has(o));
    for (const w of carMesh.wheels) { if (w.spin) L(THREE, w.spin, () => false, 0.03); if (w.pivot) L(THREE, w.pivot, (o) => o === w.spin, 0.03); }
    carMesh.lite = { before, after: vis() };
  }
  scene.add(carMesh.root); if (guns) { guns.dispose(); guns = null; }
  accs = fitAccessories(carMesh, own.acc, carDef.colors[1]); gun = gunOf(carMesh, (kitSpec(def.kit) || {}).weapon, own.gun);
  veh = new Vehicle(carDef, carCls, carMesh.dims); club.fit(veh, def.name, stageKinds());
  veh.pitchMul = carCls.pitch || 1;
  if (audio.ctx) audio.setEngine(carCls.sound, carCls);
  const d = carMesh.dims;
  headL.forEach((l, k) => {
    const x = k === 2 ? 0 : (k ? -1 : 1) * d.W * 0.32;
    l.position.set(x, k === 2 ? d.frontY + 0.3 : d.frontY, d.frontZ + 0.1);
    l.target.position.set(x * 0.6, k === 2 ? -1.6 : -1.2, d.frontZ + 30);
    carMesh.root.add(l, l.target);
  });
  updateHeadlights(); renderGarage(); cutOn = false; setStuds(); mudSetup();
  if (world.T) placeAtStart();
}
// mud (or slush) that builds up on the bodywork over a stage: the paint fades towards the colour of the road
// a soft edge of sky light round the player's car, so it stands clear of whatever is behind it; "High visibility" turns it up
const rimU = uniform(0.22), rimC = uniform(new THREE.Color(1, 1, 1));
const rimNode = m => { const v = normalize(cameraPosition.sub(positionWorld)), f = float(1).sub(max(dot(normalWorld, v), 0)); return vec3(m.emissive.r, m.emissive.g, m.emissive.b).mul(m.emissiveIntensity ?? 1).add(rimC.mul(f.mul(f).mul(f).mul(normalWorld.y.mul(0.35).add(0.65))).mul(rimU)); };
let mud = { level: 0, mats: [] };
function mudSetup() {
  mud = { level: 0, mats: [] }; const seen = new Set();
  carMesh.root.traverse((o) => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || seen.has(m) || !m.color) return; seen.add(m);
    if (m.transparent || m.userData.clean || m === carMesh.headMat || m === carMesh.tailMat || (m.emissiveIntensity > 0.3) || (m.metalness > 0.8 && m.roughness < 0.25)) return; // not the glass, lights or chrome
    o.material = m.clone(); o.material.emissiveNode = rimNode(m); seen.add(o.material); mud.mats.push({ m: o.material, base: o.material.color.clone() }); });
}
const _mudC = new THREE.Color();
function mudTick(dt) {
  if (!mud.mats.length || !veh) return;
  const loc = world.loc || LOCATIONS[S.loc], sp = Math.abs(veh.speed), dirt = loc.surface !== 'tarmac' || loc.wet || (wxNow().rain || 0) > 0.2;
  if (state === 'race' && sp > 4) mud.level = Math.min(0.62, mud.level + dt * sp * (dirt ? 0.00045 : 0.00006));
  _mudC.set(loc.surface === 'snow' ? '#c9d0d6' : (loc.road && loc.road.dark) || '#5a4a38');
  if (Math.abs((mud.shown || 0) - mud.level) < 0.004) return; mud.shown = mud.level;
  for (const e of mud.mats) e.m.color.copy(e.base).lerp(_mudC, mud.level);
}
function placeAtStart(idx = world.startIdx - 5) {
  const i = idx, h = world.HD[i], x = world.X[i], z = world.Z[i];
  ip.on = false;
  veh.place(x, world.height(x, z) + veh.dims.cogH + 0.2, z, h);
  carIdx = i;
  const hold = { steer: 0, throttle: 0, brake: 1, hb: true, hold: true };
  for (let k = 0; k < 180; k++) { veh.prepare(1 / 240, hold, world, carIdx); veh.step(1 / 240, world); }
  veh.vel.set(0, 0, 0); veh.ang.set(0, 0, 0);
  ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); acc = 0;
  syncCar(0);
}
function syncCar(dt, steerVis) {
  carMesh.root.position.copy(veh.pos); carMesh.root.quaternion.copy(veh.q);
  veh.animate(dt);
  upV.set(0, 1, 0).applyQuaternion(veh.q);
  const upY = Math.max(upV.y, 0.3);
  for (let k = 0; k < 4; k++) {
    const w = veh.wheels[k], m = carMesh.wheels[k];
    let y = m.baseY + (veh.rest - 0.13 - w.len);
    // tyres in contact sit exactly on the ground you can see (no sinking, no floating over physics-only bumps)
    tmpV.copy(w.mount).applyQuaternion(veh.q).add(veh.pos).addScaledVector(upV, -w.len);
    const gap = (tmpV.y - veh.r) - world.surfaceY(tmpV.x, tmpV.z, w.ri || carIdx);
    if (w.contact || gap < 0) y -= clamp(gap / upY, -0.2, 0.2);
    m.pivot.position.y = y;
    m.pivot.rotation.y = w.front ? (steerVis ?? veh.steerAngle) : 0;
    m.spin.rotation.x = w.spin;
  }
  if (carMesh.steer) { carMesh.steer((steerVis ?? veh.steerAngle) * 2.6); if ((dashT -= dt) <= 0) { dashT = 0.08; const v = Math.abs(veh.speed); carMesh.dash(String(Math.round(v * (S.units === 'mph' ? 2.237 : 3.6))), veh.gear < 0 || veh.speed < -0.5 ? 'R' : String(veh.gear), clamp((veh.rpm || 0) / (veh.redline || 8000), 0, 1)); } }
  if (accs) accs.update(clockT);
  if (carMesh.pose) carMesh.pose(veh, dt, steerVis ?? veh.steerAngle);
  carMesh.tailMat.emissiveIntensity = veh.brakeIn > 0.1 ? 4 : nightLevel > 0.5 ? 1.4 : 0.5;
}

// ---------------- stage loading ----------------
// ---- West Virginia: 220 real roads, four per county, loaded one county at a time
let WV = null; const wvCache = new Map(), REAL = {}; // REAL: each state's county index, by its data folder; WV: the one in use
const isWV = () => LOCATIONS[S.loc].real === true;
const realKey = () => LOCATIONS[S.loc].id; // 'wva' for West Virginia, so its saved best times still match
const realDir = () => LOCATIONS[S.loc].dir || 'wv';
// the county index of the chosen state; each state remembers its own county
function useReal(prev) {
  S.countyBy = S.countyBy || {};
  if (prev && LOCATIONS[prev] && LOCATIONS[prev].real === true) S.countyBy[LOCATIONS[prev].id] = S.county;
  if (!isWV()) return;
  WV = REAL[realDir()] || null;
  const c = S.countyBy[realKey()]; if (prev != null) S.county = c != null ? c : realKey() === 'wva' ? 19 : 0;
  if (WV && !WV[S.county]) S.county = 0;
}
const genSet = () => isWV() && !!(WV && WV[S.county] && WV[S.county].gen); // a merged rally's own generated Apex stages
const fixedSet = () => isWV() && !genSet();
const isWVI = () => LOCATIONS[S.loc].real === 'interstate';
let WVI = null; const wviCache = new Map();
async function loadWVIndex() {
  await Promise.all([...new Set(LOCATIONS.filter(l => l.real === true).map(l => l.dir || 'wv'))].map(async (d) => { try { const r = await fetch(`data/${d}/index.json`); if (r.ok) REAL[d] = await r.json(); } catch (e) { /* that map is missing */ } }));
  // what each map holds now that every game's roads are in it
  for (const l of LOCATIONS) { const ix = l.real === true && REAL[l.dir || 'wv']; if (!ix) continue;
    const n = ix.reduce((s, c) => s + c.stages.length, 0), from = [...new Set(ix.flatMap(c => c.stages.map(st => st.src || 'apex')))].filter(k => SOURCES[k]).map(k => SOURCES[k].name);
    l.count = n; l.title = l.kit ? `${l.title} · ${n} stages` : `Real roads · ${n.toLocaleString()} in ${ix.length} ${ix.length === 1 ? 'area' : (l.unit || 'County').toLowerCase().replace(/y$/, 'ie') + 's'}`; l.from = from; }
  { const fixed = LOCATIONS.reduce((s, l) => s + (l.count || 0), 0) + (WVI ? 0 : 0), el = $('xCount'); xStages = fixed; if (el) el.textContent = `${(Math.floor(fixed / 100) * 100).toLocaleString()}+ stages and real roads, endless generated ones, and ${CARS.length} vehicles.`; }
  useReal();
  try { const r = await fetch('data/wvi/index.json'); if (r.ok) WVI = await r.json(); } catch (e) { WVI = null; }
}
const decodeRoute = r => { if (!r.pts) { const d = r.d, pts = []; let x = d[0], z = d[1]; pts.push([x / 10, z / 10]); for (let k = 2; k < d.length; k += 2) { x += d[k]; z += d[k + 1]; pts.push([x / 10, z / 10]); } r.pts = pts; } return r; };
async function wviStage() {
  const f = WVI[S.stage].file;
  let r = wviCache.get(f);
  if (!r) { r = await (await fetch('data/wvi/' + f)).json(); wviCache.set(f, r); }
  return decodeRoute(r);
}
async function wvStage() {
  if (genSet()) return null;
  const c = WV[S.county], key = realDir() + '/' + c.file;
  let recs = wvCache.get(key);
  if (!recs) { recs = await (await fetch('data/' + key)).json(); wvCache.set(key, recs); }
  const r = recs[S.stage] || recs[0];
  if (!r.pts) { const d = r.d, pts = []; let x = d[0], z = d[1]; pts.push([x / 10, z / 10]); for (let k = 2; k < d.length; k += 2) { x += d[k]; z += d[k + 1]; pts.push([x / 10, z / 10]); } r.pts = pts; }
  return r;
}
const stageSeed = () => isWVI() ? (hashStr('wvi:' + S.stage) % 90000) + 10000 : fixedSet() ? (hashStr(realKey() + ':' + S.county + ':' + S.stage) % 90000) + 10000 : S.seed != null ? S.seed : (hashStr(LOCATIONS[S.loc].id + ':' + S.stage) % 90000) + 10000;
const fullStage = () => { const n = LOCATIONS[S.loc].name, s = stageName(); return s.startsWith(n) ? s.replace(': ', ' · ') : `${n} · ${s}`; };
const stageName = () => isWVI() ? (WVI ? WVI[S.stage]?.name ?? '' : 'Interstate') : fixedSet() ? (WV ? `${LOCATIONS[S.loc].kit ? LOCATIONS[S.loc].name : WV[S.county].county}: ${WV[S.county].stages[S.stage]?.name ?? ''}` : LOCATIONS[S.loc].name) : S.seed != null ? `Stage ${S.seed}` : LOCATIONS[S.loc].stages[S.stage];
const stageKey = () => isWVI() ? `wvi-${S.stage}` : fixedSet() ? `${realKey()}-${S.county}-${S.stage}` : LOCATIONS[S.loc].id + '-' + stageSeed();
let building = false, pending = false, stageRec = null, xStages = 0;
async function loadStage() {
  if (building) { pending = true; return; }
  const mid = race && ['race', 'countdown', 'finished'].includes(state) ? { i: carIdx, t: rec.length } : null; // a graphics change in the middle of a stage
  building = true; $('goBtn').disabled = true; $('gen').hidden = false; if (carMesh) carMesh.root.visible = false;
  let loc = LOCATIONS[S.loc], route = null, sr = null; // sr: the chosen road's own record
  if (loc.real === 'interstate') {
    try { sr = await wviStage(); route = sr.pts; }
    catch (e) { console.warn('Interstate run failed to load', e); S.loc = 0; loc = LOCATIONS[0]; renderMenu(); }
  } else if (loc.real) {
    try { const r = await wvStage(); if (r) { sr = r; route = r.pts; loc = stageLoc(loc, r); } }
    catch (e) { console.warn(LOCATIONS[S.loc].name + ' stage failed to load', e); S.loc = 0; loc = LOCATIONS[0]; renderMenu(); }
  }
  stageTod = sr && sr.tod ? sr.tod : null; stageRec = sr;
  if (loc.kit) loc = { ...loc, real: false }; // a rally's fixed stages are dressed like its generated ones
  if (sr && sr.kit && S.scenery !== 'apex') { const K = (await kitScenes())[sr.kit]; if (K) loc = sceneLoc(loc, K); } // the scenery the stage had in its own game
  loc = seasonLoc(loc);
  // the real shape of the land, where the road knows where it is
  const relief = sr ? await reliefFor(sr, route, { live: S.hills !== false, onText: (t) => { $('genTxt').textContent = t; if (!booted) bootProg(0.2, t); } }).catch((e) => { console.warn('real hills failed', e); return null; }) : null;
  if (!sr) reliefState.last = 'none';
  await world.build({ loc, seed: stageSeed(), quality: Q, route, relief, detail: sr && S.detail !== false ? sr.det : null }, (p, t) => { $('genBar').style.width = (p * 100) + '%'; $('genTxt').textContent = t; if (!booted) bootProg(0.25 + p * 0.7, t); });
  if (pending) { pending = false; building = false; return loadStage(); }
  { const k = reliefState.last, el = $('hillCredit'); if (el) el.textContent = k === 'live' ? 'The hills are the real ones too, from public elevation tiles. Scenery and traffic are generated.' : k === 'baked' ? "The hills are the real ones too, from the road's own file. Scenery and traffic are generated." : 'Hills, scenery and traffic are generated.'; }
  // put the car on the new start line before anything simulates again; physics stays frozen until then
  skids.clear(); particles.clear();
  world.setArt(artNow()); stageGround = groundKey();
  applyAtmosphere();
  buildMinimap();
  if (mid) { carIdx = clamp(mid.i, 2, world.n - 3); resetCar(0); syncCar(0); } else placeAtStart();
  rig.init = false; flat.reset(); carMesh.root.visible = true;
  // settings changes held back during the last stage happen now, behind the loading screen
  if (pendingStep) { pendingStep = false; stepDown(); }
  if (S.quality === 'auto' && state !== 'boot') { const L = ['low', 'medium', 'high', 'ultra'], i = L.indexOf(qKey); if (!slowStage && goodSecs >= 45 && pr >= prMax - 0.01 && i >= 0 && i < (isTouch || weakGPU ? 1 : 2) && S.autoTop !== qKey) { S.autoAt = L[i + 1]; autoNext = true; } else if (slowStage && pr <= 0.75 * prMax && i > 0) { S.autoAt = S.autoTop = L[i - 1]; autoNext = true; } }
  if (S.autoRes !== false) if (slowStage && pr > 0.7) { pr = Math.max(0.7, +(pr - 0.1).toFixed(2)); applyPR(); } else if (!slowStage && goodSecs >= 20 && pr < prMax) { pr = Math.min(prMax, +(pr + 0.1).toFixed(2)); applyPR(); } goodSecs = 0; sinceRes = 99; slowStage = false;
  // the drone and the people, animals and props along the road are compiled now too, so nothing stalls when they first appear
  if (window.RallyLife && !life) { life = window.RallyLife.create(THREE, scene); window.__apexLife = life; }
  if (life) { const p = camera.position, d = _v1.set(0, 0, -6).applyQuaternion(camera.quaternion); life.warm(p.x + d.x, p.y + d.y, p.z + d.z); }
  if (drone) { drone.attach(scene); drone.group.visible = true; drone.group.position.copy(veh.pos).y += 3; }
  try { await renderer.compileAsync(scene, viewCam()); } catch (e) {}
  if (life) life.unwarm(); if (drone) drone.group.visible = false;
  building = false;
  if (pending) { pending = false; return loadStage(); }
  $('gen').hidden = true; $('goBtn').disabled = false;
  renderSelInfo(); if (autoNext) { autoNext = false; if (state === 'menu') refreshQ(true); }
}

// ---------------- input ----------------
const input = {
  keys: new Set(), steer: 0, throttle: 0, brake: 0, hb: false, touch: {}, analog: false, gpPrev: [], camX: 0, camY: 0, lookBack: false,
  update(dt) {
    const k = this.keys, t = this.touch;
    let left = k.has('ArrowLeft') || k.has('KeyA') || t.left, right = k.has('ArrowRight') || k.has('KeyD') || t.right;
    let up = k.has('ArrowUp') || k.has('KeyW') || t.gas, down = k.has('ArrowDown') || k.has('KeyS') || t.brake;
    let hb = k.has('Space') || t.hb, fire = k.has('KeyG') || t.fire;
    let gs = 0, gt = 0, gb = 0, ga = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const pressed = i => p.buttons[i]?.pressed && !this.gpPrev[i], released = i => !p.buttons[i]?.pressed && this.gpPrev[i];
      if (!padSeen) { padSeen = true; }
      const btn = i => !!p.buttons[i]?.pressed, dz = (v, d = 0.15) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
      if (p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > 0.5)) { padId = p.id; useDev('pad'); }
      const ui = padUI(), M = padMap(), DZ = S.pad.dz / 100, ST = S.pad.swap ? [2, 3, 0, 1] : [0, 1, 2, 3], act = n => pressed(M[n]), val = n => p.buttons[M[n]]?.value || 0;
      this.camX = 0; this.camY = 0; this.lookBack = false;
      if (bindOn) padBind(p, pressed);
      else if (state === 'replay' && !paused) padReplay(p, pressed, dt);
      else if (photo) padPhoto(p, pressed, dt, dz);
      else if (ui) padMenu(p, ui, pressed, dt);
      else {
        // driving, laid out as the original has it; every button can be moved in Settings, Controls
        const ax = p.axes[ST[0]] || 0, m = Math.abs(ax) > DZ ? (Math.abs(ax) - DZ) / (1 - DZ) : 0; gs = -Math.sign(ax) * Math.pow(m, 100 / S.pad.sens);
        gt = val('gas'); gb = val('brake'); const tz = S.pad.trig / 100;
        if (gt < tz) gt = 0; if (gb < tz) gb = 0; // resting triggers on some pads report a little pressure
        if (btn(M.hb)) hb = true;
        if (act('up')) shiftGear(1); if (act('down')) shiftGear(-1);
        // change view (hold it to go back to the first view); stopped with a puncture, it fits the spare instead
        if (act('view')) { if (veh && veh.flatTyre && state === 'race' && Math.abs(veh.speed) < 2) changeTyre(); else onKey('KeyC'); }
        if (btn(M.view)) { this.yT = (this.yT || 0) + dt; if (this.yT > 0.7 && !this.yDone) { this.yDone = true; firstView(); } } else { this.yT = 0; this.yDone = false; }
        this.camX = dz(p.axes[ST[2]] || 0); this.camY = dz(p.axes[ST[3]] || 0) * (S.pad.inv ? -1 : 1);
        this.lookBack = btn(M.back);
        for (const [n, c] of [['lights', 'KeyL'], ['wipe', 'KeyI'], ['reset', 'KeyR'], ['pause', 'Escape'], ['hud', 'KeyH'], ['mode', 'KeyT']]) if (act(n) && !(guns && n === 'lights')) onKey(c);
        if (guns && btn(M.lights)) fire = true; // with something to fire, the lights button fires it, as in the original
        if (act('next')) stepCam(1); if (act('prev')) stepCam(-1); if (act('first')) firstView();
        if (Math.abs(gs) > 0.01 || gt > 0.02 || gb > 0.02) this.analog = true;
      }
      this.gpPrev = p.buttons.map(b => b.pressed);
      break;
    }
    if (t.slide) { gs = t.slide; this.analog = true; }
    const digital = (left ? 1 : 0) - (right ? 1 : 0);
    if (digital !== 0) this.analog = false; else if (this.analog && !ga && !gs && !pads.length && !t.slide) gs = 0;
    if (this.analog) this.steer += (gs - this.steer) * Math.min(1, dt * 20);
    else {
      const target = digital, rate = target === 0 ? 7 : (Math.sign(target) !== Math.sign(this.steer) ? 9 : 4.2);
      this.steer += clamp(target - this.steer, -rate * dt, rate * dt);
    }
    const thrT = Math.max(up ? 1 : 0, gt), brkT = Math.max(down ? 1 : 0, gb);
    this.throttle += clamp(thrT - this.throttle, -dt * 8, dt * 6);
    this.brake += clamp(brkT - this.brake, -dt * 10, dt * 8);
    this.hb = hb; this.fire = !!fire;
  },
};
addEventListener('keydown', e => {
  useDev('kbd'); const code = S.keys[e.code] || e.code, root = padUI();
  if (bindOn) { e.preventDefault(); keyBind(e.code); return; }
  if (/INPUT|TEXTAREA/.test(e.target.tagName) && !['Escape', 'Enter', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (root && !photo) { if (menuKey(root, e.code, e.repeat)) { e.preventDefault(); return; } }
  if (!e.repeat) onKey(code);
  input.keys.add(code);
});
addEventListener('keyup', e => { input.keys.delete(S.keys[e.code] || e.code); input.keys.delete(e.code); });
addEventListener('blur', () => input.keys.clear());
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); useDev('touch'); input.touch[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
  const off = e => { input.touch[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
}

{ // the slider: as gentle as a stick
  const el = $('tS'), nub = el.firstElementChild, mv = e => { const r = el.getBoundingClientRect(); let v = clamp((e.clientX - r.left - r.width / 2) / (r.width * 0.34), -1, 1); if (S.tc.left) v = v; input.touch.slide = -Math.sign(v) * Math.pow(Math.abs(v), 1.3) || 0; nub.style.transform = `translateX(${v * r.width * 0.33}px)`; };
  el.addEventListener('pointerdown', e => { e.preventDefault(); useDev('touch'); try { el.setPointerCapture(e.pointerId); } catch (x) {} mv(e); }); el.addEventListener('pointermove', e => { if (e.buttons) mv(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { input.touch.slide = 0; nub.style.transform = ''; });
}
// ---------------- who holds what: the prompts follow the last thing that was touched ----------------
const PADMAP = { gas: 7, brake: 6, hb: 1, up: 0, down: 2, view: 3, next: 12, prev: 13, first: 14, lights: 5, wipe: 4, back: 11, reset: 10, pause: 9, hud: 8, mode: 15 };
const PADNAMES = { gas: 'Throttle', brake: 'Brake, reverse', hb: 'Handbrake', up: 'Shift up', down: 'Shift down', view: 'Change view, fit the spare', next: 'Next view', prev: 'Previous view', first: 'First view', lights: 'Headlights', wipe: 'Wipers', back: 'Look back', reset: 'Reset to the road', pause: 'Pause', hud: 'Show or hide the readouts', mode: '2D or 3D' };
const padMap = () => ({ ...PADMAP, ...S.pad.map });
let dev = isTouch ? 'touch' : 'mouse', padId = '';
function useDev(d) { if (d === dev) return; dev = d; document.body.classList.toggle('touch', d === 'touch'); const driving = ['race', 'countdown', 'finished'].includes(state); $('touch').hidden = !(d === 'touch' && driving && !$('hud').hidden); if (d !== 'mouse' && d !== 'touch' && padUI() && !padFocus) padSetFocus(padStart(padUI())); }
addEventListener('pointerdown', e => useDev(e.pointerType === 'mouse' ? 'mouse' : 'touch'), true); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) useDev('mouse'); });
document.body.classList.toggle('touch', dev === 'touch');
const brand = () => S.pad.glyph !== 'auto' ? S.pad.glyph : /054c|dualsense|dualshock|playstation|wireless controller/i.test(padId) ? 'ps' : /057e|nintendo|joy-con|pro controller/i.test(padId) ? 'nin' : 'xbox';
const SHAPE = { 0: '<path d="M2 2L13 13M13 2L2 13"/>', 1: '<circle cx="7.5" cy="7.5" r="5.8"/>', 2: '<path d="M2.2 2.2H12.8V12.8H2.2Z"/>', 3: '<path d="M7.5 1.8L13.6 12.6H1.4Z"/>' }, ARR = { 12: 'M7.5 2L13 9H2Z', 13: 'M7.5 13L2 6H13Z', 14: 'M2 7.5L9 2V13Z', 15: 'M13 7.5L6 13V2Z' };
const NAMES = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps: ['', '', '', '', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS'] };
function glyph(i) { const b = brand(); if (ARR[i]) return `<i><svg viewBox="0 0 15 15" style="fill:currentColor;stroke:none"><path d="${ARR[i]}"/></svg></i>`; if (i < 4) return `<i class="o">${b === 'ps' ? `<svg viewBox="0 0 15 15">${SHAPE[i]}</svg>` : NAMES[b][i]}</i>`; return `<i>${NAMES[b][i] || i}</i>`; }
const capOf = c => { const k = Object.keys(S.keys).find(x => S.keys[x] === c) || c; return k.replace(/^Key|^Digit/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('Escape', 'Esc').replace('ShiftLeft', 'Shift').replace('BracketLeft', '[').replace('BracketRight', ']'); }, cap = c => `<i>${capOf(c)}</i>`;
let promptKey = '';
function prompts() {
  const r = photo ? 'photo' : padUI()?.id || (state === 'replay' ? 'replay' : ''), k = [r, dev, brand(), pauseSet, champTab(), $('menu').hidden].join(); if (k === promptKey) return; promptKey = k; const P = dev === 'pad', row = (a, t) => `<span>${a}${t}</span>`; let h = '';
  if (dev === 'touch' || r === 'title' || !r) h = '';
  else if (r === 'photo') h = P ? row(glyph(2), 'Free camera') + row(glyph(3), 'Reset') + row(glyph(1), 'Back') : row(cap('Escape'), 'Back');
  else if (r === 'replay') h = P ? row(glyph(0), 'Pause') + row(glyph(6) + glyph(7), 'Rewind, forward') + row(glyph(1), 'Done') : row(cap('Escape'), 'Done');
  else { h = row(P ? glyph(0) : cap('Enter'), 'Select') + (r === 'menu' ? row(P ? glyph(4) + glyph(5) : cap('KeyQ') + cap('KeyE'), 'Pages') + row(P ? glyph(9) : cap('KeyF').replace('>F<', '>G<'), champTab() ? 'Drive' : 'Start') : row(P ? glyph(1) : cap('Escape'), r === 'pause' && !pauseSet ? 'Resume' : 'Back')); if (dev === 'mouse') h = ''; }
  $('prompts').innerHTML = h;
}
setInterval(prompts, 120);
function rumble(k, ms = 120) { if (!S.pad.rumble || dev !== 'pad') return; try { const p = [...navigator.getGamepads()].find(x => x && x.connected); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(k, 0, 1) * S.pad.rumble, weakMagnitude: clamp(k * 0.7, 0, 1) * S.pad.rumble }); } catch (e) { /* no motors */ } }
addEventListener('gamepaddisconnected', () => { if (dev !== 'pad') return; useDev(isTouch ? 'touch' : 'kbd'); if (['race', 'countdown'].includes(state) && !paused) { setPaused(true); $('pauseSub').textContent = 'The controller is gone. Plug it back in, or carry on with the keyboard.'; } });

// ---------------- moving round the menus: controller, arrow keys and mouse share one focus ----------------
let padSeen = false, padFocus = null;
const padNav = { dir: null, t: 0 };
function padUI() {
  for (const id of ['ask', 'bind', 'credits', 'sheet', 'title', 'results', 'pause']) if (!$(id).hidden) return $(id);
  if (state === 'menu' && !$('menu').hidden) return $('menu');
  return null;
}
function padItems(root) { return [...root.querySelectorAll('button, input, textarea')].filter(b => !b.disabled && b.offsetParent !== null && b.getClientRects().length); }
function padSetFocus(el, quiet) {
  if (padFocus && padFocus !== el) padFocus.classList.remove('padf');
  padFocus = el; if (!el) return;
  el.classList.add('padf'); if (!quiet) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } note(el);
}
const byPlace = (a, b) => { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (r.top - q.top) || (r.left - q.left); };
function padTop(box) { const pane = box.querySelector('.pane:not([hidden])') || box; for (const p of pane.querySelectorAll('.page')) p.scrollTop = 0; const on = pane.querySelector('.loc.on, .car.on, .set'); return on && on.offsetParent ? on : padItems(pane).filter(b => !b.closest('#tabs, #setTabs')).sort(byPlace)[0] || null; }
function padStart(root) { if (root.id === 'menu') return padTop($('menu')) || $('goBtn'); if (root.id === 'pause' && pauseSet) return padTop($('pSet')) || $('pSetBack'); return root.querySelector('.go') || padItems(root).sort(byPlace)[0]; }
function padMove(root, dx, dy) {
  const items = padItems(root);
  if (!padFocus || !root.contains(padFocus) || padFocus.offsetParent === null) { padSetFocus(padStart(root)); return; }
  if (dx && padFocus.classList.contains('set') && !padFocus.classList.contains('act')) { change(padFocus, dx); return; }
  const a = padFocus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = Infinity;
  for (const b of items) {
    if (b === padFocus) continue;
    const r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2, gapA = dx ? (dx > 0 ? r.left - a.right : a.left - r.right) : (dy > 0 ? r.top - a.bottom : a.top - r.bottom);
    if (gapA < -6) continue; const over = dx ? Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) : Math.min(a.right, r.right) - Math.max(a.left, r.left), across = over > 2 ? 0 : dx ? Math.abs(by - ay) : Math.abs(bx - ax);
    const sc = Math.max(0, gapA) + across * 2.6 + (dx ? Math.abs(by - ay) : Math.abs(bx - ax)) * 0.15 + (b.closest('.page') === padFocus.closest('.page') ? 0 : 60);
    if (sc < bs) { bs = sc; best = b; }
  }
  if (best) padSetFocus(best);
}
function padTab(d) {
  if (pauseSet || (!$('tab-opts').hidden && $('menu').contains($('tab-opts')) && padFocus && padFocus.closest('#setList, #setTabs'))) { const T = [...$('setTabs').children], i = T.findIndex(t => t.classList.contains('on')), n = i + d; if (pauseSet || (n >= 0 && n < T.length)) { T[(n + T.length) % T.length].click(); padSetFocus($('setList').querySelector('.set')); return; } }
  const tabs = [...$('tabs').children], i = tabs.findIndex(t => t.classList.contains('on')), t = tabs[(i + d + tabs.length) % tabs.length]; t.click();
  padSetFocus(padTop($('tab-' + t.dataset.tab)) || t);
}
function padPress(el) {
  if (el.tagName !== 'BUTTON') { if (el.id === 'seed' && dev === 'pad') keypad(); else el.focus(); return; }
  const parent = el.parentElement, data = { ...el.dataset }, keys = Object.keys(data), id = el.id;
  el.click();
  if (!document.contains(el) && parent && keys.length) { // the list was redrawn: find the same choice again
    const again = [...(document.contains(parent) ? parent : document).querySelectorAll('button')].find(b => keys.every(k => b.dataset[k] === data[k]));
    if (again) padSetFocus(again);
  }
}
function goBack(root) {
  if (root.id === 'ask') $('askN').click(); else if (root.id === 'credits') closeCredits(); else if (root.id === 'sheet') closeSheet(); else if (root.id === 'pause') { if (pauseSet) pauseSettings(false); else { padSetFocus(null); setPaused(false); } }
  else if (root.id === 'results') { padSetFocus(null); $('rMenu').click(); } else if (root.id === 'menu') padSetFocus([...$('tabs').children].find(t => t.classList.contains('on')));
}
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
function menuKey(root, code, again) {
  if (root.id === 'title') { if (!again) titleGo(); return true; }
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
  if (DIRS[code]) { if (typing) { if (DIRS[code][0]) return false; document.activeElement.blur(); } padMove(root, ...DIRS[code]); return true; }
  if (again) return code === 'Enter' || code === 'Space';
  if (code === 'Enter' || (code === 'Space' && !typing)) { if (typing) { document.activeElement.blur(); return true; } if (padFocus && root.contains(padFocus) && padFocus.offsetParent) padPress(padFocus); else padSetFocus(padStart(root)); return true; }
  if (code === 'Escape' || (code === 'Backspace' && !typing)) { if (typing) document.activeElement.blur(); goBack(root); return true; }
  if (root.id === 'menu' && !typing) { if (code === 'KeyQ') { padTab(-1); return true; } if (code === 'KeyE') { padTab(1); return true; } if (code === 'KeyG' && !building) { padSetFocus(null); $('goBtn').click(); return true; } if (code === 'KeyT') return false; }
  if (root.id === 'pause' && pauseSet && (code === 'KeyQ' || code === 'KeyE')) { padTab(code === 'KeyQ' ? -1 : 1); return true; }
  return root.id !== 'menu' && root.id !== 'pause';
}
function padMenu(p, root, pressed, dt) {
  if (root.id === 'title') { if (p.buttons.some((b, i) => pressed(i))) titleGo(); return; }
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0; let dir = null;
  if (p.buttons[12]?.pressed || ay < -0.55) dir = 'u'; else if (p.buttons[13]?.pressed || ay > 0.55) dir = 'd';
  else if (p.buttons[14]?.pressed || ax < -0.55) dir = 'l'; else if (p.buttons[15]?.pressed || ax > 0.55) dir = 'r';
  const go = d => padMove(root, d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? -1 : d === 'd' ? 1 : 0);
  if (dir !== padNav.dir) { padNav.dir = dir; padNav.t = 0.36; if (dir) go(dir); } else if (dir) { padNav.t -= dt; if (padNav.t <= 0) { padNav.t = 0.1; go(dir); } }
  const ry = p.axes[3] || 0; if (Math.abs(ry) > 0.2) { const pane = padFocus?.closest('.page') || root.querySelector('.page, .card'); if (pane) pane.scrollTop += ry * dt * 1100; }
  const fresh = !padFocus || !root.contains(padFocus) || padFocus.offsetParent === null;
  if (fresh && (pressed(0) || pressed(1))) { padSetFocus(padStart(root)); return; } // the first press only shows where you are
  if (pressed(0) && !fresh) { padPress(padFocus); return; }
  if (pressed(1)) { goBack(root); return; }
  if (root.id === 'menu') { if (pressed(4)) padTab(-1); if (pressed(5)) padTab(1); if (pressed(9) && !building) { padSetFocus(null); $('goBtn').click(); } if (pressed(3)) $('randBtn').click(); }
  else if (root.id === 'pause') { if (pauseSet) { if (pressed(4)) padTab(-1); if (pressed(5)) padTab(1); } if (pressed(9)) { padSetFocus(null); setPaused(false); } }
  else if (root.id === 'results' && pressed(9)) { padSetFocus(null); (champLast ? $('rNext') : $('rRetry')).click(); }
}
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest && e.target.closest('button'); if (b && b !== padFocus && padUI()?.contains(b)) padSetFocus(b, true); });

// ---------------- questions, the controller page, the number pad ----------------
let askYes = null, askNo = null;
function ask(title, text, yes, no, go, o = {}) { $('askT').textContent = title; $('askP').textContent = text; $('askY').textContent = yes; $('askN').textContent = no; $('askN').hidden = !no; $('askX').hidden = o.text == null; $('askX').value = o.text || ''; askYes = go; askNo = o.no; $('ask').hidden = false; const back = padFocus; ask.back = back; padSetFocus(o.safe === false ? $('askY') : $('askN')); if (o.text) { $('askX').select(); } }
const askEnd = f => { $('ask').hidden = true; const v = $('askX').value; padSetFocus(ask.back && document.contains(ask.back) ? ask.back : null); f && f(v); };
$('askY').onclick = () => { const f = askYes; if (f && f.keep) { f($('askX').value); return; } askEnd(f); }; $('askN').onclick = () => askEnd(askNo);
let bindOn = false, bindWhat = null, bindKind = 'pad', bindIdle = null;
const KEYNAMES = { KeyW: 'Throttle', KeyS: 'Brake, reverse', KeyA: 'Steer left', KeyD: 'Steer right', Space: 'Handbrake', KeyE: 'Shift up', KeyQ: 'Shift down', KeyV: 'Next view', Digit0: 'First view', KeyB: 'Look back', KeyR: 'Reset to the road (+5 s)', KeyL: 'Headlights', KeyI: 'Wipers', KeyJ: 'Change a tyre (stopped)', KeyK: 'Cutaway', KeyT: '2D or 3D', KeyH: 'Show or hide the readouts', KeyF: 'Frame rate', KeyG: 'Fire (a vehicle with a weapon)', BracketLeft: 'Previous film look', BracketRight: 'Next film look', KeyP: 'Pause' };
function bindDraw() {
  const P = bindKind === 'pad', M = padMap(); $('bindT').textContent = P ? 'Controller' : 'Keys'; $('bindP').textContent = bindWhat ? (P ? 'Press the button for: ' + PADNAMES[bindWhat] : 'Press the key for: ' + KEYNAMES[bindWhat]) : P ? (padId ? padId.slice(0, 70) : 'Press any button on the controller.') : 'Pick an action, then press its new key. Two keys change places.';
  $('bindBody').innerHTML = (P ? '<div class="test" id="padTest"></div>' : '') + Object.entries(P ? PADNAMES : KEYNAMES).map(([k, n]) => `<button class="set${bindWhat === k ? ' on' : ''}" data-b="${k}"><span class="sn">${n}</span><span class="sv" style="display:block">${bindWhat === k ? '…' : P ? glyph(M[k]) : cap(k)}</span></button>`).join('');
}
function openBind(kind) { bindKind = kind; bindWhat = null; $('bind').hidden = false; bindDraw(); padSetFocus($('bindBody').querySelector('.set')); clearInterval(bindIdle); bindIdle = setInterval(padShow, 50); }
function padShow() { const el = $('padTest'); if (!el) return; const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(x => x && x.connected); if (!p) { el.textContent = 'No controller is answering yet. Press any button on it.'; return; } const st = (x, y) => `<span class="stick"><i style="transform:translate(${x * 26}px,${y * 26}px)"></i></span>`; el.innerHTML = st(p.axes[0] || 0, p.axes[1] || 0) + st(p.axes[2] || 0, p.axes[3] || 0) + p.buttons.map((b, i) => `<span class="${b.pressed || b.value > 0.1 ? 'dn' : ''}">${i < 16 ? glyph(i).replace(/<\/?i[^>]*>/g, '') : i}${b.value > 0.02 && b.value < 0.98 ? ' ' + Math.round(b.value * 100) : ''}</span>`).join(''); }
$('bindBody').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n != null) { padKey(b.dataset.n); return; } setTimeout(() => { bindWhat = b.dataset.b; bindOn = true; bindDraw(); }, 0); });
function padBind(p, pressed) { if (bindKind !== 'pad' || !bindWhat) return; const i = p.buttons.findIndex((b, k) => pressed(k)); if (i < 0) return; const M = padMap(), other = Object.keys(M).find(k => M[k] === i && k !== bindWhat); if (other) S.pad.map[other] = M[bindWhat]; S.pad.map[bindWhat] = i; endBind(); }
function keyBind(code) { const k = bindWhat; if (code === 'Escape') return endBind(); if (bindKind !== 'key') return; /* the key pressed now does what k does; the old key takes over what this one did */ const was = Object.keys(S.keys).find(x => S.keys[x] === k) || k, did = S.keys[code] || code; if (code !== was) { S.keys[code] = k; S.keys[was] = did; for (const x of Object.keys(S.keys)) if (S.keys[x] === x) delete S.keys[x]; } endBind(); }
function endBind() { const k = bindWhat; bindWhat = null; bindOn = false; saveSettings(); bindDraw(); padSetFocus($('bindBody').querySelector(`[data-b="${k}"]`)); }
$('bindDone').onclick = () => { if (bindKind === 'num') { S.seed = clamp(parseInt(num || '0', 10) || 0, 0, 999999999); saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); } $('bind').hidden = true; $('bindReset').hidden = false; clearInterval(bindIdle); bindWhat = null; bindOn = false; padSetFocus(padStart(padUI() || $('menu'))); promptKey = ''; };
$('bindReset').onclick = () => { if (bindKind === 'pad') S.pad.map = {}; else S.keys = {}; saveSettings(); bindDraw(); };
let num = ''; function keypad() { bindKind = 'num'; num = ''; $('bind').hidden = false; $('bindT').textContent = 'Stage code'; $('bindP').textContent = '–'; $('bindReset').hidden = true; $('bindBody').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button class="ghostbtn" data-n="${n}">${n}</button>`).join('') + '<button class="ghostbtn" data-n="x">Delete</button>'; padSetFocus($('bindBody').querySelector('button')); }
function padKey(n) { num = n === 'x' ? num.slice(0, -1) : (num + n).slice(0, 9); $('bindP').textContent = num || '–'; }
function closeCredits() { $('credits').hidden = true; padSetFocus(credits.back && document.contains(credits.back) ? credits.back : null); }
function credits(html) { credits.back = padFocus; $('crBody').innerHTML = html + '<div class="btns"><button class="go">Back</button></div>'; $('credits').hidden = false; $('crBody').scrollTop = 0; $('crBody').querySelector('.go').onclick = closeCredits; padSetFocus($('crBody').querySelector('.go'), true); }

// ---------------- camera rig ----------------
// ---------------- camera rig: 324 views from cameras.js ----------------
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _o = new THREE.Vector3(), _upY = new THREE.Vector3(0, 1, 0);
const rig = {
  pos: new THREE.Vector3(), yaw: 0, shake: 0, init: false, orbit: 0, mountQ: new Map(), trk: null,
  update(dt, idx) {
    const spec = CAMS[idx] || CAMS[0];
    const p = veh.pos, q = veh.q, vv = veh.vel;
    const fw = _v1.set(0, 0, 1).applyQuaternion(q);
    const yawCar = Math.atan2(fw.x, fw.z), sp = Math.hypot(vv.x, vv.z);
    const yawVel = sp > 3 ? Math.atan2(vv.x, vv.z) : yawCar;
    const target = yawCar + wrapAngle(yawVel - yawCar) * (spec.follow ?? 0.38) * clamp(sp / 12, 0, 1);
    if (!this.init) this.yaw = target;
    this.yaw += wrapAngle(target - this.yaw) * Math.min(1, dt * 5);
    const sh = this.shake * S.acc.shake / 100; this.shake *= Math.exp(-dt * 6);
    const n = performance.now() / 1000;
    const jx = (Math.sin(n * 37) + Math.sin(n * 53)) * 0.5 * sh, jy = (Math.sin(n * 41) + Math.sin(n * 29)) * 0.5 * sh;
    const rush = clamp(sp / 55, 0, 1), turnR = clamp((this.turn = (this.turn || 0) + ((veh.ang ? veh.ang.y : 0) - (this.turn || 0)) * Math.min(1, dt * 4)), -1.2, 1.2);
    const push = this.push = (this.push || 0) + (clamp(((sp - (this.lastSp ?? sp)) / Math.max(dt, 1e-3)) / 12, -1, 1) - (this.push || 0)) * Math.min(1, dt * 2.5); this.lastSp = sp;
    let fov = 58 + Math.pow(rush, 0.8) * 20;
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    const sk = Math.max(1, veh.dims.L / 4.2); // big vehicles: pull the outside cameras back and up
    const follow = (want, k, ky = k * 0.5) => {
      if (!this.init) this.pos.copy(want);
      const a = 1 - Math.exp(-dt * k), b = 1 - Math.exp(-dt * ky);
      this.pos.x += (want.x - this.pos.x) * a; this.pos.z += (want.z - this.pos.z) * a; this.pos.y += (want.y - this.pos.y) * b;
      const g = world.height(this.pos.x, this.pos.z) + 0.45; if (this.pos.y < g) this.pos.y = g;
      camera.position.copy(this.pos);
    };
    switch (spec.t) {
      case 'chase': {
        // the camera drops back under power and closes up on the brakes, looks into the bend, leans with it, and trembles with the road
        const D = spec.d * (1 + push * 0.07 + rush * 0.05), rough = rush * (world.loc && world.loc.surface === 'tarmac' ? 0.35 : 1);
        follow(_v2.set(p.x - dx * D * sk - dz * (spec.side || 0) * sk, p.y + spec.h * sk, p.z - dz * D * sk + dx * (spec.side || 0) * sk), spec.k);
        camera.position.x += jx * 0.05; camera.position.y += jy * 0.05;
        camera.position.y += Math.sin(n * 61) * Math.sin(n * 23) * rough * 0.014 * S.acc.shake / 100; { const side = turnR * rush * 2.4; camera.lookAt(p.x + dx * 3 * sk + dz * side, p.y + 0.85 * sk * Math.min(1, spec.h / 1.5), p.z + dz * 3 * sk - dx * side); } camera.rotateZ(-turnR * rush * 0.05);
        if (spec.fov) fov = spec.fov + clamp(sp / 55, 0, 1) * 6;
        break;
      }
      case 'orbit': {
        const yw = this.yaw + spec.yaw;
        follow(_v2.set(p.x - Math.sin(yw) * spec.d * sk, p.y + spec.h * sk, p.z - Math.cos(yw) * spec.d * sk), 9);
        camera.lookAt(p.x, p.y + (spec.lookH ?? 0.35), p.z); fov = spec.fov || 52;
        break;
      }
      case 'heli': {
        const rx = -dz, rz = dx; // right of travel
        follow(_v2.set(p.x - dx * spec.back + rx * spec.side, p.y + spec.h, p.z - dz * spec.back + rz * spec.side), 2.5, 1.5);
        camera.lookAt(p.x, p.y, p.z); fov = spec.fov || 45;
        break;
      }
      case 'drone':
        if (drone) { fov = drone.view(camera, { x: p.x, y: p.y, z: p.z, yaw: yawCar }); break; }
        follow(_v2.set(p.x - dx * 10, p.y + 6, p.z - dz * 10), 3); camera.lookAt(p.x, p.y, p.z); fov = 50;
        break;
      case 'top':
        follow(_v2.set(p.x, p.y + spec.h, p.z), 6, 6);
        camera.up.set(dx, 0, dz); camera.lookAt(p.x + dx * 0.01, p.y, p.z + dz * 0.01); camera.up.set(0, 1, 0);
        fov = 50;
        break;
      case 'track': {
        const s = world.along(p.x, p.z, carIdx), k = Math.floor((s + spec.spacing * 0.3) / spec.spacing);
        if (!this.trk || this.trk.k !== k || this.trk.spacing !== spec.spacing) {
          const cs = clamp(k * spec.spacing + spec.spacing * 0.4, 0, world.S[world.n - 1]), i = clamp(Math.round(cs / 2), 0, world.n - 1);
          const sideS = k % 2 ? 1 : -1, h = world.HD[i], lat = sideS * (world.hw + 2.6 + (k % 3) * 1.2); // inside the tree line
          const x = world.X[i] - Math.cos(h) * lat, z = world.Z[i] + Math.sin(h) * lat;
          this.trk = { k, spacing: spec.spacing, pos: new THREE.Vector3(x, world.height(x, z) + 1.5 + (k % 4) * 0.9, z) };
        }
        camera.position.copy(this.trk.pos); camera.lookAt(p.x, p.y + 0.3, p.z);
        fov = clamp(2 * Math.atan(spec.zoom / camera.position.distanceTo(p)) * 180 / Math.PI, 6, 60);
        break;
      }
      case 'kit': { // the other games' views (kit/views.js)
        const D = veh.dims, s = { x: p.x, y: p.y - D.cogH, z: p.z, yaw: yawCar, v: sp, L: D.L, W: D.W, H: D.H }, ground = (x, z) => world.height(x, z), road = (m, lat) => { const at = clamp(world.along(p.x, p.z, carIdx) / 2 + m / 2, 1, world.n - 3), i = Math.floor(at), u = at - i, h = world.HD[i], x = lerp(world.X[i], world.X[i + 1], u) - Math.cos(h) * (lat || 0), z = lerp(world.Z[i], world.Z[i + 1], u) + Math.sin(h) * (lat || 0); return [x, world.surfaceY(x, z, i), z]; };
        fov = spec.film ? filmView(spec.film, camera, s, this.init ? dt : 1, ground, road) : window.RallyKit.flyView(spec.v, camera, s, this.init ? dt : 1, ground, road); camera.up.set(0, 1, 0); this.pos.copy(camera.position);
        this.init = true; this.setFov(fov); return;
      }
      default: { // onboard mounts, rigid to the body
        let mq = this.mountQ.get(spec);
        if (!mq) {
          _m1.lookAt(_o.set(0, 0, 0), _v2.set(spec.look[0], spec.look[1], spec.look[2]), _upY); // camera looks along +look
          mq = new THREE.Quaternion().setFromRotationMatrix(_m1); this.mountQ.set(spec, mq);
        }
        const off = spec.p(veh.dims);
        camera.position.set(off[0], off[1], off[2]).applyQuaternion(q).add(p);
        camera.quaternion.copy(q).multiply(mq);
        camera.rotateX(jy * 0.004); camera.rotateZ(jx * 0.004);
        fov = (spec.fov || 64) + clamp(sp / 55, 0, 1) * 8;
      }
    }
    this.init = true;
    this.setFov(lerp(camera.fov, fov, Math.min(1, dt * 3)));
  },
  setFov(f) { if (Math.abs(f - camera.fov) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); updatePointScale(); } },
};

// ---------------- game state ----------------
let testLook = null; // test hook: point the camera along a direction
let state = 'boot', booted = false, paused = false, photo = false, hudOff = false;
let oobT = 0, flyT = 0, lastFly = '', race = null, rec = [], recT = 0, ghost = null, replay = null, cdT = 0, noteIdx = 0, finT = 0, flipT = 0, lastBeep = 0;
const DT = 1 / 240;
let acc = 0, clockT = 0;
// render interpolation: physics runs at a fixed 240 Hz, the screen at whatever the display does (60, 120, 144...).
// Each frame shows the car where it is between the last two physics steps, so it moves the same distance every
// frame instead of 3 steps one frame and 5 the next. The physics state is put back before the next steps.
const ip = { prevP: new THREE.Vector3(), prevQ: new THREE.Quaternion(), physP: new THREE.Vector3(), physQ: new THREE.Quaternion(), shownP: new THREE.Vector3(), shownQ: new THREE.Quaternion(), on: false };
function restorePhysics() {
  if (!ip.on || !veh) return; ip.on = false;
  if (veh.pos.equals(ip.shownP) && veh.q.equals(ip.shownQ)) { veh.pos.copy(ip.physP); veh.q.copy(ip.physQ); } // unless something placed the car meanwhile
}
function showInterpolated() {
  const a = acc / DT;
  if (ip.disabled || ip.prevP.distanceToSquared(veh.pos) > 25) return; // a reset or teleport: show where it is now
  ip.physP.copy(veh.pos); ip.physQ.copy(veh.q);
  veh.pos.lerpVectors(ip.prevP, ip.physP, a); veh.q.slerpQuaternions(ip.prevQ, ip.physQ, a);
  ip.shownP.copy(veh.pos); ip.shownQ.copy(veh.q); ip.on = true;
}
const fmt = t => { if (t == null || !isFinite(t)) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
const fmtD = d => (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2);

function showMsg(html, ms = 1200) { const el = $('hMsg'); el.innerHTML = html; clearTimeout(showMsg.t); if (ms) showMsg.t = setTimeout(() => { el.innerHTML = ''; }, ms); }

function bestFor(key) { return store.get('best.' + key, null); }
function saveBest(key, data) {
  const list = store.get('ghostKeys', []).filter(k => k !== key); list.push(key);
  while (list.length > 14) { const old = list.shift(); try { localStorage.removeItem('apexrallyxbeta.best.' + old); } catch (e) {} }
  if (!store.set('best.' + key, data)) { data.g = null; store.set('best.' + key, data); }
  store.set('ghostKeys', list);
}

// ---- rivals: a field of eleven on every stage, and the championship they are fought over in (rivals.js)
let field = null, posT = 0, champ = null, champLast = null, prevPick = null;
const medal = (p) => p === 1 ? 'gold' : p === 2 ? 'silver' : p === 3 ? 'bronze' : '';
const board = (rows, val) => `<table class="board">${rows.map(r => `<tr class="${r.id === 'me' ? 'me' : ''}"><td class="p ${medal(r.p)}">${r.p}</td><td>${r.name}</td><td class="nat">${r.nat || ''}</td><td class="v">${val(r)}</td></tr>`).join('')}</table>`;
const timeBoard = (rows) => board(rows, r => r.p === 1 ? fmt(r.t) : '+' + (r.t - rows[0].t).toFixed(2));
const stageRows = (t) => order([...field.list.map(d => ({ id: d.id, name: d.name, nat: d.nat, t: d.time })), { id: 'me', name: 'You', nat: '', t }]);
function renderChamp() {
  const sv = store.get('season', null), C = $('champBody'); if (!C) return;
  const seg = (id, val, opts) => `<div class="chips" id="${id}">${opts.map(([v, l]) => `<button class="chip${v === val ? ' on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  if (!sv) { S.season = CUPS[S.season] ? S.season : 'sprint'; C.innerHTML = `<div class="lbl">Length</div>${seg('chLen', S.season, Object.entries(CUPS).map(([k, v]) => [k, `${v.name} · ${v.note}`]))}<div class="lbl">Rivals</div>${seg('chLvl', LEVELS[S.level] ? S.level : 'club', Object.entries(LEVELS).map(([k, v]) => [k, v.name]))}<div class="lbl">Your car</div><p class="hint"><b>${esc(CARS[S.car].name)}</b> (${esc(CLASSES[CARS[S.car].cls].name)}). Pick another under Car first; you keep it all season and your rivals drive the same class.</p><p class="hint">Times add up over each rally. The ten quickest score 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1 points. Your place is saved after every stage.</p>`; return; }
  const nx = !sv.done && stageOf(sv), pt = pointsTable(sv);
  C.innerHTML = `<div class="lbl">${sv.done ? 'Final standings' : 'Rounds'}</div><ol class="rounds">${sv.rounds.map((r, i) => { const l = LOCATIONS.find(x => x.id === r.loc), done = sv.results[i]; return `<li class="${i === sv.round && !sv.done ? 'now' : ''}"><b>${esc(l.name)}</b><span>${done ? 'P' + done.p : i === sv.round ? `Stage ${sv.stage + 1} of ${r.n} next` : ''}</span></li>`; }).join('')}</ol>${Object.keys(sv.rally).length ? `<div class="lbl">This rally so far</div>${timeBoard(rallyTable(sv))}` : ''}<div class="lbl">Championship</div>${board(pt, r => r.pts + ' pts')}<div class="chips" style="margin-top:12px"><button class="chip" id="chDrop">${sv.done ? 'Start a new season' : 'Abandon this season'}</button></div>`;
}
const champTab = () => $('tabs').querySelector('[data-tab="champ"]').classList.contains('on');
function goLabel() { const sv = store.get('season', null); $('goBtn').textContent = !champTab() ? 'Start stage' : !sv ? 'Start season' : sv.done ? 'New season' : 'Drive ' + LOCATIONS.find(x => x.id === sv.rounds[sv.round].loc).name; }
async function champGo() {
  let sv = store.get('season', null);
  if (sv && sv.done) { store.set('season', null); renderChamp(); goLabel(); return; }
  if (!sv) { sv = newSeason(S.season || 'sprint', LEVELS[S.level] ? S.level : 'club', S.car); store.set('season', sv); }
  const st = stageOf(sv); if (!prevPick) prevPick = { loc: S.loc, stage: S.stage, seed: S.seed, time: S.time, car: S.car };
  champ = sv; const prev = S.loc; S.loc = LOCATIONS.findIndex(l => l.id === st.loc); useReal(prev); if (LOCATIONS[S.loc].kit) S.county = 0; S.stage = st.stage % LOCATIONS[S.loc].stages.length; S.seed = null; S.time = st.tod;
  $('results').hidden = true; $('menu').hidden = true;
  if (S.car !== sv.car && CARS[sv.car]) { S.car = sv.car; await spawnCar(); }
  await loadStage(); while (building) await new Promise(r => setTimeout(r, 60));
  startRace();
}
function leaveChamp() { champ = null; champLast = null; if (!prevPick) return; const c = S.car, p = prevPick; prevPick = null; Object.assign(S, p); saveSettings(); if (c !== S.car) spawnCar(); useReal(-1); scheduleLoad(); }

function startRace() {
  mud.level = 0; mud.shown = -1; mudTick(0);
  audio.init(); audio.setMuted(!S.sound); audio.voice = S.voice; audio.setEngine(carCls.sound, carCls);
  $('menu').hidden = true; $('results').hidden = true; $('pause').hidden = true; $('replayBar').hidden = true;
  $('title').hidden = true; $('hud').hidden = false; $('touch').hidden = dev !== 'touch'; padSetFocus(null); promptKey = '';
  camera.clearViewOffset();
  skids.clear(); particles.clear();
  placeAtStart();
  race = { t: 0, pen: 0, splits: [], top: 0, s: world.startS - 10, resets: 0 };
  rec = []; recT = 0; noteIdx = 0; finT = 0; flipT = 0;
  field = null; $('hPos').hidden = true; posT = 0; clearDuty(); club.fit(veh, CARS[S.car].name, stageKinds());
  const stock = classFor(CARS[S.car], CLASSES); // rivals and par go by the vehicle as it left the factory
  if (S.level !== 'off' || champ) try { const par = parTimes(world, stock, CARS[S.car], (wxNow().grip || 1) * (world.loc.wet || (wxNow().rain || 0) > 0.2 ? 0.95 : 1)); field = makeField(par, world, champ ? champ.level : S.level, stageSeed() + (champ ? champ.seed : 0)); race.par = par.total; $('hPos').hidden = false; $('hPos').textContent = ''; } catch (e) { console.warn('rivals', e); }
  const b = bestFor(stageKey());
  ghost = b && b.g ? b : null;
  if (ghost) {
    if (ghostDefIdx !== ghost.car || !ghostMesh) {
      if (ghostMesh) { scene.remove(ghostMesh.root); disposeObj(ghostMesh.root); }
      { const gd = CARS[ghost.car] || CARS[0], gopt = { ghost: true, fwdBias: classModel(classFor(gd, CLASSES).key).fwdBias }, ok = isModelCar(gd) && modelReady(gd);
        ghostMesh = ok ? buildModelCar(gd, gopt) : isKitCar(gd) ? buildKitCar(gd, gopt) : isMoreCar(gd) ? buildMoreCar(gd, gopt) : buildCar(gd, gopt); ghostDefIdx = isModelCar(gd) && !ok ? -1 : ghost.car; if (isModelCar(gd) && !ok) loadModel(gd).catch(() => {}); }
      scene.add(ghostMesh.root);
    }
    ghostMesh.root.visible = true;
  } else if (ghostMesh) ghostMesh.root.visible = false;
  $('hGhost').style.display = ghost ? 'block' : 'none';
  $('hStage').textContent = `${fullStage()}`;
  $('hDelta').textContent = ''; $('hNotes').innerHTML = ''; lastNotesKey = '';
  for (const u of $('hProg').querySelectorAll('u')) u.remove();
  for (const s of world.splits) { const u = document.createElement('u'); u.style.left = ((s - world.startS) / (world.finishS - world.startS) * 100) + '%'; $('hProg').appendChild(u); }
  $('hHint').innerHTML = dev === 'touch' ? '' : dev === 'pad' ? 'B handbrake · Y camera · RB lights · Left stick click: reset · Menu pause' : `${capOf('Space')} handbrake · ${capOf('KeyV')} camera · ${capOf('Digit0')} first view · ${capOf('BracketLeft')} ${capOf('BracketRight')} style · ${capOf('KeyT')} 2D / 3D · ${capOf('KeyR')} reset · Esc pause`; $('hHint').classList.remove('gone'); $('hHint').style.display = $('hHint').innerHTML ? '' : 'none'; clearTimeout(startRace.h); startRace.h = setTimeout(() => $('hHint').classList.add('gone'), 14000);
  setUpDuty();
  rig.init = false; flat.reset(); state = 'countdown'; unfold(world); cdT = 3.6; lastBeep = 4;
  // the first time a stage is driven, a camera flies down the opening stretch towards the start before the countdown
  flyT = 0; if (!isFlat() && lastFly !== stageKey()) { lastFly = stageKey(); flyT = 4.2; cdT += flyT; } paused = false;
  if (world.notes[0]) setTimeout(() => state === 'countdown' && audio.say('Stage ' + stageName() + '. ' + world.notes[0].text), 300);
}

function finishRace() {
  state = 'finished'; finT = 0;
  const total = race.t + race.pen;
  audio.beep(1320, 0.4);
  showMsg(`${fmt(total)}<small>FLYING FINISH</small>`, 2400);
  const key = stageKey(), best = bestFor(key);
  const isBest = !best || total < best.t;
  race.total = total; race.best = best; race.isBest = isBest;
  { const r = roadOfDay(); if (r && !champ && S.loc === r.loc && S.county === r.county && S.stage === r.stage && S.car === r.car) { const b = store.get('rotd.' + r.day, null); if (!b || total < b) store.set('rotd.' + r.day, +total.toFixed(2)); } } // today's road, in today's vehicle
  if (isBest) {
    const g = [];
    for (let k = 0; k < rec.length; k += 11 * 2) for (let j = 0; j < 11; j++) g.push(Math.round(rec[k + j] * 100) / 100);
    saveBest(key, { t: total, splits: race.splits, car: S.car, g, rate: 10 });
  }
  if (law) law.finish();
  champLast = null; if (champ && field) { champLast = record(champ, field, total); champLast.points = pointsTable(champ); store.set('season', champ); }
  setTimeout(showResults, 2600);
}
function showResults() {
  if (state !== 'finished') return;
  state = 'results'; settle(); if (race.busted) { bustedResults(); return; }
  const r = race, b = r.best;
  $('resStage').textContent = `${fullStage()} · ${CARS[S.car].name}`;
  $('resTime').textContent = fmt(r.total);
  $('resDelta').innerHTML = !b ? '<span class="good">First time on this stage</span>' : r.isBest ? `<span class="good">New stage record ${fmtD(r.total - b.t)}</span>` : `<span class="bad">${fmtD(r.total - b.t)} off your best ${fmt(b.t)}</span>`;
  const rows = [];
  r.splits.forEach((t, k) => rows.push([`Split ${k + 1}`, fmt(t) + (b && b.splits && b.splits[k] ? ` <span class="${t <= b.splits[k] ? 'good' : 'bad'}">${fmtD(t - b.splits[k])}</span>` : '')]));
  rows.push(['Top speed', spdText(r.top)]); rows.push(['Penalties', r.pen ? `+${r.pen} s (${r.resets} reset${r.resets > 1 ? 's' : ''})` : 'None']);
  rows.push(['Damage', veh.damage > 0.005 ? Math.round(veh.damage * 100) + '%' : 'None']);
  rows.push(['Stage length', (world.finishS - world.startS > 0 ? ((world.finishS - world.startS) / 1000).toFixed(2) : '0') + ' km']);
  $('resRows').innerHTML = rows.map(([a, c]) => `<div><span>${a}</span><span>${c}</span></div>`).join('');
  // the timing screen: this stage, and in a championship the rally and the season too
  const tabs = []; let title = 'Stage complete';
  if (field) { const rows2 = stageRows(r.total), me = rows2.find(x => x.id === 'me'); tabs.push(['Stage', timeBoard(rows2)]); title = me.p === 1 ? 'Stage win' : `P${me.p} on this stage`; }
  if (champLast) { const L = champLast, me = L.rally.find(x => x.id === 'me'); tabs.push([L.ended ? 'Rally result' : 'Rally so far', timeBoard(L.rally)]); tabs.push(['Championship', board(L.points, x => x.pts + ' pts')]); if (L.ended) title = me.p === 1 ? `You won ${LOCATIONS[S.loc].name}` : `P${me.p} in ${LOCATIONS[S.loc].name}`; if (champ.done) { const c = L.points.find(x => x.id === 'me'); title = c.p === 1 ? 'You are the champion' : `P${c.p} in the championship`; } }
  $('resTitle').textContent = title; let at = champLast ? (champ.done ? 2 : 1) : 0;
  const draw = () => { $('resTabs').innerHTML = tabs.length > 1 ? tabs.map(([n], i) => `<button class="chip${i === at ? ' on' : ''}" data-i="${i}">${n}</button>`).join('') : ''; $('resBoard').innerHTML = tabs[at] ? tabs[at][1] : ''; const mine = $('resBoard').querySelector('.me'); $('resBoard').scrollTop = 0; if (mine && !mine.closest('.bill')) $('resBoard').scrollTop = Math.max(0, mine.offsetTop - $('resBoard').clientHeight / 2); };
  $('resTabs').onclick = (e) => { const b2 = e.target.closest('button'); if (b2) { at = +b2.dataset.i; draw(); } }; draw();
  $('rRetry').hidden = !!champLast; $('rNext').className = champLast ? 'go' : 'ghostbtn'; $('rNext').textContent = !champLast ? 'Next stage' : champ.done ? 'Season finished' : champLast.ended ? 'Next rally' : 'Next stage';
  $('results').hidden = false; $('touch').hidden = true; promptKey = ''; if (dev === 'pad' || dev === 'kbd') padSetFocus(champLast ? $('rNext') : $('rRetry'));
  if (race.charges) { tabs.push(['Charges', race.charges]); if (law) title = 'Clean getaway'; $('resTitle').textContent = title; at = champLast ? at : tabs.length - 1; draw(); }
  $('rPoster').hidden = !race.bill; $('rPoster').textContent = 'Wanted poster'; $('resExtra').innerHTML = race.extra || ''; $('results').querySelector('.card').scrollTop = 0;
  renderStageList();
}
const spdText = v => S.units === 'mph' ? Math.round(v * 2.237) + ' mph' : Math.round(v * 3.6) + ' km/h';

function resetCar(pen = 5) {
  const i = clamp(world.nearestIdx(veh.pos.x, veh.pos.z, carIdx, 60), 2, world.n - 3);
  const h = world.HD[i];
  restorePhysics(); ip.on = false;
  veh.place(world.X[i], world.Y[i] + veh.dims.cogH + 0.35, world.Z[i], h, true);
  ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); acc = 0;
  carIdx = i; flipT = 0;
  for (let w = 0; w < 4; w++) skids.lift(w);
  if (race && state === 'race' && pen) { race.pen += pen; race.resets++; if (law) law.reset(); showMsg(`+${pen}s<small>RESET</small>`, 1200); }
}

function toMenu() {
  clearDuty();
  tyreT = 0;
  if (pauseSet) pauseSettings(false);
  state = 'menu'; paused = false; photo = false;
  $('hud').hidden = true; $('touch').hidden = true; $('pause').hidden = true; $('results').hidden = true; $('replayBar').hidden = true; $('photoHint').hidden = true;
  $('menu').hidden = false; audio.stopVoice();
  if (ghostMesh) ghostMesh.root.visible = false;
  placeAtStart(); rig.init = false; flat.reset();
  if (champ) leaveChamp();
  renderMenu(); padSetFocus(dev === 'pad' || dev === 'kbd' ? $('goBtn') : null); promptKey = '';
}

let pauseSet = false;
function pauseSettings(on) {
  const pane = $('tab-opts'); pauseSet = on;
  if (on) { $('pSetBody').appendChild(pane); pane.hidden = false; drawSets(); }
  else { $('tab-car').after(pane); pane.hidden = menuTab !== 'opts'; }
  $('pMain').hidden = on; $('pSet').hidden = !on; $('pause').classList.toggle('set', on); promptKey = '';
  padSetFocus(dev === 'pad' || dev === 'kbd' ? (on ? padStart($('pause')) : $('pSettings')) : null); // the place is kept
}
function setPaused(p) {
  if (!['race', 'countdown', 'finished'].includes(state)) return;
  if (!p && building) return; // the stage is being rebuilt after a graphics change
  if (pauseSet) pauseSettings(false);
  paused = p; $('pause').hidden = !p;
  if (p) { $('pauseSub').textContent = `${stageName()} · ${fmt(race.t + race.pen)}`; syncChips(); audio.stopVoice(); }
  photo = false; $('photoHint').hidden = true; promptKey = ''; if (p) { if (dev === 'pad' || dev === 'kbd') padSetFocus($('pResume')); } else padSetFocus(null);
}

function setCam(i) {
  if (is2D()) {
    const was = isFlat(), n = ALL2D.length;
    S.v2 = (i + n) % n; saveSettings();
    if (was !== isFlat()) applyMode(); else if (was) { setupShadow(); flat.reset(); } else { rig.init = false; rig.trk = null; }
    if (state !== 'menu') showMsg(`<small>2D · ${esc(ALL2D[S.v2].name.toUpperCase())} · ${S.v2 + 1}/${n}</small>`, 1100);
    renderCams(); return;
  }
  S.cam = (i + CAMS.length) % CAMS.length; saveSettings(); rig.init = false; rig.trk = null;
  if (state !== 'menu') showMsg(`<small>${esc(CAMS[S.cam].name.toUpperCase())} · ${S.cam + 1}/${CAMS.length}</small>`, 1100);
  renderCams();
}
function stepCam(d) { if (!paused) setCam((is2D() ? S.v2 : S.cam) + d); }
// back to the first view (Chase) in one go: 0 or Home on the keyboard, hold Y on a controller, hold the CAM button
function firstView() { setCam(0); camTurn.yaw = 0; camTurn.pitch = 0; }
// the drone flies during a run and in replays, and is hidden in its own view and on the flat map
function lifeRegion(loc) {
  if (loc.surface === 'snow' || loc.ice) return 'snow';
  const tr = loc.trees || {}, ty = tr.types || [];
  if (ty.includes('eucalyptus') && (loc.grass || {}).density > 1) return 'tropical';
  if ((tr.density || 0) < 0.25 && (loc.rocks || 0) > 0.5) return 'desert';
  if ((loc.amp || 0) >= 100) return 'mountain';
  if ((tr.density || 0) < 0.7) return 'farm';
  return loc.water > 0.18 ? 'coast' : 'forest';
}
function flyLife(dt) {
  mudTick(dt);
  if (!window.RallyLife || !world.X) return;
  const on = !isFlat() && !!veh && ['race', 'countdown', 'finished', 'replay'].includes(state);
  if (!life) { life = window.RallyLife.create(THREE, scene); window.__apexLife = life; }
  if (!on) { life.visible = false; return; }
  if (lifeX !== world.X) { lifeX = world.X; lifeRoad = window.RallyLife.polyRoad(world.X, world.Z, (x, z, s) => s != null && world.surfaceY ? world.surfaceY(x, z, clamp(Math.round(s / 2), 0, world.n - 1)) : world.height(x, z)); life.setRoad(lifeRoad); }
  life.visible = true;
  const fw = _v1.set(0, 0, 1).applyQuaternion(veh.q), loc = world.loc || LOCATIONS[S.loc], wx = wxNow();
  life.update(dt, { x: veh.pos.x, y: veh.pos.y - 0.35, z: veh.pos.z, yaw: Math.atan2(fw.x, fw.z), v: state === 'replay' ? Math.abs(pose.speed) : Math.abs(veh.speed), air: !!veh.airborne, scrape: veh.scrape || 0, L: veh.dims.L, W: veh.dims.W },
    { hw: world.hw, wet: !!loc.wet || (wx.rain || 0) > 0.2, storm: (wx.rain || 0) >= 0.7, night: nightLevel, region: lifeRegion(loc), roadLift: 0.12, surface: loc.surface === 'tarmac' ? 'tarmac' : 'gravel', gravelCol: parseInt(String((loc.road || {}).base || '#a08a6c').slice(1), 16), wind: (wx.rain || 0) > 0.5 ? 1 : 0.5, camera: isFlat() || photo ? null : camera, sunDir: [lightDir.x, lightDir.y, lightDir.z], sunHide: (sunHide += (sunHidden() - sunHide) * Math.min(1, dt * 6)), forest: lifeRegion(loc) === 'forest', fog: (wx.fog || 1) > 1.5, lite: Q.extras === 'light' });
  if (life.rumble && state === 'race') rig.shake = Math.min(3, rig.shake + life.rumble * dt * 4);
  if (world.grassCar) { world.grassCar.value.set(veh.pos.x, veh.pos.z, 1); const w = life.washAt; world.grassWash.value.set(w ? w[0] : 0, w ? w[1] : 0, w ? w[2] : 0); }
}
function flyDrone(dt) {
  flyLife(dt);
  if (!drone) return;
  const on = !isFlat() && !!veh && ['race', 'countdown', 'finished', 'replay'].includes(state);
  if (!on) { drone.group.visible = false; drone.reset(); return; }
  if (drone.group.parent !== scene) drone.attach(scene);
  const fw = _v1.set(0, 0, 1).applyQuaternion(veh.q);
  drone.update(dt, { x: veh.pos.x, y: veh.pos.y, z: veh.pos.z, yaw: Math.atan2(fw.x, fw.z) }, (x, z) => world.height(x, z));
  drone.group.visible = !(state !== 'replay' && CAMS[camNow()] && CAMS[camNow()].t === 'drone');
}
function stepLook(d) {
  if (!Looks || paused) return;
  const n = Looks.list.length + 1, i = (Looks.list.findIndex(l => l.id === Looks.id) + 1 + d + n) % n - 1, l = Looks.list[i]; // wraps round, with Off between the last and the first
  useLook(l ? l.id : 'off');
  if (state !== 'menu') showMsg(`<small>STYLE · ${l ? `${esc(l.name.toUpperCase())} · ${i + 1}/${Looks.list.length}` : 'OFF'}</small>`, 1100);
}
// switch between 3D and 2D at any time, even in the middle of a stage
const artNow = () => isFlat() ? 'flat' : is2D() ? '2d' : '3d';
function applyMode() {
  const on = isFlat();
  sky.visible = !on; stars.visible = !on && timeKey() === 'night';
  skids.mesh.material = isDrawn() ? flatSkids : skids.gloss;
  snowfall.spread.value = on ? 2.6 : 1; snowfall.size.value = on ? 0.2 : 0.07;
  if (world.T) { world.setArt(artNow()); applyAtmosphere(); }
  rig.init = false; rig.trk = null; flat.reset();
  makePipeline(); setupShadow();
}
function setMode(m) {
  if (m === S.mode) return;
  if (m === '2d') S.v2 = S.cam; else if (S.v2 < CAMS.length) S.cam = S.v2; // the same view carries over
  S.mode = m; saveSettings(); applyMode(); renderModes(); renderCams();
  if (state !== 'menu') showMsg(`<small>${is2D() ? '2D' : '3D'} MODE</small>`, 1100);
}
// manual gears: the first shift switches the car from automatic
function shiftGear(d) {
  if (!veh || paused || !['race', 'countdown'].includes(state)) return;
  const was = veh.manual; veh.shift(d);
  showMsg(`<small>${was ? '' : 'MANUAL GEARS · '}GEAR ${veh.gear === -1 ? 'R' : veh.gear}</small>`, 800);
}
// punctures: stop, then Y on a controller (or J) to fit the spare; it takes 8 seconds and the clock keeps running
let tyreT = 0;
function changeTyre() {
  if (tyreT) return;
  const w = veh.flatTyre;
  if (!w) { showMsg('<small>NO PUNCTURE</small>', 900); return; }
  if (veh.spares <= 0) { showMsg('<small>NO SPARE TYRES LEFT</small>', 1400); return; }
  if (Math.abs(veh.speed) > 2) { showMsg('<small>STOP TO CHANGE THE TYRE</small>', 1200); return; }
  tyreT = club.crew.tyre || 8;
}
const tyreName = w => `${w.front ? 'front' : 'rear'} ${w.left ? 'left' : 'right'}`;
function tyreTick(dt) {
  const X = window.RallyExtras; if (!X || !veh) return;
  if (veh.flatJust) { const w = veh.flatJust; veh.flatJust = null; showMsg(`PUNCTURE<small>${tyreName(w).toUpperCase()}</small>`, 1800); }
  if (tyreT > 0) {
    tyreT -= dt; X.badge('Changing the tyre', `${Math.ceil(Math.max(0, tyreT))} s`);
    if (tyreT <= 0) { tyreT = 0; veh.changeTyre(); showMsg(`<small>SPARE FITTED · ${veh.spares} LEFT</small>`, 1400); }
    return;
  }
  const w = state === 'race' ? veh.flatTyre : null;
  X.badge(w ? `Puncture · ${tyreName(w)}` : '', w ? (veh.spares > 0 ? 'Stop, then Y or J to fit the spare' : 'No spares left') : '');
}
// replays: A pauses, LT / RT rewind and fast-forward, D-pad left / right slower / faster, B or Menu leaves
const RATES = [0.25, 0.5, 1, 2, 4];
function padReplay(p, pressed, dt) {
  if (pressed(0)) replay.hold = !replay.hold;
  if (pressed(14) || pressed(15)) { replay.ri = clamp((replay.ri ?? 2) + (pressed(15) ? 1 : -1), 0, RATES.length - 1); }
  replay.scrub = ((p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0)) * 6;
  if (pressed(1) || pressed(9)) endReplay();
  replayLabel();
}
function replayLabel() { if (!replay) return; $('replayCam').textContent = `${replay.kind || ''} · ${replay.hold ? 'paused' : RATES[replay.ri ?? 2] + '×'}`; }
// photo mode: left stick moves, right stick looks, LT / RT down / up, LB / RB roll, X camera mode, Y reset, View hides the help, B or Menu leaves
function padPhoto(p, pressed, dt, dz) {
  const o = photoCam, lx = dz(p.axes[0] || 0), ly = dz(p.axes[1] || 0), rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
  const up = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0);
  o.yaw -= rx * dt * 1.8; o.pitch = clamp(o.pitch - ry * dt * 1.2, -0.6, 1.45);
  const fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), sp = dt * (o.free ? 6 : 4); // the way the camera faces, and its right
  if (o.free) { o.off.x += (fx * -ly - fz * lx) * sp; o.off.z += (fz * -ly + fx * lx) * sp; }
  else { o.dist = clamp(o.dist + ly * dt * 8, 2.5, 40); o.off.x += -fz * lx * sp; o.off.z += fx * lx * sp; }
  o.off.y = clamp(o.off.y + up * dt * 3, -1, 25);
  if (p.buttons[4]?.pressed) o.roll -= dt * 0.8; if (p.buttons[5]?.pressed) o.roll += dt * 0.8;
  if (pressed(2)) { o.free = !o.free; showMsg(`<small>${o.free ? 'FREE CAMERA' : 'ORBIT CAMERA'}</small>`, 900); }
  if (pressed(3)) photoReset();
  if (pressed(13)) onKey('KeyK'); // D-pad down: cutaway
  if (pressed(8)) $('photoHint').hidden = !$('photoHint').hidden;
  if (pressed(1) || pressed(9)) onKey('Escape');
}
function photoReset() { const o = photoCam, fw = veh.fwdFlat; o.yaw = Math.atan2(fw.x, fw.z) + 2.4; o.pitch = 0.2; o.dist = 7.5; o.roll = 0; o.free = false; o.off.set(0, 0, 0); }
// right stick turns the driving camera round the car; clicking it looks straight back
const camTurn = { yaw: 0, pitch: 0 }, _cq = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cy = new THREE.Vector3(0, 1, 0), _cr = new THREE.Vector3();
function turnCamera(dt) {
  const back = input.lookBack || input.keys.has('KeyB'), ty = back ? Math.PI : -(input.camX || 0) * Math.PI * 0.85, tp = back ? 0 : (input.camY || 0) * 0.5;
  if (!Number.isFinite(camTurn.yaw)) camTurn.yaw = 0; if (!Number.isFinite(camTurn.pitch)) camTurn.pitch = 0;
  camTurn.yaw = back ? ty : camTurn.yaw + (ty - camTurn.yaw) * Math.min(1, dt * 9);
  camTurn.pitch += (tp - camTurn.pitch) * Math.min(1, dt * 9);
  if (Math.abs(camTurn.yaw) < 1e-3 && Math.abs(camTurn.pitch) < 1e-3) return;
  const c = _cv.copy(veh.pos); c.y += 0.6;
  const off = camera.position.clone().sub(c);
  _cq.setFromAxisAngle(_cy, camTurn.yaw); off.applyQuaternion(_cq); camera.quaternion.premultiply(_cq);
  _cr.crossVectors(_cy, off).normalize();
  if (_cr.lengthSq() > 0.5) { _cq.setFromAxisAngle(_cr, camTurn.pitch); off.applyQuaternion(_cq); camera.quaternion.premultiply(_cq); }
  camera.position.copy(c).add(off);
  const g = world.height(camera.position.x, camera.position.z) + 0.35; if (camera.position.y < g) camera.position.y = g;
}
function onKey(code) {
  if (!$('sheet').hidden) { if (code === 'Escape' || code === 'KeyP') closeSheet(); return; }
  if (code === 'Escape' || code === 'KeyP') {
    if (photo) { photo = false; $('photoHint').hidden = true; $('pause').hidden = false; $('hud').classList.toggle('off', hudOff); return; }
    if (state === 'replay') { endReplay(); return; }
    if (pauseSet) { pauseSettings(false); return; }
    if (['race', 'countdown', 'finished'].includes(state)) setPaused(!paused);
    return;
  }
  if (code === 'KeyC' || code === 'KeyV') stepCam(input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') ? -1 : 1);
  if ((code === 'Digit0' || code === 'Numpad0' || code === 'Home') && !paused) firstView();
  if (code === 'BracketRight') stepLook(1); if (code === 'BracketLeft') stepLook(-1);
  if (code === 'KeyR' && state === 'race' && !paused && !tyreT) resetCar(5);
  if (code === 'KeyK' && carMesh && carMesh.fromModel) showMsg('<small>NO CUTAWAY FOR THIS CAR</small>', 900);
  else if (code === 'KeyK' && carMesh && window.RallyParts) { cutOn = !cutOn; RallyParts.cutaway(carMesh.model, cutOn); showMsg(`<small>CUTAWAY ${cutOn ? 'ON' : 'OFF'}</small>`, 900); }
  if (code === 'KeyE') shiftGear(1); if (code === 'KeyQ') shiftGear(-1);
  if (code === 'KeyL' && veh && !paused && state !== 'menu') { lightsSet = !(lightsSet ?? nightLevel > 0.5); updateHeadlights(); showMsg(`<small>HEADLIGHTS ${lightsSet ? 'ON' : 'OFF'}</small>`, 900); }
  if (code === 'KeyI' && !paused && state !== 'menu' && window.RallyExtras) RallyExtras.toggleWipers();
  if (code === 'KeyJ' && state === 'race' && !paused) changeTyre();
  if (code === 'KeyH') { hudOff = !hudOff; $('hud').classList.toggle('off', hudOff); }
  if (code === 'KeyT' && !building && !paused) setMode(is2D() ? '3d' : '2d');
  if (code === 'KeyF') { S.showFps = !S.showFps; saveSettings(); $('hFps').hidden = !S.showFps; }
}

// ---------------- the police, weapons, garage, warrants, quilt and postcards (from the other rally games) ----------------
// what the stage is like, for the teams' perks
function stageKinds() {
  const l = world.loc || LOCATIONS[S.loc], w = wxNow(), k = new Set([l.surface]), bio = l.kitScene && l.kitScene.bio; if (l.wet || (w.rain || 0) > 0.2) k.add('wet'); if (timeKey() === 'night') k.add('night'); if (bio ? ['desert', 'savanna'].includes(bio) : ((l.trees || {}).density ?? 1) < 0.25 && l.surface !== 'snow') k.add('desert'); return k;
}
const placeName = () => { const l = LOCATIONS[S.loc]; return l.id === 'wva' && WV && WV[S.county] ? WV[S.county].county + ' County' : l.name; };
const theCar = (n) => n.replace(/ \((19|20)\d\d\)$/, '');
function clearDuty() { if (law) { law.dispose(); law = null; } if (guns) { guns.dispose(); guns = null; } input.fire = false; document.body.classList.remove('law'); $('tF').hidden = true; }
function setUpDuty() {
  const name = theCar(CARS[S.car].name), on = PATROL[S.law] && !champ;
  if (on) try { law = new Law({ scene, world, veh, race, level: S.law, small: veh.dims.L < 2.35 || veh.dims.W < 1.05, cls: carCls, name, audio, msg: showMsg, spd: spdText, night: () => nightLevel, still: matchMedia('(prefers-reduced-motion:reduce)').matches, el: $, mini: () => mini, onBust: bust }); document.body.classList.add('law'); } catch (e) { console.error('police', e); law = null; }
  else if (gun) { guns = new Guns({ scene, world, veh, gun, audio, el: $('hGun'), onHit: (n, all) => { audio.beep(980, 0.07); if (n === all) showMsg('<small>EVERY BOARD IS DOWN</small>', 1600); } }); $('tF').hidden = false; }
}
function bust() { state = 'finished'; finT = 0; race.busted = true; race.total = race.t + race.pen; showMsg('BUSTED<small>THEY READ YOU THE LIST</small>', 2500); setTimeout(showResults, 2700); }
const chargeTable = (l, last) => `<table class="board bill">${l.map((c) => `<tr><td><b>${esc(c[0])}</b><small>${esc(c[1])}</small></td><td class="v">${c[2].toLocaleString('en-US')}</td></tr>`).join('')}<tr class="me"><td>${last}</td><td class="v">${race.bill.total.toLocaleString('en-US')} cr</td></tr></table>`;
// what the stage paid: by place, by the police, and by the quilt. Worked out once for each run
function settle() {
  if (race.paid) return; race.paid = true; const name = CARS[S.car].name, km = (world.finishS - world.startS) / 1000, clean = !race.resets && veh.damage < 0.05, lines = []; let p = 0; const line = (t, v) => lines.push(`<div><span>${t}</span><b>${v}</b></div>`);
  if (!race.busted) { p = field ? stageRows(race.total).find((x) => x.id === 'me').p : 0; const pay = club.stagePay(name, p, clean); club.pay(pay); club.logStage(name, km, race.top, p === 1); line(`Stage pay${p ? `, place ${p}` : ''}${clean ? ', clean run' : ''}`, '+' + cr(pay)); if (guns) { const b = guns.hits * 15 + (guns.hits === guns.tg.length ? 200 : 0); if (b) { club.pay(b); line(`Target boards, ${guns.hits} of ${guns.tg.length}`, '+' + cr(b)); } } }
  if (law) {
    const away = !race.busted, l = law.charges(stageName()), total = law.total(l), L = LOCATIONS[S.loc], n0 = club.wanted, q = club.book({ id: L.id, place: L.name, stage: stageName(), car: theCar(name), total, away, heat: law.heat, pic: stageRec && stageRec.pic }), n = club.wanted; race.bill = { list: l, total, away, place: placeName(), name: theCar(name) };
    race.charges = chargeTable(l, away ? 'Price on your head' : 'Would have been'); const r1 = rankOf(n), said = away ? (q.first ? `You are now wanted in ${L.name}. That makes ${n} of ${LOCATIONS.length} places${rankOf(n0) !== r1 ? `, and they have started calling you “${r1}”` : ''}.` : q.better ? `The price on your head in ${L.name} just went up.` : `They wanted you more last time: ${cr(q.had.r)} in ${L.name}.`) : 'They took their tow fee and let the vehicle go. No warrant this time.';
    line(away ? 'Price on your head' : 'Tow fee', away ? '+' + cr(total) : '−' + cr(q.tow)); race.said = said;
  }
  if (!race.busted && LOCATIONS[S.loc].id === 'wva' && fixedSet() && WV) { const co = WV[S.county].county, q = club.sew(co, S.county + '-' + S.stage, p === 1 ? 2 : p && p <= 3 ? 1 : 0, 55); if (q.first) { line(`${co} County is sewn into the quilt, ${q.n} of 55`, '+' + cr(q.paid)); race.patch = co; } }
  club.save(); line('In the bank', cr(club.S.bank)); race.extra = (race.said ? `<p class="said">${esc(race.said)}</p>` : '') + `<div class="patch" id="resPatch"></div><div class="pay">${lines.join('')}</div>`;
  if (race.patch) quiltData().then((W) => { const e = $('resPatch'); if (W && W.c[race.patch] && e) e.innerHTML = quiltSVG(W, {}, race.patch); });
}
function bustedResults() {
  $('resTitle').textContent = 'Busted'; $('resStage').textContent = `${fullStage()} · ${CARS[S.car].name}`; $('resTime').textContent = '–'; $('resDelta').innerHTML = `<span class="bad">Stopped after ${fmt(race.t)}. The time does not count.</span>`; $('resTabs').innerHTML = ''; $('resTabs').onclick = null; $('resBoard').innerHTML = race.charges; $('resBoard').scrollTop = 0;
  $('resRows').innerHTML = [['Top speed', spdText(race.top)], ['Police cars', law ? law.n.units : 0], ['Heat', law ? Math.floor(law.heat) + ' of 5' : 0]].map(([a, c]) => `<div><span>${a}</span><span>${c}</span></div>`).join(''); $('resExtra').innerHTML = race.extra; $('rPoster').hidden = false; $('rPoster').textContent = 'Print the mugshot'; $('rRetry').hidden = false; $('rNext').className = 'ghostbtn'; $('rNext').textContent = 'Next stage'; champLast = null; $('results').hidden = false; $('touch').hidden = true;
}

// ---- one page over everything else
let sheetClick = null, sheetURL = null;
function openSheet(title, html, cls, click) { $('sheetT').textContent = title; $('sheetB').innerHTML = html; $('sheet').className = 'modal ' + (cls || ''); sheetClick = click || null; $('sheet').hidden = false; $('sheet').querySelector('.card').scrollTop = 0; padSetFocus(padSeen ? $('sheetX') : null); }
function closeSheet() { $('sheet').hidden = true; $('sheetB').innerHTML = ''; sheetClick = null; if (sheetURL) { URL.revokeObjectURL(sheetURL); sheetURL = null; } }
$('sheetX').onclick = closeSheet; $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) { closeSheet(); return; } const b = e.target.closest('button, [data-co]'); if (b && sheetClick) sheetClick(b); });
function goStage(loc, county, stage) { const prev = S.loc; if (loc !== prev) { S.loc = loc; useReal(prev); } S.county = county ?? S.county; S.stage = stage ?? 0; S.seed = null; saveSettings(); $('tabs').querySelector('[data-tab="stage"]').click(); renderMenu(); renderSelInfo(); scheduleLoad(); }

// ---- the wall of warrants
function openWall() {
  const n = club.wanted, B = club.S.law, nx = nextRank(n), all = LOCATIONS.length;
  openSheet('Warrants', `<p class="sub">${n ? `${rankOf(n)}. Wanted in ${n} of ${all} places, ${cr(B.owed)} in all.${nx ? ` ${nx[0] - n} more and they call you “${nx[1]}”.` : ''}` : `Turn the police on, then outrun them to the finish on any stage, and that place puts out a warrant. There are ${all}.`}</p><div class="wall">${LOCATIONS.map((l, i) => { const w = B.w[l.id]; return `<button class="wt${w ? ' yes' : ''}" data-l="${i}">${w ? `<b>Wanted</b>${w.pic ? `<img src="stages/${w.pic}.webp" alt="" loading="lazy">` : `<i style="background:${l.road.base}"></i>`}<span>${esc(l.name)}</span><em>${cr(w.r)}</em><small>${esc(w.car)}</small>` : `<span>${esc(l.name)}</span><small>No warrant yet</small>`}</button>`; }).join('')}</div>`, 'wide', (b) => { if (!b.dataset.l) return; if (!PATROL[S.law]) S.law = 'rookie'; closeSheet(); goStage(+b.dataset.l, null, 0); });
}
// ---- the county quilt
let quiltW = null; const quiltData = async () => { if (!quiltW) try { quiltW = await (await fetch('data/wvquilt.json')).json(); } catch (e) { return null; } return quiltW; };
async function openQuilt(co) {
  const W = await quiltData(), at = LOCATIONS.findIndex((l) => l.id === 'wva'), idx = REAL.wv; if (!W || !idx) { showMsg('<small>THE QUILT NEEDS WEST VIRGINIA’S ROADS</small>', 1600); return; } const Q = club.S.quilt, n = Object.keys(Q).length;
  const side = () => { if (!co) return `<p>${n === 55 ? 'Every county is sewn. The whole quilt is yours.' : n ? `${55 - n} to go. A ring on a patch is a podium, a gold one is a win.` : 'Finish any real road in a West Virginia county and its patch is sewn into the quilt. The first road in each one pays 250 credits, and the last county 10,000.'}</p>${n < 55 ? '<button class="go" data-next="1">Find me the next patch</button>' : ''}<p class="hint">Or pick a county on the map.</p>`; const k = idx.findIndex((c) => c.county === co), q = Q[co], G = idx[k]; return `<h3>${esc(co)} County</h3><p>${q ? `Sewn in on ${new Date(q.d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}. ${q.roads.length} of ${G.stages.length} roads driven.` : `Not sewn yet. Finish any of its ${G.stages.length} roads.`}</p><div class="stages">${G.stages.map((s, i) => `<button class="stg" data-road="${i}" data-k="${k}">${s.pic ? `<img class="pic" src="stages/${s.pic}.webp" alt="" loading="lazy">` : ''}<span class="t">${esc(s.name)}<br><small style="color:var(--dim);font-weight:400">${s.near ? 'near ' + esc(s.near) + ' · ' : ''}${s.surface}</small></span><span class="m">${q && q.roads.includes(k + '-' + i) ? 'Driven' : s.km.toFixed(1) + ' km'}</span></button>`).join('')}</div>`; };
  openSheet('The county quilt', `<p class="sub">${n} of 55 counties sewn</p><div class="quiltp"><div class="qmap">${quiltSVG(W, Q)}</div><div class="qside"></div></div>`, 'wide', (b) => { if (b.dataset.next) { const l = Object.keys(W.c).filter((c) => !Q[c]); co = l[Math.floor(Math.random() * l.length)]; draw(); } else if (b.dataset.road) { closeSheet(); goStage(at, +b.dataset.k, +b.dataset.road); } else if (b.dataset.co) { co = b.dataset.co === co ? null : b.dataset.co; draw(); } });
  const draw = () => { $('sheetB').querySelector('.qside').innerHTML = side(); for (const e of $('sheetB').querySelectorAll('.co')) e.classList.toggle('pick', e.dataset.co === co); $('sheetB').querySelector('.qside').scrollTop = 0; }; draw();
}
// ---- pictures: the vehicle where it stands, on a poster or a postcard
function snapCar(w, h, side = 0.62, free = false) {
  const keep = [camera.position.clone(), camera.quaternion.clone(), camera.fov, camera.aspect], D = veh.dims, off = []; camera.clearViewOffset();
  if (!free) { const f = veh.fwdFlat, a = Math.atan2(f.x, f.z) + side, m = Math.max(D.L, D.W * 1.6), d = 1.9 + m * 1.45; camera.up.set(0, 1, 0); camera.position.set(veh.pos.x + Math.sin(a) * d, veh.pos.y + 0.35 + m * 0.2, veh.pos.z + Math.cos(a) * d); const g = world.height(camera.position.x, camera.position.z) + 0.5; if (camera.position.y < g) camera.position.y = g; camera.lookAt(veh.pos.x, veh.pos.y + D.H * 0.12, veh.pos.z); camera.fov = 40; }
  if (law) { for (const o of [law.heli.beam, law.heli.pool]) if (o.visible) off.push(o); if (!free) { const near = camera.position.distanceTo(veh.pos); for (const c of [...law.cops, ...law.wall]) if (c.root.visible && c.root.position.distanceTo(camera.position) < near + 0.6) off.push(c.root); } for (const o of off) o.visible = false; }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); world.update(clockT, camera); carMesh.root.visible = true; pipeline.render(); const src = renderer.domElement, c = document.createElement('canvas'); c.width = w; c.height = h; const k = Math.max(w / src.width, h / src.height), sw = w / k, sh = h / k; c.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
  for (const o of off) o.visible = true; camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); camera.fov = keep[2]; camera.aspect = keep[3]; camera.updateProjectionMatrix(); return c;
}
const fileName = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function showPicture(title, c, name, cls) { c.toBlob((b) => { if (!b) { showMsg('<small>THE PICTURE DID NOT COME OUT</small>', 1500); return; } const u = URL.createObjectURL(b); openSheet(title, `<img class="shot" src="${u}" alt="${esc(title)}"><div class="btns"><a class="go" download="${name}.jpg" href="${u}">Save the picture</a></div>`, cls); sheetURL = u; }, 'image/jpeg', 0.92); }
function openPoster() { const b = race && race.bill; if (!b) return; showPicture(b.away ? 'Wanted poster' : 'Mugshot', poster({ photo: snapCar(876, 560), place: b.place, charges: b.list, total: b.total, away: b.away, name: b.name, date: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) }), `${b.away ? 'wanted' : 'busted'}-in-${fileName(b.place)}`, 'tall'); }
function postcard(free) {
  const W = 1800, H = 1200, B = 54, iw = W - B * 2, ih = H - B - 132, c = document.createElement('canvas'), x = c.getContext('2d'), l = LOCATIONS[S.loc]; c.width = W; c.height = H; x.fillStyle = '#f3efe4'; x.fillRect(0, 0, W, H); x.drawImage(snapCar(iw, ih, Math.PI - 0.7, free), B, B); const g = x.createLinearGradient(0, B + ih * 0.45, 0, B + ih); g.addColorStop(0, 'rgba(10,14,20,0)'); g.addColorStop(1, 'rgba(10,14,20,.72)'); x.fillStyle = g; x.fillRect(B, B, iw, ih);
  const font = (w, px) => { x.font = `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; }, big = placeName().toUpperCase(), lap = B + ih - 46; let px = 250; font(800, px); px = Math.min(px, px * (iw - 130) / x.measureText(big).width); font(800, px); x.fillStyle = '#16181c'; for (let i = 9; i > 0; i--) x.fillText(big, B + 62 + i, lap + i); x.fillStyle = '#ffb21a'; x.fillText(big, B + 62, lap); font(600, 60); x.fillStyle = '#fff'; x.fillText('Greetings from', B + 68, lap - px * 0.78 - 20);
  font(600, 40); x.fillStyle = '#16181c'; const road = stageName().replace(/^[^:]+: /, '') + (stageRec && stageRec.near && !l.kit ? ', near ' + stageRec.near : '') + (l.id === 'wva' ? ', West Virginia' : ''); x.fillText(road, B + 4, H - 62, iw * 0.72); x.textAlign = 'right'; font(600, 32); x.fillStyle = '#5a5c60'; x.fillText('Apex Rally X', W - B - 4, H - 62); showPicture('Postcard', c, 'postcard-' + fileName(big));
}
$('rPoster').onclick = () => openPoster(); $('rCard').onclick = () => postcard(false); $('pCard').onclick = () => postcard(false); $('photoCard').onclick = () => postcard(true);

// ---- the stage tab's police and collections, and the garage tab
function renderDuty() {
  $('lawRow').innerHTML = [['off', 'No police'], ...Object.entries(PATROL)].map(([k, t]) => `<button class="chip${(PATROL[S.law] ? S.law : 'off') === k ? ' on' : ''}" data-v="${k}">${t}</button>`).join('');
  $('wallBtn').textContent = `Warrants: ${club.wanted} of ${LOCATIONS.length}`; $('quiltBtn').textContent = `County quilt: ${Object.keys(club.S.quilt).length} of 55`;
}
$('lawRow').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.law = b.dataset.v; saveSettings(); renderDuty(); });
$('wallBtn').onclick = openWall; $('quiltBtn').onclick = () => openQuilt();
const garageInfo = () => { const def = CARS[S.car]; return { stock: def.colors.slice(0, 2), paintable: !isModelCar(def) && !isMoreCar(def), own: (kitSpec(def.kit) || {}).weapon && kitSpec(def.kit).weapon !== 'none' ? kitSpec(def.kit).weapon : '', weapons: WEAPONS }; };
function renderGarage() { if ($('tab-garage').hidden) return; const def = CARS[S.car]; $('garageBody').innerHTML = club.html(def, classFor(def, CLASSES), garageInfo()); }
$('garageBody').addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const sel = Object.entries(b.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join(''), r = club.click(b, CARS[S.car], garageInfo()); if (!r) return; audio.beep(620, 0.06); await spawnCar(); renderGarage(); renderStats(); if (padSeen) { const again = $('garageBody').querySelector('button' + sel); if (again && !again.disabled) padSetFocus(again); } });

// ---------------- ghost & replay ----------------
function samplePose(data, rate, t, out) {
  const stride = 11, n = Math.floor(data.length / stride);
  if (!n) return false;
  const f = t * rate, i = Math.floor(f);
  if (i >= n - 1) return false;
  const a = i * stride, b = a + stride, u = f - i;
  out.p.set(lerp(data[a + 1], data[b + 1], u), lerp(data[a + 2], data[b + 2], u), lerp(data[a + 3], data[b + 3], u));
  out.q.set(data[a + 4], data[a + 5], data[a + 6], data[a + 7]); out.q2.set(data[b + 4], data[b + 5], data[b + 6], data[b + 7]);
  out.q.slerp(out.q2, u).normalize();
  out.steer = lerp(data[a + 8], data[b + 8], u); out.speed = lerp(data[a + 9], data[b + 9], u); out.s = lerp(data[a + 10], data[b + 10], u);
  return true;
}
const pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), steer: 0, speed: 0, s: 0 };

function startReplay() {
  if (!rec.length) return;
  state = 'replay'; replay = { t: 0, data: rec, cam: -1, spin: 0 };
  $('results').hidden = true; $('hud').hidden = true; $('replayBar').hidden = false;
  if (ghostMesh) ghostMesh.root.visible = false;
  particles.clear();
}
function endReplay() { replay = null; $('replayBar').hidden = true; state = 'finished'; showResults(); }

function replayCamera(dt) {
  const s = pose.s, idx = Math.floor((s + 40) / 130);
  const kind = idx % 6 === 4 ? 'heli' : idx % 6 === 2 ? 'onboard' : 'trackside';
  if (idx !== replay.cam) {
    replay.cam = idx;
    const cs = clamp(idx * 130 + 50, 0, world.S[world.n - 1]), i = clamp(Math.round(cs / 2), 0, world.n - 1);
    const side = (idx % 2 ? 1 : -1), h = world.HD[i], lat = side * (world.hw + 2.6 + (idx % 3) * 1.2);
    const x = world.X[i] - Math.cos(h) * lat, z = world.Z[i] + Math.sin(h) * lat;
    replay.camPos = new THREE.Vector3(x, world.height(x, z) + 1.4 + (idx % 4) * 1.2, z);
    replay.kind = kind === 'heli' ? 'Helicopter' : kind === 'onboard' ? 'Onboard' : 'Trackside'; replayLabel();
  }
  if (kind === 'onboard') { rig.update(dt, 2); return; }
  if (kind === 'heli') {
    replay.spin += dt * 0.15;
    camera.position.set(pose.p.x + Math.sin(replay.spin) * 26, pose.p.y + 16, pose.p.z + Math.cos(replay.spin) * 26);
    camera.lookAt(pose.p); rig.setFov(42); return;
  }
  camera.position.copy(replay.camPos);
  camera.lookAt(pose.p.x, pose.p.y + 0.4, pose.p.z);
  const d = camera.position.distanceTo(pose.p);
  rig.setFov(clamp(2 * Math.atan(5.5 / d) * 180 / Math.PI, 8, 55));
}

// ---------------- pace notes HUD ----------------
let lastNotesKey = '';
function noteSVG(nt) {
  if (nt.dir === 'C') {
    const jump = nt.sev === 'jump';
    return `<svg viewBox="0 0 100 100"><path d="M8 74 Q50 ${jump ? 12 : 34} 92 74" stroke="#1a1917" stroke-width="9" fill="none" stroke-linecap="round"/>${jump ? '<path d="M50 50 V18 M37 31 L50 17 L63 31" stroke="#d8210f" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
  }
  const ang = [178, 128, 104, 84, 64, 46, 30][nt.sev] * Math.PI / 180, L = nt.dir === 'L', R = 22;
  const sx = L ? 66 : 34, cy = 60, cx = L ? sx - R : sx + R;
  const ex = L ? cx + R * Math.cos(ang) : cx - R * Math.cos(ang), ey = cy - R * Math.sin(ang);
  const tx = L ? -Math.sin(ang) : Math.sin(ang), ty = -Math.cos(ang), nx = -ty, ny = tx;
  const tip = [ex + tx * 13, ey + ty * 13], b1 = [ex + nx * 9, ey + ny * 9], b2 = [ex - nx * 9, ey - ny * 9];
  const col = nt.sev <= 2 ? '#d8210f' : '#1a1917';
  return `<svg viewBox="0 0 100 100"><path d="M${sx} 92 L${sx} ${cy} A${R} ${R} 0 0 ${L ? 0 : 1} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${col}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L${b1[0].toFixed(1)} ${b1[1].toFixed(1)} L${b2[0].toFixed(1)} ${b2[1].toFixed(1)} Z" fill="${col}"/></svg>`;
}
function updateNotes(s, speed) {
  const notes = world.notes, lead = Math.max(75, speed * 3 + 35) * (S.snd.notes === 'early' ? 1.35 : S.snd.notes === 'late' ? 0.7 : 1) * (club.crew.lead || 1);
  while (noteIdx < notes.length && notes[noteIdx].s - s < lead) { const nt = notes[noteIdx++]; if (nt.s > s - 10) audio.say(nt.text); }
  const show = [];
  for (let k = 0; k < noteIdx && show.length < 2; k++) if (notes[k].end > s) show.push(notes[k]);
  const key = show.map(n => n.i).join(',');
  if (key === lastNotesKey) return;
  lastNotesKey = key;
  $('hNotes').innerHTML = show.map((nt, k) => {
    const num = nt.dir === 'C' ? '' : nt.sev === 0 ? 'HP' : nt.sev;
    const mods = nt.dir === 'C' ? (nt.sev === 'jump' ? 'Jump' : 'Crest') : nt.mods.join(' ');
    return `<div class="note${k ? ' next' : ''}${nt.dir !== 'C' && nt.sev <= 2 ? ' slow' : ''}">${noteSVG(nt)}<b>${num}</b><span>${mods}</span></div>`;
  }).join('');
}

// ---------------- minimap ----------------
let mini = null;
function buildMinimap() {
  const X = world.X, Z = world.Z;
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < world.n; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); }
  const sc = 86 / Math.max(maxX - minX, maxZ - minZ), cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  mini = { f: (x, z) => [50 - (x - cx) * sc, 50 - (z - cz) * sc] };
  let d = '';
  for (let i = world.startIdx; i <= world.finishIdx; i += 6) { const [a, b] = mini.f(X[i], Z[i]); d += (d ? 'L' : 'M') + a.toFixed(1) + ' ' + b.toFixed(1); }
  $('hMiniPath').setAttribute('d', d);
}

// ---------------- effects per frame ----------------
const tmpV = new THREE.Vector3(), upV = new THREE.Vector3(), rtV = new THREE.Vector3(), dustC = new THREE.Color(), debrisC = new THREE.Color(), skidC = new THREE.Color(), smokeC = new THREE.Color('#d8d8d8'), snowC = new THREE.Color('#f4f8ff');
const emit = [0, 0, 0, 0], debrisEmit = [0, 0, 0, 0];
function wheelFx(dt, replaying) {
  const loc = world.loc;
  dustC.set(loc.dust); debrisC.set(loc.road.dark).multiplyScalar(0.6);
  upV.set(0, 1, 0).applyQuaternion(veh.q); rtV.set(-1, 0, 0).applyQuaternion(veh.q);
  const sp = Math.abs(replaying ? pose.speed : veh.speed), budget = Q.particles;
  for (let k = 0; k < 4; k++) {
    const w = veh.wheels[k];
    if (!replaying && !w.contact) { skids.lift(k); continue; }
    tmpV.copy(w.mount).applyQuaternion(veh.q).add(veh.pos).addScaledVector(upV, -(w.len + veh.r * 0.9));
    const surf = replaying ? (Math.abs(world.lateral(tmpV.x, tmpV.z, world.nearestIdx(tmpV.x, tmpV.z, carIdx, 10))) < world.hw ? loc.surface : 'grass') : w.surf;
    const slip = replaying ? Math.abs(pose.steer) * sp * 0.25 : w.slip;
    const loose = surf !== 'tarmac';
    let inten = loose ? clamp(sp / 28, 0, 1) * 0.55 + clamp(slip / 7, 0, 1) * 0.8 : clamp((slip - 3) / 5, 0, 1);
    if (surf === 'grass') inten *= 0.4;
    inten *= w.front ? 0.45 : 1;
    if (particles.count < budget) {
      emit[k] += inten * (loose ? 20 : 26) * dt;
      while (emit[k] >= 1) {
        emit[k] -= 1;
        const snow = surf === 'snow' || surf === 'snowbank' || (loc.surface === 'snow' && surf === 'verge');
        const c = !loose ? smokeC : snow ? snowC : dustC;
        const back = -0.12;
        particles.spawn(tmpV.x + (Math.random() - 0.5) * 0.6, tmpV.y + 0.25, tmpV.z + (Math.random() - 0.5) * 0.6,
          veh.vel.x * back + (Math.random() - 0.5) * 2.5, 0.6 + Math.random() * 1.8, veh.vel.z * back + (Math.random() - 0.5) * 2.5,
          snow ? 1.1 + Math.random() * 0.8 : loose ? 2.2 + Math.random() * 2.2 : 1.6 + Math.random(),
          0.7, snow ? 3.5 : loose ? 5 + Math.random() * 4 : 3.5, snow ? 0.55 : loose ? 0.38 : 0.3, c, 0);
      }
      if (loose && !w.front && surf !== 'grass' && surf !== 'snowbank') {
        debrisEmit[k] += clamp((slip + sp * 0.15) / 8, 0, 1.5) * 14 * dt;
        while (debrisEmit[k] >= 1) {
          debrisEmit[k] -= 1;
          particles.spawn(tmpV.x, tmpV.y + 0.15, tmpV.z, veh.vel.x * 0.3 + (Math.random() - 0.5) * 3, 2 + Math.random() * 3.5, veh.vel.z * 0.3 + (Math.random() - 0.5) * 3, 1.4, 0.06, 0.06, 1, debrisC, 1);
        }
      }
    }
    if (replaying) continue;
    // tyre marks
    let a = 0;
    if (loose && sp > 2 && surf !== 'grass') { a = 0.16 + clamp(slip / 8, 0, 0.4); skidC.set(loc.surface === 'snow' ? '#7f766c' : loc.road.dark).multiplyScalar(0.75); }
    else if (!loose && slip > 3.5) { a = clamp((slip - 3.5) / 6, 0, 0.75); skidC.set('#0c0c0c'); }
    else if (surf === 'grass' && sp > 2) { a = 0.3; skidC.set(loc.col.g1).multiplyScalar(0.45); }
    if (a > 0) skids.add(k, tmpV.x, world.surfaceY(tmpV.x, tmpV.z, carIdx) + 0.035, tmpV.z, rtV.x, rtV.z, veh.dims.tw * 0.9, skidC, a);
    else skids.lift(k);
  }
  skids.flush();
}

// ---------------- main loop ----------------
let last = performance.now(), ftAcc = 0, ftN = 0, adaptT = 0, goodSecs = 0, hudT = 0;
const steerIn = { steer: 0, throttle: 0, brake: 0, hb: false, hold: false };

// 2D mode: the cars are flat pictures, except on board, where you sit inside the model
const carPic = new CarPicture(scene, LAYER_CAR), ghostPic = new CarPicture(scene, LAYER_GHOST, 384, true);
for (const l of [sun, hemi]) { l.layers.enable(LAYER_CAR); l.layers.enable(LAYER_GHOST); }
function drawCars() {
  const on = isDrawn(), shadows = [sun.shadow, headL[0].shadow];
  const aboard = photo || state === 'menu' || state === 'results' ? false : state === 'replay' ? replay && Math.floor((pose.s + 40) / 130) % 6 === 2 : CAMS[camNow()].t === 'mount';
  for (const l of headL) { l.layers.enable(LAYER_CAR); l.layers.enable(LAYER_GHOST); }
  for (const s of shadows) s.camera.layers.mask = on ? 1 | 1 << LAYER_CAR | 1 << LAYER_HIDDEN : 1;
  carPic.use(carMesh.root, on && !aboard); ghostPic.use(ghostMesh ? ghostMesh.root : null, on && !!ghostMesh);
  if (!on) return;
  carPic.draw(renderer, camera, veh.dims, shadows);
  if (ghostMesh && ghostMesh.root.visible) ghostPic.draw(renderer, camera, ghostMesh.dims || veh.dims, shadows); else ghostPic.mesh.visible = false;
}

let manual = false, menuV = [8.2, 0.7, 0.9, 46];
function frame(now) {
  if (S.fpsCap && now - last < 1000 / S.fpsCap - 1.5) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  // one frame at a time on the graphics card: while the last one is still being drawn, this one only moves the game on.
  // Without this a slow graphics chip queues frames up until the browser stops for about a second to catch up.
  if (gpuBusy && now - gpuBusy > 400) gpuBusy = 0;
  if (!manual) tick(dt, !gpuBusy);
}
let gpuBusy = 0;
function tick(dt, draw) {
  clockT += dt;
  blurU.value = S.blur !== false && (state === 'race' || state === 'finished') && !paused && veh ? clamp((Math.abs(veh.speed) - 16) / 45, 0, 1) * (inCar() ? 0.03 : 0.075) : 0;
  input.update(dt); tyreTick(dt); audio.setInside(!isFlat() && !photo && state !== 'menu' && inCar());
  if (window.RallyExtras) RallyExtras.setInside(!isFlat() && state !== 'menu' && !photo && inCar() && !/back|rear/i.test((CAMS[camNow()] || {}).name || '') && !camTurn.yaw);
  const loc = world.loc;
  if (!world.T || !veh || building) { if (draw) pipeline.render(); return; }

  if (state === 'replay' && !paused) {
    replay.t = Math.max(0, replay.t + dt * (replay.hold ? 0 : RATES[replay.ri ?? 2]) + dt * (replay.scrub || 0));
    if (!samplePose(replay.data, 20, replay.t, pose)) { endReplay(); }
    else {
      veh.pos.copy(pose.p); veh.q.copy(pose.q); veh.vel.set(0, 0, 0);
      carIdx = world.nearestIdx(pose.p.x, pose.p.z, carIdx, 30);
      for (const w of veh.wheels) { w.vl = pose.speed; w.len = veh.rest - 0.13; w.contact = true; }
      veh.vel.copy(tmpV.set(0, 0, pose.speed).applyQuaternion(pose.q));
      syncCar(dt, pose.steer); wheelFx(dt, true);
      flyDrone(dt); replayCamera(dt);
    }
  } else if (!paused && state !== 'boot') {
    // inputs for this frame
    steerIn.hold = state !== 'race';
    if (state === 'race' && tyreT) { steerIn.steer = 0; steerIn.throttle = 0; steerIn.brake = 1; steerIn.hb = true; }
    else if (state === 'race') { steerIn.steer = input.steer; steerIn.throttle = input.throttle; steerIn.brake = input.brake; steerIn.hb = input.hb; }
    else if (state === 'countdown') { steerIn.steer = input.steer; steerIn.throttle = input.throttle; steerIn.brake = 1; steerIn.hb = true; }
    else if (state === 'finished' || state === 'results') { steerIn.steer = 0; steerIn.throttle = 0; steerIn.brake = 0.35; steerIn.hb = false; }
    else { steerIn.steer = 0; steerIn.throttle = 0; steerIn.brake = 1; steerIn.hb = true; }
    restorePhysics();
    carIdx = world.nearestIdx(veh.pos.x, veh.pos.z, carIdx, 40);
    const gy = world.height(veh.pos.x, veh.pos.z);
    if (!Number.isFinite(veh.pos.y + veh.vel.y + veh.ang.y) || veh.pos.y < gy - 3 || veh.pos.y > gy + 80) {
      if (state === 'menu') placeAtStart(); else resetCar(state === 'race' ? 5 : 0);
    }
    veh.prepare(dt, steerIn, world, carIdx);
    acc += dt;
    let steps = 0;
    if (!ip.started) { ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); ip.started = true; }
    while (acc >= DT && steps < 40) { ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); veh.step(DT, world); acc -= DT; steps++; }
    if (steps >= 40) acc = 0;
    const hit = Math.max(world.collide(veh), world.trafficHit(veh), law && state === 'race' ? law.hit(veh) : 0);
    showInterpolated();
    if (hit > 3) { rumble(hit / 14, 180); audio.impact(hit); if (life) life.impact(hit); rig.shake = Math.min(3, rig.shake + hit * 0.15); }
    // suspension jolts feed the camera shake
    let jolt = 0; for (const w of veh.wheels) jolt = Math.max(jolt, Math.abs(w.compVel));
    rig.shake = Math.min(3, rig.shake + Math.max(0, jolt - 0.6) * 0.04 + veh.scrape * 2); if (jolt > 2.4 && state === 'race') rumble(jolt / 7, 90);
    syncCar(dt);
    if (state !== 'menu') wheelFx(dt, false);

    if (state === 'countdown') {
      cdT -= dt;
      const n = Math.ceil(cdT - 0.6);
      if (n < lastBeep && n >= 1 && n <= 3) { lastBeep = n; audio.beep(660, 0.16); showMsg(String(n), 0); }
      if (cdT <= 0.6) { state = 'race'; audio.beep(1320, 0.35); showMsg('GO', 700); }
    } else if (state === 'race') {
      race.t += dt;
      const sp = Math.abs(veh.speed); race.top = Math.max(race.top, sp);
      const s = world.along(veh.pos.x, veh.pos.z, carIdx);
      if (Math.abs(s - race.s) < 30) race.s = Math.max(race.s, s);
      recT += dt;
      while (recT >= 0.05) { recT -= 0.05; rec.push(race.t, veh.pos.x, veh.pos.y, veh.pos.z, veh.q.x, veh.q.y, veh.q.z, veh.q.w, veh.steerAngle, veh.speed, race.s); }
      for (let k = race.splits.length; k < world.splits.length; k++) {
        if (race.s >= world.splits[k]) {
          const t = race.t + race.pen; race.splits.push(t);
          const b = race.best || bestFor(stageKey());
          if (b && b.splits && b.splits[k] != null) { const d = t - b.splits[k]; $('hDelta').innerHTML = `<span class="${d <= 0 ? 'good' : 'bad'}">${fmtD(d)}</span>`; showMsg(`<span class="${d <= 0 ? 'good' : 'bad'}">${fmtD(d)}</span><small>SPLIT ${k + 1}</small>`, 1600); }
          else if (field) { const q = field.place(world.splits[k], t); $('hDelta').innerHTML = `<span class="${q.p === 1 ? 'good' : 'bad'}">${q.p === 1 ? 'Leading' : '+' + q.lead.toFixed(2)}</span>`; showMsg(`P${q.p}<small>SPLIT ${k + 1} · ${q.p === 1 ? 'FASTEST SO FAR' : '+' + q.lead.toFixed(2) + ' TO THE LEADER'}</small>`, 1800); }
          else showMsg(`${fmt(t)}<small>SPLIT ${k + 1}</small>`, 1600);
        } else break;
      }
      updateNotes(race.s, sp);
      if (field && (posT -= dt) <= 0 && race.s > world.startS + 60) { posT = 0.3; const q = field.place(race.s, race.t + race.pen); $('hPos').innerHTML = `<b>P${q.p}</b><span>of ${q.of}</span><i>${q.p === 1 ? 'Leading' : '+' + q.ahead.toFixed(1) + ' to P' + (q.p - 1)}</i>`; }
      if (race.s >= world.finishS) finishRace();
      // stuck, flipped or drowned
      const up = tmpV.set(0, 1, 0).applyQuaternion(veh.q).y;
      if ((up < 0.35 && sp < 2) || (world.wl > -1e8 && veh.pos.y < world.wl - 0.3)) { flipT += dt; if (flipT > 2.2) resetCar(5); } else flipT = 0;
      // out of bounds: well off the stage for a moment (or far off at once) puts the car back on the road, with the usual penalty
      { const off = Math.abs(world.lateral(veh.pos.x, veh.pos.z, carIdx)) - world.hw; if (off > 30 || (off > 14 && (oobT += dt) > 1.5)) { oobT = 0; resetCar(5); showMsg('<small>OFF THE STAGE · BACK ON THE ROAD +5 s</small>', 1600); } else if (off <= 14) oobT = 0; }
      if (ghost) {
        if (samplePose(ghost.g, ghost.rate || 10, race.t, pose)) {
          ghostMesh.root.visible = true; ghostMesh.root.position.copy(pose.p); ghostMesh.root.quaternion.copy(pose.q);
          for (const w of ghostMesh.wheels) w.spin.rotation.x += pose.speed / 0.33 * dt;
          $('hGhost').style.left = clamp((pose.s - world.startS) / (world.finishS - world.startS) * 100, 0, 100) + '%';
        } else ghostMesh.root.visible = false;
      }
    } else if (state === 'finished') finT += dt;

    flyDrone(dt);
    if (law && ['race', 'finished', 'results'].includes(state)) law.tick(dt, camera, state === 'race');
    if (guns && state === 'race') guns.tick(dt, input.fire);
    // camera
    if (state === 'menu') {
      rig.orbit += dt * 0.12;
      const V = { stage: [9.4, 1.9, 0.5, 42], champ: [15, 6.2, 0.2, 40], car: [6.6, 0.55, 0.05, 36], opts: [11, 3.4, 0.3, 40] }[$('title').hidden ? menuTab : 'title'] || [8.2, 0.7, 0.9, 46], p = veh.pos, k = Math.min(1, dt * 2.4); menuV = menuV.map((v, i) => v + (V[i] - v) * k); const a = rig.orbit, sz = Math.max(1, veh.dims.L / 4.4), r = menuV[0] * sz;
      camera.position.set(p.x + Math.sin(a) * r, p.y + menuV[1] * sz + Math.sin(a * 0.7) * 0.3, p.z + Math.cos(a) * r);
      const g = world.height(camera.position.x, camera.position.z) + 0.6; if (camera.position.y < g) camera.position.y = g;
      camera.lookAt(p.x, p.y + menuV[2], p.z); rig.setFov(menuV[3]); clearView(world, camera.position, p);
    } else if (state === 'results') {
      rig.orbit += dt * 0.1;
      const p = veh.pos; camera.position.set(p.x + Math.sin(rig.orbit) * 9, p.y + 2.5, p.z + Math.cos(rig.orbit) * 9); camera.lookAt(p); rig.setFov(45);
    } else if (state === 'countdown' && cdT > 3.6 && flyT > 0 && world.X) {
      const u = (cdT - 3.6) / flyT, i0 = clamp(Math.round(world.startS / 2), 0, world.n - 1), i = clamp(i0 + Math.round((20 + 260 * u) / 2), 0, world.n - 1), j = clamp(i - 30, 0, world.n - 1);
      const x = world.X[i], z = world.Z[i], y = world.height(x, z) + 9 + 22 * u;
      camera.position.set(x, y, z); camera.lookAt(world.X[j], world.height(world.X[j], world.Z[j]) + 1, world.Z[j]); rig.setFov(50); rig.init = false;
      if (input.keys.has('Space') || input.throttle > 0.5) cdT = Math.min(cdT, 3.6); // throttle or Space skips it
    } else { rig.update(dt, camNow()); if (!isFlat() && ['race', 'countdown', 'finished'].includes(state)) turnCamera(dt); }
    if (testLook) { camera.lookAt(camera.position.x + testLook[0], camera.position.y + testLook[1], camera.position.z + testLook[2]); rig.setFov(testLook[3] || camera.fov); }
  } else if (paused && !rig.init && state !== 'replay') rig.update(1, camNow()); // show a camera picked in the pause menu
  else if (photo) {
    const o = photoCam, p = _cv.copy(veh.pos).add(o.off);
    if (o.free) { camera.position.copy(p); camera.position.y += 1.2; camera.lookAt(p.x - Math.sin(o.yaw) * Math.cos(o.pitch), p.y + 1.2 - Math.sin(o.pitch), p.z - Math.cos(o.yaw) * Math.cos(o.pitch)); }
    else {
      camera.position.set(p.x + Math.sin(o.yaw) * Math.cos(o.pitch) * o.dist, p.y + Math.sin(o.pitch) * o.dist + 0.4, p.z + Math.cos(o.yaw) * Math.cos(o.pitch) * o.dist);
      const g = world.height(camera.position.x, camera.position.z) + 0.3; if (camera.position.y < g) camera.position.y = g;
      camera.lookAt(p.x, p.y + 0.3, p.z);
    }
    if (o.roll) camera.rotateZ(o.roll);
    rig.setFov(o.fov);
  }

  if (window.__apexCam) { camera.position.fromArray(window.__apexCam.pos); camera.lookAt(...window.__apexCam.look); rig.setFov(35); }
  // menu framing: push the car into the space right of the panel
  const panelW = state === 'menu' && !$('menu').hidden ? $('menu').offsetWidth : 0;
  if (state === 'menu' && innerWidth > 1000) camera.setViewOffset(innerWidth, innerHeight, -panelW * 0.5, 0, innerWidth, innerHeight);
  else if (state === 'menu') camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.2, innerWidth, innerHeight);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();

  if (isFlat()) {
    const fw = _v1.set(0, 0, 1).applyQuaternion(veh.q), q = { pos: veh.pos, yaw: Math.atan2(fw.x, fw.z), speed: veh.speed, vel: veh.vel };
    if (state === 'replay') q.speed = pose.speed;
    const still = state === 'menu' || state === 'results', i = Math.min(world.n - 1, carIdx + 6 + Math.round(Math.abs(q.speed) * 0.35));
    const off = state !== 'menu' ? null : innerWidth > 1000 ? [-panelW * 0.5, 0] : [0, innerHeight * 0.2];
    if (!paused || photo || !flat.init) flat.update(dt, flatView(), q, { state: photo ? 'photo' : still ? 'menu' : 'drive', roadYaw: world.HD[i], shake: still || photo ? 0 : rig.shake,
      scale: Math.max(1, veh.dims.L / 4.2), spin: photo ? photoCam.yaw : world.HD[carIdx] + Math.sin(rig.orbit * 0.5) * 0.5, zoom: photoCam.dist }, innerWidth / innerHeight, off);
    if (state === 'replay') $('replayCam').textContent = '2D · ' + flatView().name;
  }

  // sun & shadow follow the car, snapped to texels to stop shimmering
  const mid = isFlat() ? flat.focus : veh.pos, texel = 2 * sun.shadow.camera.right / sun.shadow.mapSize.x;
  const tx = Math.round(mid.x / texel) * texel, tz = Math.round(mid.z / texel) * texel;
  sun.target.position.set(tx, veh.pos.y, tz);
  world.shadowC.value.set(tx, tz); world.shadowR.value = sun.shadow.camera.right;
  fogU.base.value += ((veh.pos.y - 12) - fogU.base.value) * Math.min(1, dt * 0.5);
  sun.position.copy(sun.target.position).addScaledVector(lightDir, 400);
  sun.target.updateMatrixWorld();

  if (!paused || photo) particles.update(dt, world);
  if (isFlat()) snowfall.cam.value.copy(flat.focus).setY(flat.focus.y + 20); else snowfall.cam.value.copy(camera.position); snowfall.time.value = clockT; rain.cam.value.copy(camera.position); rain.time.value = clockT;
  world.update(clockT, camera);
  if (!paused || photo) {
    const ps = race && state !== 'menu' ? race.s : world.startS ?? 0;
    world.updateTraffic(state === 'replay' ? 0 : dt, ps, world.T ? world.lateral(veh.pos.x, veh.pos.z, carIdx) : 0, veh ? veh.speed : 0, veh.pos.x, veh.pos.z);
  }
  sky.position.copy(camera.position); clouds.mesh.position.copy(camera.position);
  if (northern) northern.position.copy(camera.position); stars.position.copy(camera.position); sunMoon.update(camera);
  audio.update(veh, dt, state === 'race' || state === 'countdown' || state === 'finished' || state === 'replay');

  // HUD
  if (!$('hud').hidden) {
    const sp = Math.abs(veh.speed), t = race ? race.t + race.pen : 0;
    $('hTime').textContent = fmt(t);
    $('hSpd').textContent = S.units === 'mph' ? Math.round(sp * 2.237) : Math.round(sp * 3.6);
    $('hGear').textContent = veh.gear === -1 ? 'R' : veh.gear;
    const rp = clamp((veh.rpm - 900) / (veh.redline - 900), 0, 1);
    const arc = $('hRpmArc'); arc.style.strokeDashoffset = 100 - rp * 100;
    // shift lights: green, then amber, then red; all red at the limiter
    const lit = Math.round(rp * 10), cells = $('hShift').children;
    for (let k = 0; k < 10; k++) cells[k].className = rp > 0.96 ? 'r' : k < lit ? (k < 5 ? 'g' : k < 8 ? 'a' : 'r') : '';
    if (race) $('hBar').style.width = clamp((race.s - world.startS) / (world.finishS - world.startS) * 100, 0, 100) + '%';
    hudT += dt;
    if (hudT > 0.1) {
      const col = t => t < 0.45 ? '#5aa9ff' : t < 0.55 ? '#8fd0ff' : t <= 0.9 ? '#3fd07a' : t < 1.05 ? '#ffb000' : '#ff4b4b';
      for (let k = 0; k < 4; k++) $('hT' + k).setAttribute('fill', col(veh.wheels[k].temp - veh.wheels[k].tempOff));
      const bt = Math.max(veh.brakeT[0], veh.brakeT[1]);
      $('hBrk').textContent = veh.fade < 0.97 ? 'Brakes fading' : bt > 0.45 ? 'Brakes hot' : 'Brakes OK';
      $('hBrk').style.color = veh.fade < 0.97 ? 'var(--bad)' : bt > 0.45 ? '#ffb000' : '';
      soundAction(); $('hDmg').textContent = veh.damage > 0.005 ? `Damage ${Math.round(veh.damage * 100)}%` : 'No damage';
      $('hDmg').style.color = veh.damage > 0.1 ? 'var(--bad)' : '';
    }
    if (hudT > 0.1 && mini) { hudT = 0; const [a, b] = mini.f(veh.pos.x, veh.pos.z); const c = $('hMiniC'); c.setAttribute('cx', a); c.setAttribute('cy', b); if (ghost && ghostMesh.root.visible) { const [ga, gb] = mini.f(ghostMesh.root.position.x, ghostMesh.root.position.z); $('hMiniG').setAttribute('cx', ga); $('hMiniG').setAttribute('cy', gb); } else $('hMiniG').setAttribute('cx', -20); }
  }

  if (!draw) return;
  drawCars();
  pipeline.render();
  if (renderer.backend.isWebGPUBackend && !manual) { const t = gpuBusy = performance.now(); renderer.backend.device.queue.onSubmittedWorkDone().then(() => { if (gpuBusy === t) gpuBusy = 0; }, () => { gpuBusy = 0; }); }
  Looks && Looks.frame(renderer.domElement); // Lemo-Opuscar film look, drawn over the frame just rendered

  // adaptive resolution: hold frame rate by trading pixels
  ftAcc += dt; ftN++; adaptT += dt;
  if (adaptT > 1) {
    const avg = ftAcc / ftN; ftAcc = 0; ftN = 0; adaptT = 0;
    fpsNow = Math.round(1 / avg);
    if ($('hFps')) $('hFps').textContent = `${fpsNow} fps · ${renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'} · ${Math.round(pr * 100)}% res · ${Q.label}${autoSteps ? ' (auto-lowered)' : ''}`;
    if (avg > 1 / 40 && pr <= 0.65 && S.quality === 'auto' && state !== 'menu') { if (++slowSecs >= 2) { slowSecs = 0; if (['race', 'countdown', 'finished'].includes(state)) pendingStep = true; else stepDown(); } } else slowSecs = 0; // a lighter tier rebuilds the shaders: wait for the next stage
    // resolution: every change reallocates the render targets (a hitch) and visibly pumps sharpness, so change
    // only after two slow seconds in a row, climb back only after eight good ones, and never straight after a drop
    sinceRes++;
    // during a stage it only ever steps down, in bigger steps and at most every six seconds, so it settles at once instead of
    // pumping up and down (each change is a hitch); it climbs back between stages, while the next one loads
    // the resolution is never changed in the middle of a stage: on a slow machine that was a black frame and up to a second's freeze.
    // a slow stage is remembered, and the next one loads a step lower (and a fast one a step higher)
    if (avg > 1 / 50 && state !== 'menu' && document.visibilityState === 'visible' && !manual) { if (++slowRes >= 3) { slowStage = true; slowRes = 0; goodSecs = 0; } }
    else if (avg < 1 / 58) { slowRes = 0; goodSecs++; }
    else { slowRes = 0; goodSecs = Math.max(0, goodSecs - 2); }
  }
}

let autoNext = false; let fpsNow = 0, slowSecs = 0, autoSteps = 0, slowRes = 0, sinceRes = 99, pendingStep = false, slowStage = false;
function stepDown() {
  if (Q.ao) { Q.ao = false; Q.fxaa = true; Q.msaa = 0; makePipeline(); }
  else if (Q.bloom) { Q.bloom = false; makePipeline(); }
  else if (Q.shrubD > 0) { Q.shrubD = 0; world.shrubD.value = 0.01; Q.treeLod = Math.max(50, Q.treeLod * 0.6); if (!isFlat()) world.lodD.value = Q.treeLod; } // undergrowth off, near tree models closer in
  else if (world.grass && world.grass.visible) world.grass.visible = false;
  else if (Q.shadow > 1024) { Q.shadow = 1024; Q.shadowR = 32; setupShadow(); }
  else return;
  Q.label = Q.label.replace(/ \(lighter\)$/, '') + ' (lighter)';
  autoSteps++;
}

// ---------------- photo mode input ----------------
const photoCam = { yaw: 0.8, pitch: 0.25, dist: 8, fov: 40, roll: 0, free: false, off: new THREE.Vector3() };
const ptrs = new Map(); let pinch0 = 0;
renderer.domElement.addEventListener('pointerdown', e => { if (!photo) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => {
  if (!photo || !ptrs.has(e.pointerId)) return;
  const p = ptrs.get(e.pointerId);
  if (ptrs.size === 1) { photoCam.yaw -= (e.clientX - p.x) * 0.006; photoCam.pitch = clamp(photoCam.pitch + (e.clientY - p.y) * 0.004, -0.05, 1.4); }
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) photoCam.dist = clamp(photoCam.dist * pinch0 / d, 3, 40); pinch0 = d; }
});
const ptrUp = e => { ptrs.delete(e.pointerId); pinch0 = 0; };
renderer.domElement.addEventListener('pointerup', ptrUp); renderer.domElement.addEventListener('pointercancel', ptrUp);
renderer.domElement.addEventListener('wheel', e => { if (!photo) return; e.preventDefault(); photoCam.dist = clamp(photoCam.dist * (1 + Math.sign(e.deltaY) * 0.08), 3, 40); }, { passive: false });

// ---------------- menu ----------------
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let setTab = 'gfx', camGroup = null;
const SETS = makeSettings({ S, store, LEVELS, TIMES, Q: () => Q, ...{
  hills: v => { S.hills = v; saveSettings(); scheduleLoad(); }, scen: v => { S.scenery = v ? 'own' : 'apex'; saveSettings(); if (stageRec && stageRec.kit) scheduleLoad(); },
  override: (o, build) => { Object.assign(S.gfxo, o); refreshQ(build); }, setQuality: k => { S.quality = k; S.gfxo = {}; S.autoAt = null; refreshQ(true); }, resetGfx: () => { S.gfxo = {}; S.pic = { b: 100, c: 100, s: 100, v: 1 }; S.glare = 1; S.wxK = 1; S.blur = true; S.fpsCap = 0; useLook('off'); grade(); refreshQ(true); },
  setTime: v => { S.time = v; if (!world.T) return; applyAtmosphere(); if (groundKey() !== stageGround) { if (state === 'menu') scheduleLoad(); else showMsg('<small>GROUND AND GRIP CHANGE ON THE NEXT STAGE</small>', 1800); } },
  setMode: v => { if (!building) setMode(v); }, setLite: async v => { S.liteCars = v; saveSettings(); await spawnCar(); }, voice: () => { audio.voice = S.voice; audio.setMuted(!S.sound); if (!S.voice) audio.stopVoice(); }, fps: () => { $('hFps').hidden = !S.showFps; }, reload: () => { saveSettings(); store.set('starting', 0); location.reload(); },
  glare: () => { window.RallyGlare = S.glare ?? 1; }, weather: () => applyWeather(), grade: () => grade(), looks: () => Looks ? Looks.list.map(l => [l.id, String(l.num).padStart(2, '0') + ' · ' + l.name]) : [], useLook: v => useLook(v),
  camGroups: () => is2D() ? [...CAM_GROUPS, 'Flat map'] : CAM_GROUPS, camGroup: () => camGroup || camAll()[camIdx()].group, setCamGroup: g => { camGroup = g; const i = camAll().findIndex(c => c.group === g); if (i >= 0) setCam(i); }, camList: () => { const g = camGroup || camAll()[camIdx()].group; return camAll().map((c, i) => [i, c.name, c.group]).filter(c => c[2] === g); }, camAt: () => camIdx(), setCam: i => setCam(i), firstView: () => { camGroup = null; firstView(); },
  mix: () => audio.setMix(S.snd), mus: () => { score.setMix(S.mus); saveSettings(); }, soundTestAll: () => soundTestSheet(), soundTest: () => { audio.init(); audio.setMix(S.snd); audio.test(); }, soundReset: () => { S.snd = { ...SOUND_DEFAULTS }; audio.setMix(S.snd); }, voices: () => audio.voices().map(v => [v.name, v.name]), say: () => audio.say('Voice check. Left three, long.', true),
  bindPad: () => openBind('pad'), bindKeys: () => openBind('key'), rumble: (k, ms) => rumble(k, ms), touch: () => touchLook(), acc: () => accLook(), hudOff: () => hudOff, setHud: v => { hudOff = !v; $('hud').classList.toggle('off', hudOff); }, units: () => { $('hUnit').textContent = S.units === 'mph' ? 'MPH' : 'KM/H'; },
  offline: () => off.get(), offlineDel: () => off.del(), offlineText: () => off.text(), saveOut: () => saveOut(), saveIn: () => saveIn(), info: () => credits(INFO()), credits: () => credits(CREDITS), controls: () => credits(CONTROLS()),
  resetAll: () => ask('Reset everything?', 'Every setting goes back to its default. Your best times, ghosts and downloaded stages are kept.', 'Reset', 'Keep mine', () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('apexrallyxbeta.') && !/^apexrallyxbeta\.(best\.|ghostKeys|offline|season|moved)/.test(k)) localStorage.removeItem(k); } catch (e) { /* blocked */ } leaving = true; location.reload(); }) } });
const camAll = () => is2D() ? ALL2D : CAMS, camIdx = () => is2D() ? S.v2 : S.cam;
const rowsOf = tab => SETS.filter(x => x.tab === tab), itemOf = el => SETS.find(x => x.id === el.dataset.id && x.tab === el.dataset.tab);
function change(el, d) { const it = itemOf(el); if (!it) return; if (it.act) { it.act(); return; } step(it, d); saveSettings(); drawSets(); const again = document.querySelector(`.set[data-id="${it.id}"][data-tab="${it.tab}"]`); if (again && padUI()?.contains(again)) padSetFocus(again, true); renderSelInfo(); }
function drawSets() {
  $('stageSet').innerHTML = rowsOf('stage').map(rowHTML).join(''); $('carSet').innerHTML = rowsOf('car').map(rowHTML).join(''); $('pSets').innerHTML = rowsOf('pause').map(rowHTML).join('');
  $('setTabs').innerHTML = TABS.map(([k, n]) => `<button data-s="${k}" class="${k === setTab ? 'on' : ''}">${n}</button>`).join(''); const top = $('setList').scrollTop; let g = null; $('setList').innerHTML = rowsOf(setTab).map(it => (it.group !== g ? `<h4 class="setg">${g = it.group}</h4>` : '') + rowHTML(it)).join(''); $('setList').scrollTop = top; if (!$('setNote').firstElementChild.textContent) note($('setList').querySelector('.set'));
}
function note(el) { const it = el && el.classList?.contains('set') && el.dataset.id && itemOf(el), b = $('setNote'); if (!it || !$('setList').contains(el)) return; b.firstElementChild.textContent = it.n; b.lastElementChild.textContent = typeof it.note === 'function' ? it.note() : it.note || ''; }
for (const id of ['stageSet', 'carSet', 'pSets', 'setList']) $(id).addEventListener('click', e => { const b = e.target.closest('.set'); if (!b) return; padSetFocus(b, true); const A = [...b.querySelectorAll('.sv > i')]; change(b, e.target.closest('.sv > i') === A[0] ? -1 : 1); });
$('setTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setTab = b.dataset.s; $('setNote').firstElementChild.textContent = ''; drawSets(); $('setList').scrollTop = 0; });
const renderTod = () => drawSets(), renderQ = () => drawSets(), renderCams = () => drawSets(), renderModes = () => drawSets(), renderLevel = () => drawSets(), syncChips = () => { drawSets(); $('hUnit').textContent = S.units === 'mph' ? 'MPH' : 'KM/H'; };
function refreshQ(build) {
  saveSettings(); qKey = S.quality === 'auto' ? autoQ() : QUALITY[S.quality] ? S.quality : 'low'; Q = makeQ(qKey); autoSteps = 0; prMax = prFor(Q); pr = prMax;
  makePipeline(); setupShadow(); clouds.build(Q.clouds || 1); if (world.T) { world.shrubD.value = Q.shrubD || 0.01; if (!isFlat()) world.lodD.value = Q.treeLod; applyAtmosphere(); } if (build) scheduleLoad();
}
const CVM = { off: null, protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] };
function grade() {
  userU.value.set(Math.pow(100 / S.pic.b, 1.4), S.pic.c / 100, S.pic.s / 100); vigU.value = (S.pic.v ?? 1) ? 0.32 : 0; const m = CVM[S.acc.cv], I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  if (!m) for (let r = 0; r < 3; r++) cvU[r].value.set(I[r * 3], I[r * 3 + 1], I[r * 3 + 2]); else { const E = S.acc.cv === 'tritan' ? [1, 0, 0.7, 0, 1, 0.7, 0, 0, 0] : [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1], D = I.map((v, k) => v - m[k]); for (let r = 0; r < 3; r++) cvU[r].value.set(...[0, 1, 2].map(c => I[r * 3 + c] + E[r * 3] * D[c] + E[r * 3 + 1] * D[3 + c] + E[r * 3 + 2] * D[6 + c])); }
}
function applyWeather() { const k = S.wxK ?? 1; snowfall.points.count = Math.round((isTouch ? 2000 : 4000) * k); rain.points.count = Math.round((isTouch ? 3000 : 6000) * k); }
function touchLook() { const r = document.documentElement.style; r.setProperty('--tb', S.tc.size / 100 * (innerWidth < 430 ? 0.8 : Math.min(innerWidth, innerHeight) > 700 ? 1.15 : 1)); r.setProperty('--to', S.tc.op / 100); $('touch').classList.toggle('stick', S.tc.mode === 'stick'); $('touch').classList.toggle('left', !!S.tc.left); }
function accLook() { const r = document.documentElement.style, b = document.body.classList; r.setProperty('--txt', S.acc.txt); r.setProperty('--hud', S.acc.hud); b.toggle('hv', !!S.acc.hv); b.toggle('still', !!S.acc.still); window.RallyFlash = S.acc.flash; rimU.value = S.acc.hv ? 1.5 : 0.22; world.hvU && (world.hvU.value = S.acc.hv ? 1 : 0); }

function renderMenu() { renderRotd(); renderDuty(); renderGarage(); renderChamp(); goLabel(); renderLocs(); renderStageList(); renderCls(); renderCars(); renderStats(); syncChips(); renderSelInfo(); }
const CODE = { wva: 'WV', oh: 'OH', ri: 'RI', vt: 'VT', sd: 'SD', wy: 'WY', hi: 'HI', de: 'DE', dc: 'DC', gl: 'GRL', aq: 'ATA', nh: 'NH', wvi: 'I-64', chs: 'CRW', cln: 'CLN', isl: 'ISL', swe: 'SWE', fin: 'FIN', mon: 'MCO', wal: 'WAL', ken: 'KEN', gre: 'GRC', jap: 'JPN', chl: 'CHL', sar: 'SAR', me: 'ME', ms: 'MS', mt: 'MT', ne: 'NE', pr: 'PR', mex: 'MEX', por: 'POR', aus: 'AUS', sco: 'SCO', nor: 'NOR', cro: 'CRO', arg: 'ARG', nzl: 'NZL', mar: 'MAR', can: 'CAN', ita: 'ITA', irl: 'IRL', egy: 'EGY', bra: 'BRA', sui: 'SUI', fra: 'FRA', tha: 'THA', mtn: 'MTN', usa: 'GOLF', ufl: 'FL', uaz: 'AZ', uco: 'CO', uak: 'AK', uhi: 'HI', offr: 'OFF', fan: 'FAN' };
function renderLocs() {
  const q = ($('locFind') ? $('locFind').value : '').trim().toLowerCase();
  const item = (l, i) => (l.real === true && !REAL[l.dir || 'wv']) || (l.real === 'interstate' && !WVI) || (q && !(l.name + ' ' + l.title).toLowerCase().includes(q)) ? '' : `<button class="loc${i === S.loc ? ' on' : ''}" data-i="${i}"><i data-c="${CODE[l.id] || l.id.toUpperCase()}" style="background-image:url(tex/s/${(GROUND[l.id] || [])[4] || 'wgravel'}_c.webp);background-color:${l.road.base}"></i><b>${l.name}</b><small>${l.real === 'interstate' && WVI ? WVI.length + ' real runs · no speed limit' : l.title}</small></button>`;
  const grp = (g) => LOCATIONS.map((l, i) => (l.grp || 'world') === g ? item(l, i) : '').join('');
  const a = grp('world'), b = grp('real');
  $('locList').innerHTML = (a ? `<div class="grpH">World rallies</div>${a}` : '') + (b ? `<div class="grpH">Real roads from the map</div>${b}` : '') || '<div class="grpH">Nothing matches that</div>';
}
function renderCounties() {
  if (!WV) return; $('ctyName').textContent = WV[S.county].county;
  const q = $('countyFind').value.trim().toLowerCase();
  $('countyList').innerHTML = WV.map((c, i) => !q || c.county.toLowerCase().includes(q) ? `<button class="chip${i === S.county ? ' on' : ''}" data-c="${i}">${esc(c.county)}</button>` : '').join('');
}
const setCounty = i => { S.county = (i + WV.length) % WV.length; S.stage = 0; saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); };
function renderStageList() {
  const loc = LOCATIONS[S.loc], wv = isWV() && WV, gen = genSet(), wvi = isWVI() && WVI;
  const tag = (st) => { const s = SOURCES[st.src || 'apex']; return s ? `<em class="src" style="--c:${s.col}">${s.tag}</em>` : ''; };
  $('stHead').innerHTML = `<span>${esc(loc.name)}</span><span>${wvi || (wv && !gen) ? (loc.kit ? 'Fixed stages' : 'Real roads') : 'Special stages'}</span>`;
  $('wvBox').hidden = !wv; if (wv) { const u = loc.unit || 'County'; $('countyFind').placeholder = loc.kit ? 'Find a game' : 'Find a ' + u.toLowerCase(); $('countyFind').hidden = WV.length < 8; } $('wvCredit').hidden = !((wv && !loc.kit) || wvi); $('seedRow').hidden = !!((wv && !gen) || wvi);
  const row = (i, on, name, sub, b, m, pic) => `<button class="stg${on ? ' on' : ''}" data-i="${i}"><span class="n">${i + 1}</span>${pic ? `<img class="pic" src="stages/${pic}.webp" alt="" loading="lazy">` : ''}<span class="t">${esc(name)}${sub ? `<br><small>${sub}</small>` : ''}</span><span class="m">${b ? 'Best ' + fmt(b.t) : m}</span></button>`;
  if (wvi) { $('stageList').innerHTML = WVI.map((st, i) => row(i, i === S.stage, st.name, `${tag(st)}${st.county ? esc(st.county) + ' County · ' : ''}oncoming traffic · no speed limit`, bestFor(`wvi-${i}`), st.km.toFixed(1) + ' km', st.pic)).join(''); return; }
  if (wv) renderCounties();
  if (wv && !gen) { $('stageList').innerHTML = WV[S.county].stages.map((st, i) => row(i, i === S.stage, st.name, `${tag(st)}${st.near ? (loc.kit ? '' : 'near ') + esc(st.near) + ' · ' : ''}${st.surface}`, bestFor(`${realKey()}-${S.county}-${i}`), st.km.toFixed(1) + ' km', st.pic)).join(''); return; }
  $('stageList').innerHTML = loc.stages.map((n, i) => { const seed = (hashStr(loc.id + ':' + i) % 90000) + 10000; return row(i, S.seed == null && i === S.stage, n, '', bestFor(loc.id + '-' + seed), 'Code ' + seed); }).join(''); $('seed').value = S.seed != null ? S.seed : '';
  setStuds();
}
let clsSel = CARS[S.car].cls;
const clsCount = {}; for (const c of CARS) clsCount[c.cls] = (clsCount[c.cls] || 0) + 1;
const carSrc = (c) => c.kit ? 'kit' : c.more || 'apex';
function renderCls() { $('clsRow').innerHTML = Object.entries(CLASSES).map(([k, c]) => !clsCount[k] ? '' : `<button class="chip${clsSel === k ? ' on' : ''}" data-c="${k}">${c.name} <small style="opacity:.6">${clsCount[k]}</small></button>`).join(''); }
// each car's own side view, from the same outline its body is built from, in its own paint
function outline(c) {
  const st = STYLES[c.style] || STYLES[{ ct: 'sedan', sp: 'coupe', ow: 'wedge', ka: 'buggy', mb: 'buggy', wk: 'van', st: 'trophy', fm: 'pickup', sf: 'super' }[c.cls]] || STYLES.sedan, k = 34, L = st.L * k, H = st.H * k, x = u => ((1 - u) * L).toFixed(1), y = v => (H - v * H).toFixed(1), P = a => a.map(p => x(p[0]) + ',' + y(p[1])).join(' '), r = st.r * k, w = u => `<circle cx="${x(u)}" cy="${(H - r * 0.94).toFixed(1)}" r="${r.toFixed(1)}" fill="#141414"/><circle cx="${x(u)}" cy="${(H - r * 0.94).toFixed(1)}" r="${(r * 0.55).toFixed(1)}" fill="#cfcabd"/>`, id = 'o' + CARS.indexOf(c);
  return `<svg viewBox="-4 -4 ${L + 8} ${H + 8}" preserveAspectRatio="xMidYMax meet"><clipPath id="${id}"><polygon points="${P(st.body)}"/></clipPath><polygon points="${P(st.cabin)}" fill="#23282d"/><polygon points="${P(st.body)}" fill="${c.colors[0]}" stroke="#1a1917" stroke-width="1.6"/><g clip-path="url(#${id})"><rect x="0" y="${y(0.34)}" width="${L}" height="${H * 0.13}" fill="${c.colors[1]}"/><rect x="0" y="${y(0.2)}" width="${L}" height="${H * 0.05}" fill="${c.colors[2] || c.colors[1]}"/></g>${w(st.fu)}${w(st.ru)}</svg>`;
}
function renderCars() {
  const q = ($('carFind') ? $('carFind').value : '').trim().toLowerCase(), tag = (c) => { const s = SOURCES[carSrc(c)]; return s ? `<em class="src" style="--c:${s.col}">${s.tag}</em>` : ''; };
  $('clsName').innerHTML = q ? `<span>Garage search</span><span>${esc(q)}</span>` : `<span>${CLASSES[clsSel].name}</span><span>${CLASSES[clsSel].era}</span>`;
  $('carList').innerHTML = CARS.map((c, i) => (q ? !(c.name + ' ' + CLASSES[c.cls].name + ' ' + (c.kind || '')).toLowerCase().includes(q) : c.cls !== clsSel) ? '' : `<button class="car${i === S.car ? ' on' : ''}" data-i="${i}">${c.kit || c.more ? `<span class="sw" style="background:linear-gradient(135deg,${c.colors[0]} 50%,${c.colors[1]} 50%)"></span>` : outline(c)}<b>${esc(c.name)}</b><small>${tag(c)}${c.year ? c.year + ' · ' : ''}${q ? CLASSES[c.cls].name : CLASSES[c.cls].era} · ${c.drive || CLASSES[c.cls].drive}</small></button>`).join('') || '<p class="ptxt">Nothing in the garage matches that.</p>';
}
function renderStats() {
  const c = CARS[S.car], k = classFor(c, CLASSES), kw = k.kw * (c.kw || 1), mass = k.mass * (c.mass || 1), grip = k.grip * (c.grip || 1);
  const rows = [['Power', kw / 400, Math.round(kw * 1.341) + ' hp'], ['Weight', mass / 1300, Math.round(mass) + ' kg'], ['Power/weight', (kw / mass) / 0.36, (kw / mass * 1000 / 1000).toFixed(2)], ['Grip', (grip - 0.8) / 0.3, Math.round(grip * 100)], ['Top speed', estimateTop(c, k, c.cls) / 60, '≈' + Math.round(estimateTop(c, k, c.cls) * 3.6) + ' km/h']];
  $('carStats').innerHTML = rows.map(([a, v, t]) => `<div class="stat"><span>${a}</span><i><s style="width:${clamp(v, 0.05, 1) * 100}%"></s></i><em>${t}</em></div>`).join('') + `<div class="stat"><span>Drive</span><span style="grid-column:span 2">${c.drive || k.drive} · ${k.gears === 1 ? 'single-speed electric' : k.gears + '-speed sequential'} · ${Math.round(classModel(k.key || c.cls).fwdBias * 100)}% front weight</span></div>` + (S.liteCars && carMesh && carMesh.lite ? `<p class="ptxt">This car: ${carMesh.lite.before} parts drawn as ${carMesh.lite.after}.</p>` : '') + (c.desc ? `<p class="ptxt">${esc(c.desc)}</p>` : '');
}
function renderSelInfo() {
  const loc = LOCATIONS[S.loc], here = world.T && world.loc.id === loc.id, best = bestFor(stageKey()), km = here ? ((world.finishS - world.startS) / 1000).toFixed(2) : null;
  $('selInfo').innerHTML = `<b>${esc(fullStage())}</b><div class="trip">${km ? `<em>${km}</em><span>km</span>` : ''}<em>${best ? fmt(best.t) : '-:--.--'}</em><span>best</span></div><div>${esc(CARS[S.car].name)} · ${esc(here ? world.loc.surface : loc.surface)}</div>`;
}
let loadTimer = 0;
const scheduleLoad = () => { clearTimeout(loadTimer); loadTimer = setTimeout(loadStage, 220); };
let menuTab = 'stage';
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; menuTab = b.dataset.tab;
  for (const x of $('tabs').children) x.classList.toggle('on', x === b);
  for (const t of ['stage', 'champ', 'car', 'garage', 'opts']) $('tab-' + t).hidden = t !== b.dataset.tab;
  if (b.dataset.tab === 'champ') renderChamp(); goLabel(); promptKey = '';
  renderGarage();
});
const sameList = () => { const i = document.activeElement; return i; };
$('locList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const prev = S.loc; S.loc = +b.dataset.i; useReal(prev); S.stage = 0; S.seed = null; saveSettings(); renderMenu(); scheduleLoad(); });
$('countyList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCounty(+b.dataset.c); });
$('ctyPrev').onclick = () => setCounty(S.county - 1); $('ctyNext').onclick = () => setCounty(S.county + 1);
$('countyFind').addEventListener('input', () => renderCounties());
$('locFind').addEventListener('input', () => renderLocs());
// Road of the day: one real road and one vehicle, the same for everybody, changing at midnight
function roadOfDay() {
  const d = new Date(), day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const packs = LOCATIONS.map((l, i) => [l, i]).filter(([l]) => l.real === true && !l.kit && REAL[l.dir || 'wv']);
  const total = packs.reduce((s, [l]) => s + (l.count || 0), 0); if (!total) return null;
  let n = hashStr('road:' + day) % total;
  for (const [l, li] of packs) { if (n >= l.count) { n -= l.count; continue; } const ix = REAL[l.dir || 'wv'];
    for (let c = 0; c < ix.length; c++) { if (n >= ix[c].stages.length) { n -= ix[c].stages.length; continue; } return { day, loc: li, county: c, stage: n, st: ix[c].stages[n], area: ix[c].county, place: l.name, car: hashStr('car:' + day) % CARS.length }; } }
  return null;
}
function renderRotd() {
  const r = roadOfDay(), b = $('rotdBtn'); if (!b) return; if (!r) { b.textContent = 'No real roads are loaded'; b.disabled = true; return; }
  const best = store.get('rotd.' + r.day, null), on = S.loc === r.loc && S.county === r.county && S.stage === r.stage && S.car === r.car;
  b.classList.toggle('on', on);
  b.innerHTML = `<span style="display:block;flex:1"><b>${esc(r.st.name)}</b> · ${esc(r.area)}, ${esc(r.place)} · ${r.st.km.toFixed(1)} km ${r.st.surface}<br><small style="opacity:.75">in the ${esc(CARS[r.car].name)}${best ? ' · your time today ' + fmt(best) : ' · the same road and vehicle for everyone today'}</small></span>`;
}
$('rotdBtn').addEventListener('click', () => { const r = roadOfDay(); if (!r) return; const prev = S.loc; S.loc = r.loc; useReal(prev); S.county = r.county; S.stage = r.stage; S.seed = null; S.car = r.car; clsSel = CARS[S.car].cls; saveSettings(); renderMenu(); spawnCar(); scheduleLoad(); });
// Apex Rally X: real hills and each merged stage's own scenery are rows under Stage now
$('stageList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.stage = +b.dataset.i; S.seed = null; saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); });
$('seed').addEventListener('change', () => { const v = parseInt($('seed').value, 10); if (isFinite(v) && v >= 0) { S.seed = v % 1e9; saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); } });
$('seed').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('randBtn').addEventListener('click', () => { if ($('seedRow').hidden) return; S.seed = 10000 + Math.floor(Math.random() * 89999); saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); });
$('clsRow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; clsSel = b.dataset.c; if ($('carFind')) $('carFind').value = ''; renderCls(); renderCars(); });
$('carFind').addEventListener('input', () => renderCars());
$('carList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.car = +b.dataset.i; saveSettings(); renderCars(); renderStats(); renderSelInfo(); spawnCar(); });
S.snd = { ...SOUND_DEFAULTS, ...(S.snd || {}) }; audio.setMix(S.snd);
try { window.speechSynthesis?.addEventListener?.('voiceschanged', drawSets); } catch (e) { /* no speech */ }
const off = setupOffline(store, () => { if (setTab === 'gam') { note(padFocus); } });
$('goBtn').onclick = () => { if (building) return; if (champTab()) champGo(); else startRace(); };
$('champBody').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'chDrop') { const sv = store.get('season', null), drop = () => { store.set('season', null); renderChamp(); goLabel(); padSetFocus(padTop($('tab-champ'))); }; if (sv && !sv.done) ask('Abandon this season?', 'Its points are lost.', 'Abandon', 'Keep driving', drop); else drop(); return; }
  if (b.parentNode.id === 'chLen') { S.season = b.dataset.v; saveSettings(); } else if (b.parentNode.id === 'chLvl') { S.level = b.dataset.v; saveSettings(); renderLevel(); } renderChamp(); goLabel(); });
$('pResume').onclick = () => setPaused(false);
$('pSettings').onclick = () => pauseSettings(true); $('pSetBack').onclick = () => pauseSettings(false);
$('pRestart').onclick = () => { if (building) return; ask('Start this stage again?', 'The clock goes back to zero.', 'Restart', 'Carry on', () => { setPaused(false); startRace(); }, { safe: false }); };
$('pMenu').onclick = () => { if (!building) ask('Leave the stage?', champ ? 'This run is lost. The season is kept, and you can drive this stage again.' : 'This run is lost. Best times are kept.', 'Leave', 'Carry on', () => toMenu()); };
$('pPhoto').onclick = () => { photo = true; $('pause').hidden = true; $('photoHint').hidden = false; $('hud').classList.add('off'); photoReset(); };
$('rRetry').onclick = () => startRace();
$('rNext').onclick = () => { if (champLast) { if (champ.done) { toMenu(); return; } champGo(); return; } if (isWVI()) S.stage = (S.stage + 1) % WVI.length; else if (fixedSet()) { if (++S.stage >= WV[S.county].stages.length) { S.stage = 0; S.county = (S.county + 1) % WV.length; } } else if (S.seed != null) S.seed = 10000 + Math.floor(Math.random() * 89999); else S.stage = (S.stage + 1) % LOCATIONS[S.loc].stages.length; saveSettings(); $('results').hidden = true; toMenu(); loadStage().then(() => startRace()); };
$('rReplay').onclick = () => startReplay();
$('rMenu').onclick = () => toMenu();
$('replayExit').onclick = () => endReplay();
$('hPause').onclick = () => setPaused(true);
{ let camHold = 0, camLong = false; const hc = $('hCam');
  hc.addEventListener('pointerdown', () => { camLong = false; clearTimeout(camHold); camHold = setTimeout(() => { camLong = true; firstView(); }, 650); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) hc.addEventListener(ev, () => clearTimeout(camHold));
  hc.onclick = () => { if (camLong) { camLong = false; return; } onKey('KeyC'); }; }

// ---------------- the save as a piece of text ----------------
async function squeeze(text, back) { const T = back ? 'DecompressionStream' : 'CompressionStream'; if (!window[T]) return text; const by = back ? Uint8Array.from(atob(text), c => c.charCodeAt(0)) : new TextEncoder().encode(text), r = new Response(new Blob([by]).stream().pipeThrough(new window[T]('deflate-raw'))); if (back) return r.text(); const b = new Uint8Array(await r.arrayBuffer()); let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(o); }
async function saveOut() { saveSettings(); const o = {}; try { for (const k of Object.keys(localStorage)) if (k.startsWith('apexrallyxbeta.') && !/\.(starting|offline)$/.test(k)) o[k.slice(15)] = localStorage.getItem(k); } catch (e) { /* blocked */ } const code = (window.CompressionStream ? 'AXB1:' : 'AXB0:') + await squeeze(JSON.stringify(o)); const f = async () => { try { await navigator.clipboard.writeText(code); $('askP').textContent = 'Copied. Paste it somewhere safe.'; } catch (e) { $('askX').select(); try { document.execCommand('copy'); $('askP').textContent = 'Copied. Paste it somewhere safe.'; } catch (x) { $('askP').textContent = 'Select the text and copy it.'; } } }; f.keep = true; ask('Save code', 'Best times, ghosts, season and settings.', 'Copy', 'Done', f, { text: code, safe: false }); }
function saveIn() { const f = async v => { try { v = v.trim(); if (!/^AXB[01]:/.test(v)) throw 0; const o = JSON.parse(v[3] === '1' ? await squeeze(v.slice(5), true) : v.slice(5)); if (!o || typeof o !== 'object' || !o.settings) throw 0; for (const [k, t] of Object.entries(o)) if (typeof t === 'string' && /^(settings|season|ghostKeys|noask|asked|lastq|moved|best\.[\w.-]+)$/.test(k)) { JSON.parse(t); localStorage.setItem('apexrallyxbeta.' + k, t); } leaving = true; location.reload(); } catch (e) { $('askP').textContent = 'That is not a whole Apex Rally Beta code. Nothing was changed.'; } }; f.keep = true; ask('Restore from a code', 'Paste the code. It takes the place of what is saved here.', 'Restore', 'Cancel', f, { text: '', safe: false }); $('askX').focus(); }
const INFO = () => `<h2>What drives the car</h2><p>${countParameters(Object.keys(CLASSES), Object.keys(STYLES))} tuned values drive the physics: air density by altitude, quadratic and sideways aero drag, rolling resistance and loose-surface plowing, engine braking, turbo lag, active centre and limited-slip differentials, weight distribution, progressive springs, bump and rebound damping, anti-roll bars, Ackermann steering, toe and camber, tyre load sensitivity, relaxation, temperature and wear, loose road edges and ice or mud patches, brake bias, heat and fade, damage, and hill hold.</p><p>Every category has its own engine, built cylinder by cylinder in its real firing order (inline 3, 4, 5 and 6, flat-4, V6, cross-plane V8, V10, diesels and electric), ringing through its own exhaust.</p><h4>Drawing</h4><p>${renderer.backend.isWebGPUBackend ? 'Rendering with WebGPU.' : S.renderer === 'webgl' ? 'Rendering with WebGL 2, as chosen.' : 'Rendering with WebGL 2, because this browser doesn’t offer WebGPU.'} ${world.gpu && world.gpu.ok ? `WebGPU compute is on (${esc(world.gpu.name)}).` : 'Stages are built in JavaScript.'} Last terrain build: ${Math.round(world.terrainMs || 0)} ms. Picture: ${Math.round(innerWidth * pr)} × ${Math.round(innerHeight * pr)}.</p>`;
const CREDITS = `<h2>Credits</h2><h4>Produced by Jack Orville Rose Jr</h4><h4>Roads</h4><p>Real roads from OpenStreetMap. Map data © OpenStreetMap contributors, under the Open Database License: openstreetmap.org/copyright. Hills, scenery and traffic are generated.</p><h4>Photographed surfaces, leaves and bark</h4><p>Poly Haven and ambientCG, CC0. Some leaves and bark by Daniel Greenheck (EZ-Tree), MIT.</p><h4>Vehicles</h4><p>Street, Sports, Open-wheel, Kart, Motorbike, Service, Stadium Truck, Farm and Sci-fi cars are free 3D models: Kenney (kenney.nl, CC0 and MIT), Kay Lousberg (KayKit, CC0), Quaternius (CC0), Cesium Milk Truck by Cesium (CC BY 4.0), Car Concept by Eric Chadwick / Darmstadt Graphics Group (CC BY 4.0), Toy Car by Guido Odendahl and Eric Chadwick (CC0), Truck Town meshes by Godot Engine contributors (MIT). The full list is in models/CREDITS.txt.</p><h4>Film looks</h4><p>Lemo-Opuscar by Lemomo (LemoLab), adapted as a live filter: style documents CC BY-NC 4.0, code MIT.</p><h4>Engine and lettering</h4><p>three.js, MIT. Barlow and DSEG, SIL Open Font License.</p><p>Everything else, and every licence, is in LICENSES.txt beside the game. Sponsors and drivers are invented.</p>`;
const CONTROLS = () => `<h2>Controls</h2><div class="keys">${[['KeyW', 'Throttle, also ↑'], ['KeyS', 'Brake, hold to reverse, also ↓'], ['KeyA', 'Steer left, also ←'], ['KeyD', 'Steer right, also →'], ['Space', 'Handbrake'], ['KeyV', 'Next camera, with Shift the previous one (632 views in 3D, including the TV drone and the merged games’ film cameras; 2D has the same 632 plus 6 flat ones)'], ['Digit0', 'Back to the first view, also Home'], ['BracketLeft', 'Previous film look'], ['BracketRight', 'Next film look'], ['KeyT', 'Switch between 3D and 2D'], ['KeyR', 'Reset to road (+5 s)'], ['Escape', 'Pause, also P'], ['KeyH', 'Hide the readouts'], ['KeyF', 'Show the frame rate'], ['KeyE', 'Shift up (manual gears)'], ['KeyQ', 'Shift down'], ['KeyL', 'Headlights'], ['KeyI', 'Wipers'], ['KeyJ', 'Change a punctured tyre (stopped)'], ['KeyB', 'Look back (hold)'], ['KeyK', 'Cutaway: see the cockpit, boot and engine bay'], ['KeyG', 'Fire, on a vehicle that carries a weapon (the lights button on a controller)']].map(([k, t]) => `<kbd>${capOf(k)}</kbd><span>${t}</span>`).join('')}</div><h4>Controller</h4><div class="keys">${Object.entries(PADNAMES).map(([k, n]) => `<kbd>${NAMES[brand()][padMap()[k]] || { 12: 'D-pad up', 13: 'D-pad down', 14: 'D-pad left', 15: 'D-pad right' }[padMap()[k]] || ['Cross', 'Circle', 'Square', 'Triangle'][padMap()[k]] || padMap()[k]}</kbd><span>${n}</span>`).join('')}<kbd>Sticks</kbd><span>Steer with the left, look with the right</span></div><h4>Replays</h4><p>A pause · LT / RT rewind / forward · D-pad left / right slower / faster · B exit</p><h4>Photo mode</h4><p>Left stick move · right stick look · LT / RT down / up · LB / RB roll · X camera mode · Y reset camera · D-pad down cutaway · View show or hide help · B exit. With a mouse or a finger: drag to orbit, scroll or pinch to zoom.</p>`;
function titleGo() { if ($('title').hidden) return; $('title').hidden = true; $('menu').hidden = false; audio.init(); audio.setMuted(!S.sound); padSetFocus(dev === 'mouse' || dev === 'touch' ? null : padStart($('menu'))); promptKey = ''; }
$('title').addEventListener('click', titleGo);

document.addEventListener('visibilitychange', () => { if (document.hidden) saveSettings(); if (document.hidden && (state === 'race' || state === 'countdown')) setPaused(true); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); const k = pr / prMax; prMax = prFor(Q); pr = prMax * k; renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); touchLook(); texelU.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); });

// keep the player's choices across a republish
window.claude?.hot?.snapshot?.(() => ({ ...S }));

async function start(data) {
  if (data && typeof data === 'object') for (const k of Object.keys(S)) if (k in data) S[k] = data[k];
  if (!CARS[S.car]) S.car = 0; if (!LOCATIONS[S.loc]) S.loc = 0; if (!CAMS[S.cam]) S.cam = 0; if (!ALL2D[S.v2]) S.v2 = 0; delete S.cam2; if (S.mode !== '2d') S.mode = '3d';
  applyMode();
  if (0) `${countParameters(Object.keys(CLASSES), Object.keys(STYLES))} tuned values drive the physics: air density by altitude, quadratic and sideways aero drag, rolling resistance and loose-surface plowing, engine braking, turbo lag, active centre and limited-slip differentials, weight distribution, progressive springs, bump and rebound damping, anti-roll bars, Ackermann steering, toe and camber, tyre load sensitivity, relaxation, temperature and wear, loose road edges and ice or mud patches, brake bias, heat and fade, damage, and hill hold.`;
  bootProg(0.03, 'Loading real county roads');
  await loadWVIndex();
  if (isWV() && !WV) S.loc = 0;
  if (!Object.keys(REAL).length && LOCATIONS[S.loc].real) S.loc = 0;
  if (WV && !WV[S.county]) S.county = 0;
  if (isWV() && !WV[S.county].stages[S.stage]) S.stage = 0;
  if (!WVI && isWVI()) S.loc = 0;
  if (isWVI() && !WVI[S.stage]) S.stage = 0;
  clsSel = CARS[S.car].cls;
  bootProg(0.04, 'Starting the WebGPU renderer');
  await renderer.init();
  const webgpu = !!renderer.backend.isWebGPUBackend; touchLook(); grade(); accLook(); window.RallyGlare = S.glare ?? 1; $('hFps').hidden = !S.showFps;
  bootProg(0.06, 'Checking for WebGPU compute');
  world.gpu = await Promise.race([initGPU(), new Promise(r => setTimeout(() => r(null), 4000))]);
  bootProg(0.1, 'Building car'); await dressReady;
  await spawnCar();
  renderer.setAnimationLoop(frame);
  bootProg(0.2, 'Generating stage');
  try { await document.fonts?.load('800 italic 40px "Barlow Condensed"'); } catch (e) {}
  await loadStage();
  booted = true;
  bootProg(1, 'Ready');
  renderMenu();
  state = 'menu'; store.set('starting', 0);
  $('title').hidden = false; padSetFocus(null);
  $('boot').style.opacity = 0; $('boot').style.pointerEvents = 'none'; setTimeout(() => $('boot').remove(), 260);
  window.__apex = { THREE, world, get veh() { return veh; }, get lights() { return lightsSet; }, get tyreT() { return tyreT; }, input, startRace, get state() { return state; }, renderer, camera, scene, get pipeline() { return pipeline; }, webgpu, setQ: k => { S.quality = k; },
    advance(sec, draw = true, h = 1 / 60) { manual = true; const n = Math.round(sec / h); for (let i = 0; i < n; i++) tick(h, false); if (draw) tick(h, true); },
    resume() { manual = false; }, setCamForTest: i => setCam(i), goTo(i) { carIdx = i; resetCar(0); if (race) race.s = world.S[i]; rig.init = false; noteIdx = Math.max(0, world.notes.findIndex(n => n.s > world.S[i] - 5)); }, pickCar: i => { S.car = i; return spawnCar(); }, set interp(v) { ip.disabled = !v; }, look: v => { testLook = v; }, get carMesh() { return carMesh; }, S, SETS, step, lostGfx, get paused() { return paused; }, get race() { return race; }, get rig() { return rig; }, get Q() { return Q; },
    initGPU, setMode, flat, sun, get field() { return field; }, get champ() { return champ; }, champGo, camName: i => CAMS[i].name,
    club, get law() { return law; }, get guns() { return guns; }, get race() { return race; }, openWall, openQuilt, openPoster, postcard, showResults,
    S, LOCATIONS, CARS, reliefState, get REAL() { return REAL; }, get rec() { return stageRec; }, stageName: () => stageName(),
    pickStage: async (id, county = 0, stage = 0) => { const prev = S.loc; S.loc = LOCATIONS.findIndex(l => l.id === id); useReal(prev); S.county = county; S.stage = stage; S.seed = null; renderMenu(); await loadStage(); return stageName(); },
    // what the settings really did, for tools/test.py
    probe: () => { let trees = 0, blades = 0; world.group && world.group.traverse(o => { if (o.isInstancedMesh || o.count > 1) blades += o.count || 0; if (o.isMesh) trees++; }); const st = document.documentElement.style; return JSON.stringify({ px: Math.round(pr * 1000), size: [renderer.domElement.width, renderer.domElement.height], shadow: sun.shadow.mapSize.x, R: sun.shadow.camera.right, trees, blades, q: [Q.tex, Q.aniso, Q.treeDetail, Q.particles, Q.treeShadow, Q.ao, Q.aoScale, Q.fxaa, Q.msaa, Q.bloom, Q.bloomK, Q.clouds, Q.grass, Q.backTrees], lod: [world.lodD?.value, world.shrubD?.value], env: scene.environmentIntensity, u: [userU.value.toArray(), cvU.map(u => u.value.toArray()), vigU.value, rimU.value], wx: [snowfall.points.count, rain.points.count], glare: window.RallyGlare, flash: window.RallyFlash, cap: S.fpsCap, auto: S.autoRes, blur: S.blur, fps: $('hFps').hidden, look: S.look, view: document.getElementById('view').style.cssText.length + (document.querySelector('canvas').style.filter || ''), cam: [S.cam, S.v2], cls: document.body.className, vars: st.cssText, touch: $('touch').className, unit: $('hUnit').textContent, hud: $('hud').className, mode: S.mode, time: S.time, level: S.level, lite: !!(carMesh && carMesh.lite), snd: JSON.stringify(audio.mix || S.snd), voice: audio.voice, mute: S.sound, pad: JSON.stringify(S.pad), noask: store.get('noask', false), shake: S.acc.shake, exp: expo.base, mus: JSON.stringify(S.mus), mix: JSON.stringify(score.mix), land: [S.hills !== false, S.scenery || 'own'] }); }, get pr() { return pr; }, titleGo, ask, drawSets, change, padUI, get focus() { return padFocus; }, get __setF() { return padSetFocus; }, menuKey, LOCATIONS, CARS, useReal, loadStage, spawnCar, get building() { return building; }, toMenu, finishRace, audio, REAL, resetCar, refreshQ, camName: i => CAMS[i].name, setMode, flat, sun, get race() { return race; }, get field() { return field; }, get champ() { return champ; }, champGo, showResults, initGPU };
}

// ---------------- Apex Rally X Beta: the soundtrack, the place's background, menu sounds, warnings and words on screen ----------------
S.mus = { ...SCORE_DEFAULTS, ...(S.mus || {}) };
{ const f0 = audio.init.bind(audio); audio.init = () => { f0(); if (!audio.ctx) return; score.attach(); score.setMix(S.mus); if (!score.theme) score.play(state === 'menu' ? 'title' : score.styleFor(LOCATIONS[S.loc].id)); if (score.bedWant) { score.bed(...score.bedWant); score.bedWant = null; } }; }
{ const f0 = audio.say.bind(audio); audio.say = (text, force) => { const r = f0(text, force); if (audio.voice && text) score.caption(text, 'sub'); return r; }; }
{ const f0 = startRace; startRace = (...a) => { const r = f0(...a); const wx = wxNow(), l = LOCATIONS[S.loc]; score.stage(l.id, { night: timeKey() === 'night', rain: (wx.rain || 0) > 0.2, snow: l.surface === 'snow' || !!wx.snow }); warnSeen = {}; return r; }; }
{ const f0 = finishRace; finishRace = (...a) => { const r = f0(...a); score.stinger(race && (race.retired || race.dnf) ? 'lose' : 'finish'); score.play('finish'); return r; }; }
{ const f0 = toMenu; toMenu = (...a) => { const r = f0(...a); score.play('title'); score.bed('menu'); return r; }; }
{ const f0 = setPaused; setPaused = (p) => { const r = f0(p); score.pause(paused); return r; }; }
{ const f0 = credits; credits = (html) => { const was = score.theme && score.theme.key; const r = f0(html); if (html === CREDITS) { credits.was = was; score.play('credits'); } return r; }; credits.back = null; }
{ const f0 = closeCredits; closeCredits = (...a) => { const r = f0(...a); if (credits.was) { score.play(credits.was); credits.was = null; } return r; }; }
{ const f0 = padSetFocus; padSetFocus = (el, quiet) => { if (el && el !== padFocus && !quiet && score.out) score.ui('move'); return f0(el, quiet); }; }
{ const f0 = goBack; goBack = (root) => { score.ui('back'); return f0(root); }; }
{ const f0 = padTab; padTab = (d) => { score.ui('tab'); return f0(d); }; }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !score.out || $('menu').hidden && $('pause').hidden && $('results').hidden && $('sheet').hidden) return; score.ui(b.disabled || b.getAttribute('aria-disabled') === 'true' ? 'err' : b.closest('#tabs, #setTabs') ? 'tab' : 'ok'); }, true);
let warnSeen = {};
function soundAction() { // once a frame while driving: the music follows the speed, the police and the damage; warnings come at once
  if (!veh || !score.out) return; const heat = law ? law.heat || 0 : 0;
  score.action({ speed: Math.min(1, Math.abs(veh.speed) / 45), chase: Math.min(1, heat / 3), hurt: veh.damage || 0 });
  if (veh.flatTyre && !warnSeen.p) { warnSeen.p = 1; score.warn('puncture'); }
  if ((veh.damage || 0) > 0.75 && !warnSeen.d) { warnSeen.d = 1; score.warn('damage'); }
  if (heat >= 1 && !warnSeen.c) { warnSeen.c = 1; score.warn('police'); } else if (heat < 0.2) warnSeen.c = 0;
}
function soundTestSheet() {
  audio.init(); const L = score.list(), grp = { music: 'Soundtrack', sting: 'Short pieces', ui: 'Menu', warn: 'Warnings' };
  const html = Object.keys(grp).map(g => `<h4>${grp[g]}</h4><div class="stest">${L.filter(x => x[0] === g).map(([k, id, n]) => `<button class="stb" data-k="${k}" data-id="${id}"><b>${esc(n)}</b><i>Play</i></button>`).join('')}</div>`).join('') + `<p class="ptxt">Judge first: the Title, Hollow and Desert pieces, then the menu sounds and the warnings. Headphones show the stereo width and balance.</p>`;
  openSheet('Sound test', html, 'stestW', e => { const b = e.target.closest('[data-k]'); if (!b) return; score.test(b.dataset.k, b.dataset.id); for (const x of $('sheetB').querySelectorAll('.stb')) x.classList.toggle('on', x === b); });
}

window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});

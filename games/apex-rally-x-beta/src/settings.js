// Apex Rally X Beta: every setting in one list. Each row knows its choices, what it does in a sentence, how to read it and how
// to change it, so the menu, the pause screen and the test all work from the same place.
// Produced by Jack Orville Rose Jr
const ON = [[false, 'Off'], [true, 'On']];
const pct = v => v + '%';
export function makeSettings(G) {
  const { S } = G, items = [], add = (tab, group, list) => { for (const it of list) items.push({ tab, group, ...it }); };
  const flag = (id, n, note, o = {}) => ({ id, n, note, opts: () => o.names || ON, get: () => o.get ? o.get() : !!S[id], set: v => { if (o.set) o.set(v); else S[id] = v; o.fx && o.fx(v); }, ...o.x });
  const num = (id, n, note, range, get, set) => ({ id, n, note, range, get, set });
  // a graphics row that overrides the level: anything picked by hand shows the level as "Custom"
  const q = (id, n, note, opts, key, o = {}) => ({ id, n, note, gfx: true, opts: () => opts, get: () => { const v = o.read ? o.read(G.Q()) : G.Q()[key]; let b = opts[0][0], d = 1e18; if (typeof v === 'number' && typeof b === 'number') { for (const [x] of opts) if (Math.abs(x - v) < d) { d = Math.abs(x - v); b = x; } return b; } return v; }, set: v => G.override(o.write ? o.write(v) : { [key]: v }, o.build) });

  add('stage', '', [
    { id: 'level', n: 'Rivals', note: 'Eleven drivers set times on every stage. This is how quick they are.', opts: () => [['off', 'No rivals'], ...Object.entries(G.LEVELS).map(([k, v]) => [k, v.name])], get: () => S.level, set: v => { S.level = v; } },
    { id: 'time', n: 'Time and weather', note: 'Each rally has an hour and a sky of its own. Pick another to drive it at night, in snow, or in a storm. Rain, snow and seasons change the grip.', opts: () => [['auto', 'Rally default'], ...Object.entries(G.TIMES).map(([k, v]) => [k, v.label])], get: () => S.time, set: v => G.setTime(v) },
    flag('hills', 'Real hills', 'Real roads lie over the real shape of the land, from public elevation tiles (Terrain Tiles: USGS 3DEP, SRTM and others). Off: the generated hills.', { get: () => S.hills !== false, set: v => G.hills(v) }),
    flag('scen', 'Merged stages’ own scenery', 'The stages from TurfWarRally, OffCourseRally and Street Illegal Rally keep the trees, houses and set pieces of their own games. Off: the Apex scenery.', { get: () => S.scenery !== 'apex', set: v => G.scen(v) }),
    { id: 'mode', n: 'Picture', note: '3D, or the flat 2D mode with the same views drawn as cut-out pictures.', opts: () => [['3d', '3D'], ['2d', '2D']], get: () => S.mode, set: v => G.setMode(v) },
  ]);
  add('car', '', [flag('liteCars', 'Light versions', 'Every vehicle in a stripped-down version that draws much faster: bolts, badges and other tiny parts are left out, and the wheels still turn and steer.', { set: v => G.setLite(v) })]);
  add('pause', '', [flag('voice', 'Co-driver voice', '', { fx: () => G.voice() }), flag('sound', 'Sound', '', { fx: () => G.voice() }), { id: 'mode', n: 'Picture', opts: () => [['3d', '3D'], ['2d', '2D']], get: () => S.mode, set: v => G.setMode(v) }]);

  add('gfx', 'Display', [
    { id: 'quality', n: 'Graphics level', note: 'Sets the rows below together. Changing one of them by hand shows Custom. In the middle of a stage the scenery is rebuilt and you are put back on the road where you were.', opts: () => [['lowest', 'Lowest'], ['low', 'Quick'], ['medium', 'Medium'], ['high', 'High'], ['ultra', '4K Ultra'], ['auto', 'Auto']], get: () => S.quality, set: v => G.setQuality(v), show: () => Object.keys(S.gfxo || {}).length ? 'Custom' : null },
    q('px', 'Resolution', 'How many pixels are drawn. More is sharper; fewer is faster.', [[0.52, '540p'], [0.92, '720p'], [1.44, '900p'], [2.07, '1080p'], [3.69, '1440p'], [8.2944, '4K']], 'px'),
    flag('autoRes', 'Automatic resolution', 'After a slow stage the next one is drawn with fewer pixels, and after a fast one with more. Never in the middle of a stage.', { get: () => S.autoRes !== false, set: v => { S.autoRes = v; } }),
    { id: 'fpsCap', n: 'Frame rate limit', note: 'A lower limit keeps a laptop cool and its battery full.', opts: () => [[0, 'None'], [30, '30'], [45, '45'], [60, '60'], [90, '90'], [120, '120']], get: () => S.fpsCap || 0, set: v => { S.fpsCap = v; } },
    flag('showFps', 'Show frame rate', 'Frames a second, in the corner. The F key does the same.', { fx: () => G.fps() }),
    { id: 'renderer', n: 'Renderer', note: 'WebGPU is newer and usually faster. WebGL 2 runs everywhere. Changing it reloads the page and ends the stage you are driving.', opts: () => [['webgpu', 'WebGPU'], ['webgl', 'WebGL 2']], get: () => S.renderer, set: v => { S.renderer = v; G.reload(); } },
  ]);
  add('gfx', 'Detail', [
    q('aa', 'Smooth edges', 'Takes the steps out of slanted lines.', [['off', 'Off'], ['fxaa', 'Fast'], ['msaa', 'Fine']], 'aa', { read: Q => Q.msaa ? 'msaa' : Q.fxaa ? 'fxaa' : 'off', write: v => ({ fxaa: v === 'fxaa', msaa: v === 'msaa' ? 4 : 0, ...(v === 'msaa' ? { ao: false } : {}) }) }),
    q('tex', 'Surface photographs', 'The size of the pictures on the ground, the road and the rock.', [[256, 'Small'], [512, 'Medium'], [1024, 'Full']], 'tex', { build: true }),
    q('aniso', 'Sharpness at angles', 'Keeps the road crisp far ahead.', [[1, 'Off'], [2, '2×'], [4, '4×'], [8, '8×'], [16, '16×']], 'aniso', { build: true }),
    q('treeDetail', 'Tree detail', 'How many branches and boughs a tree near the road has.', [[0, 'Light'], [1, 'Full'], [2, 'Finest']], 'treeDetail', { build: true }),
    q('treeLod', 'Detail distance', 'How far away the light tree models take over.', [[38, 'Near'], [64, 'Short'], [95, 'Middle'], [130, 'Long'], [190, 'Longest']], 'treeLod'),
    q('backTrees', 'Woods beyond the course', 'The forest on the hillsides, where no car can reach.', [[0, 'None'], [6000, 'Thin'], [14000, 'Full'], [24000, 'Thick'], [42000, 'Thickest']], 'backTrees', { build: true }),
    q('grass', 'Grass', 'Blades around the car.', [[0, 'None'], [16000, 'Light'], [42000, 'Full'], [90000, 'Thick'], [170000, 'Thickest']], 'grass', { build: true, write: v => ({ grass: v, field: { 0: 0, 16000: 60, 42000: 82, 90000: 100, 170000: 130 }[v] }) }),
    q('shrubD', 'Undergrowth', 'How far ferns, flowers and bushes are drawn.', [[0, 'None'], [50, 'Near'], [70, 'Middle'], [95, 'Far'], [130, 'Farthest']], 'shrubD'),
  ]);
  add('gfx', 'Light and effects', [
    q('shadow', 'Sun shadows', 'Sharper shadows that reach farther.', [[1024, 'Low'], [2048, 'Medium'], [4096, 'High']], 'shadow', { write: v => ({ shadow: v, shadowR: { 1024: 32, 2048: 46, 4096: 56 }[v] }) }),
    q('treeShadow', 'Tree shadows', 'Leaves that throw a moving shadow, or a soft shade painted on the ground.', [[false, 'Painted'], [true, 'Moving']], 'treeShadow', { build: true }),
    q('ao', 'Shade in corners', 'Soft dark where things meet: under the car, between stones, along walls.', [['off', 'Off'], ['soft', 'Soft'], ['fine', 'Fine']], 'ao', { read: Q => !Q.ao ? 'off' : Q.aoScale > 0.6 ? 'fine' : 'soft', write: v => ({ ao: v !== 'off', aoScale: v === 'fine' ? 0.75 : 0.5, ...(v !== 'off' ? { msaa: 0, fxaa: true } : {}) }) }),
    q('refl', 'Reflections', 'How strongly paint, glass and wet road mirror the sky.', [[0.35, 'Low'], [1, 'Normal'], [1.5, 'Strong']], 'refl', { read: Q => Q.refl ?? 1 }),
    q('bloomK', 'Glow', 'Light that spills from lamps, sun and lava.', [[0, 'Off'], [1, 'Normal'], [2, 'Strong']], 'bloomK', { read: Q => !Q.bloom ? 0 : Q.bloomK ?? 1, write: v => ({ bloom: v > 0, bloomK: v || 1 }) }),
    { id: 'glare', n: 'Sun glare and rays', note: 'What a low sun does to the lens.', gfx: true, opts: () => [[0, 'Off'], [0.5, 'Half'], [1, 'Full']], get: () => S.glare ?? 1, set: v => { S.glare = v; G.glare(); } },
    q('clouds', 'Clouds', 'Plain, or with a lit side and a shaded side.', [[0, 'Plain'], [1, 'Lit'], [2, 'Lit, fine']], 'clouds'),
    q('particles', 'Dust and spray', 'How much the wheels throw up.', [[500, 'Little'], [900, 'Some'], [1500, 'Full'], [2400, 'Thick'], [3400, 'Thickest']], 'particles'),
    { id: 'wxK', n: 'Rain and snow in the air', note: 'How many drops and flakes are drawn. The grip is the same either way.', gfx: true, opts: () => [[0.35, 'Few'], [0.7, 'Some'], [1, 'All']], get: () => S.wxK ?? 1, set: v => { S.wxK = v; G.weather(); } },
    flag('blur', 'Speed blur', 'The edges of the picture streak at speed; the car and the road ahead stay sharp.', { get: () => S.blur !== false, set: v => { S.blur = v; } }),
  ]);
  add('gfx', 'Picture', [
    num('bright', 'Brightness', 'Lifts or lowers the whole picture. 100% is neutral.', [60, 150, 5, pct], () => S.pic.b, v => { S.pic.b = v; G.grade(); }),
    num('contrast', 'Contrast', 'The distance between dark and light.', [70, 140, 5, pct], () => S.pic.c, v => { S.pic.c = v; G.grade(); }),
    num('colour', 'Colour strength', 'From grey to vivid.', [0, 160, 5, pct], () => S.pic.s, v => { S.pic.s = v; G.grade(); }),
    { id: 'vig', n: 'Dark corners', note: 'A slight shade towards the edges, as a lens has.', gfx: true, opts: () => [[0, 'Off'], [1, 'On']], get: () => S.pic.v ?? 1, set: v => { S.pic.v = v; G.grade(); } },
    { id: 'look', n: 'Film look', note: '99 film styles from Lemo-Opuscar by Lemomo (LemoLab), adapted as a live filter: github.com/lemomo-ai/lemo-opuscar. Style documents CC BY-NC 4.0, code MIT.', opts: () => [['off', 'Off'], ...G.looks()], get: () => S.look || 'off', set: v => G.useLook(v) },
  ]);

  add('cam', 'Camera', [
    { id: 'camGroup', n: 'Kind of view', note: '632 views in 3D, including the TV drone and the merged games’ film cameras. 2D has the same 632 plus 6 flat ones.', opts: () => G.camGroups().map(g => [g, g]), get: () => G.camGroup(), set: v => G.setCamGroup(v) },
    { id: 'cam', n: 'View', note: 'While driving, step through all of them with the view buttons. The first view is one press away.', opts: () => G.camList(), get: () => G.camAt(), set: v => G.setCam(v) },
    { id: 'firstView', n: 'Back to the first view', act: () => G.firstView(), label: 'Go' },
  ]);

  add('snd', 'Sound', [
    flag('sound', 'Sound', 'Everything on or off.', { fx: () => G.voice() }),
    ...[['master', 'Master'], ['engine', 'Engine'], ['road', 'Tyres, gravel and road'], ['wind', 'Wind'], ['fx', 'Thumps, gear changes, impacts'], ['ui', 'Countdown beeps']].map(([k, n]) => num('snd_' + k, n, 'Every category has its own engine, built cylinder by cylinder in its real firing order. Tyres, stones, snow and wind are made live from what the car is doing.', [0, 100, 5, pct], () => Math.round(S.snd[k] * 100), v => { S.snd[k] = v / 100; G.mix(); })),
    { id: 'cabin', n: 'Engine heard from', note: 'Muffled inside the car, open outside it.', opts: () => [['auto', 'Follows the camera'], ['outside', 'Outside'], ['inside', 'Inside the car']], get: () => S.snd.cabin, set: v => { S.snd.cabin = v; G.mix(); } },
    flag('comp', 'Even out loud and quiet', 'Lifts what is quiet and holds back what is loud.', { get: () => !!S.snd.comp, set: v => { S.snd.comp = v; G.mix(); } }),
    flag('hiddenSnd', 'Silent when the game is hidden', 'Stops the sound when you look at another tab.', { get: () => !!S.snd.hidden, set: v => { S.snd.hidden = v; G.mix(); } }),
    { id: 'sndTest', n: 'Test sound', act: () => G.soundTest(), label: 'Play', note: 'On an iPhone or iPad the silent switch may mute the game.' }, { id: 'sndReset', n: 'Sound defaults', act: () => G.soundReset(), label: 'Reset' },
  ]);
  const mu = (id, n, note, k, range = [0, 100, 5, pct]) => num(id, n, note, range, () => Math.round(S.mus[k] * 100), v => { S.mus[k] = v / 100; G.mus(); });
  const mo = (id, n, note, k, opts) => ({ id, n, note, opts: () => opts, get: () => S.mus[k], set: v => { S.mus[k] = v; G.mus(); } });
  add('snd', 'Music and places', [
    mo('track', 'Soundtrack', 'New: music written for this Beta, a piece for each part of the world. Classic: as Apex Rally X was, engines, roads and effects with no music.', 'track', [['new', 'New'], ['classic', 'Classic']]),
    mu('snd_music', 'Music', 'How loud the soundtrack is.', 'music'),
    mo('follow', 'Music follows the driving', 'Drums and lines come in with speed, a police chase adds its own layer, and a badly hurt car brings a low pulse. The tune never restarts.', 'follow', ON),
    mo('pauseMusic', 'Music while paused', 'Off: the pause screen is quiet.', 'pauseMusic', ON),
    mu('snd_amb', 'Background of each place', 'Wind, birds, insects, water and sea, different in each rally.', 'amb'),
    mu('snd_menu', 'Menu sounds', 'Pages, ticks and the rubber stamp in the road book.', 'menu'),
    mu('snd_warn', 'Warnings', 'Heavy damage, a puncture, the police behind you. They stay louder than the music.', 'warn'),
    mo('alarm', 'Damage alarm', 'A short alarm when the car is badly damaged.', 'alarm', ON),
    { id: 'sndTestAll', n: 'Sound test', act: () => G.soundTestAll(), label: 'Open', note: 'Plays every piece of music, the short pieces, the menu sounds and the warnings.' },
  ]);
  add('snd', 'Output', [
    mo('mono', 'Stereo or mono', 'Mono puts everything in both ears, for one earbud or a single speaker.', 'mono', [[false, 'Stereo'], [true, 'Mono']]),
    num('bal', 'Balance', 'Left and right.', [-100, 100, 10, v => v === 0 ? 'Centre' : v < 0 ? 'Left ' + (-v) : 'Right ' + v], () => S.mus.bal, v => { S.mus.bal = v; G.mus(); }),
    num('width', 'Stereo width', 'Narrower brings the sides in; wider spreads them.', [0, 150, 10, pct], () => S.mus.width, v => { S.mus.width = v; G.mus(); }),
    num('bass', 'Bass', '', [-12, 12, 1, v => (v > 0 ? '+' : '') + v + ' dB'], () => S.mus.bass, v => { S.mus.bass = v; G.mus(); }),
    num('treble', 'Treble', '', [-12, 12, 1, v => (v > 0 ? '+' : '') + v + ' dB'], () => S.mus.treble, v => { S.mus.treble = v; G.mus(); }),
  ]);
  add('acc', 'Hearing', [
    mo('subs', 'Subtitles for the co-driver', 'What the co-driver says, written along the bottom.', 'subs', ON),
    mo('caps', 'Captions for sounds', 'Birds, frogs, bells and other sounds of the place, written in brackets.', 'caps', ON),
    mo('cues', 'Cues for warnings', 'Damage, puncture and police warnings written on the screen as well as heard.', 'cues', ON),
  ]);
  add('snd', 'Co-driver', [
    flag('voice', 'Co-driver voice', 'Reads the road aloud: direction, then number, then anything you ought to know.', { fx: () => G.voice() }),
    num('snd_voice', 'Voice level', '', [0, 100, 5, pct], () => Math.round(S.snd.voice * 100), v => { S.snd.voice = v / 100; G.mix(); }),
    { id: 'voiceRate', n: 'Speed', opts: () => [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], get: () => S.snd.voiceRate, set: v => { S.snd.voiceRate = v; G.mix(); } },
    { id: 'notes', n: 'Timing of the calls', opts: () => [['early', 'Early'], ['normal', 'On time'], ['late', 'Late']], get: () => S.snd.notes, set: v => { S.snd.notes = v; G.mix(); } },
    { id: 'voiceName', n: 'Voice', note: 'The voices this device has.', opts: () => [['', 'Default voice'], ...G.voices()], get: () => S.snd.voiceName || '', set: v => { S.snd.voiceName = v; G.mix(); G.say(); } },
  ]);

  add('ctl', 'Controller', [
    { id: 'padMap', n: 'Buttons', act: () => G.bindPad(), label: 'Change and test', note: 'See every button and stick as the game reads them, and give each action the button you like.' },
    { id: 'glyph', n: 'Button names', note: 'Which names the prompts use.', opts: () => [['auto', 'Detect'], ['xbox', 'A B X Y'], ['ps', 'Shapes'], ['nin', 'B A Y X']], get: () => S.pad.glyph, set: v => { S.pad.glyph = v; } },
    num('dz', 'Stick dead zone', 'How far the stick moves before anything happens.', [0, 40, 2, pct], () => S.pad.dz, v => { S.pad.dz = v; }),
    num('sens', 'Steering feel', 'Lower is gentler around the middle. Full lock is always the same.', [50, 150, 10, pct], () => S.pad.sens, v => { S.pad.sens = v; }),
    num('trig', 'Trigger dead zone', 'For triggers that do not rest at zero.', [0, 40, 2, pct], () => S.pad.trig, v => { S.pad.trig = v; }),
    flag('swap', 'Swap sticks', 'Steer with the right stick, look with the left.', { get: () => !!S.pad.swap, set: v => { S.pad.swap = v; } }),
    flag('inv', 'Turn the look up and down', 'Pushing the look stick up looks down.', { get: () => !!S.pad.inv, set: v => { S.pad.inv = v; } }),
    { id: 'rumble', n: 'Rumble', note: 'Hits, landings and rough road, where the browser can.', opts: () => [[0, 'Off'], [0.5, 'Half'], [1, 'Full']], get: () => S.pad.rumble, set: v => { S.pad.rumble = v; G.rumble(0.8, 200); } },
  ]);
  add('ctl', 'Keyboard', [{ id: 'keyMap', n: 'Keys', act: () => G.bindKeys(), label: 'Change', note: 'Every key can be moved. The first ones are those of the original.' }, { id: 'keyList', n: 'All the controls', act: () => G.controls(), label: 'Show' }]);
  add('ctl', 'Touch', [
    { id: 'tcMode', n: 'Steer with', opts: () => [['btn', 'Two buttons'], ['stick', 'A slider']], get: () => S.tc.mode, set: v => { S.tc.mode = v; G.touch(); }, note: 'The slider steers as gently as a stick.' },
    num('tcSize', 'Button size', '', [70, 150, 10, pct], () => S.tc.size, v => { S.tc.size = v; G.touch(); }), num('tcOp', 'Button strength', 'How clearly the buttons show over the road.', [20, 100, 10, pct], () => S.tc.op, v => { S.tc.op = v; G.touch(); }), flag('tcLeft', 'Left-handed', 'Pedals on the left, steering on the right.', { get: () => !!S.tc.left, set: v => { S.tc.left = v; G.touch(); } }),
  ]);

  add('acc', 'Seeing', [
    flag('hv', 'High visibility', 'A bright edge round the car, brighter corner boards and marker poles, solid black readouts and a frame round the pace notes.', { get: () => !!S.acc.hv, set: v => { S.acc.hv = v; G.acc(); } }),
    { id: 'cv', n: 'Colour vision', note: 'Shifts the colours that are hard to tell apart. Nothing in the game is told by colour alone.', opts: () => [['off', 'Standard'], ['protan', 'Red-weak'], ['deutan', 'Green-weak'], ['tritan', 'Blue-weak']], get: () => S.acc.cv, set: v => { S.acc.cv = v; G.grade(); } },
    { id: 'txt', n: 'Text size', opts: () => [[1, 'Normal'], [1.15, 'Large'], [1.3, 'Largest']], get: () => S.acc.txt, set: v => { S.acc.txt = v; G.acc(); } },
    { id: 'hudSize', n: 'Readout size', opts: () => [[0.8, 'Small'], [1, 'Normal'], [1.25, 'Large'], [1.5, 'Largest']], get: () => S.acc.hud, set: v => { S.acc.hud = v; G.acc(); } },
    flag('hudOff', 'Show the readouts', 'The H key and the View button do the same while driving.', { get: () => !G.hudOff(), set: v => G.setHud(v) }),
  ]);
  add('acc', 'Motion and flashes', [
    num('shake', 'Camera shake', 'Bumps, landings and hits.', [0, 100, 10, pct], () => S.acc.shake, v => { S.acc.shake = v; }),
    { id: 'flash', n: 'Lightning and flashes', note: 'Softens storm lightning and photographers. Nothing in the game flashes more than three times a second.', opts: () => [[0, 'Off'], [0.3, 'Soft'], [1, 'Full']], get: () => S.acc.flash, set: v => { S.acc.flash = v; G.acc(); } },
    flag('still', 'Less motion in the menus', '', { get: () => !!S.acc.still, set: v => { S.acc.still = v; G.acc(); } }),
  ]);

  add('gam', 'Game', [
    { id: 'units', n: 'Speed in', opts: () => [['kmh', 'km/h'], ['mph', 'mph']], get: () => S.units, set: v => { S.units = v; G.units(); } },
    flag('ask', 'Ask for the graphics level at each start', 'Off: the game starts with the last level.', { get: () => !G.store.get('noask', false), set: v => G.store.set('noask', !v) }),
    { id: 'offGet', n: 'Play offline', act: () => G.offline(), label: 'Download', note: () => G.offlineText() }, { id: 'offDel', n: 'Remove the offline copy', act: () => G.offlineDel(), label: 'Remove' },
    { id: 'saveOut', n: 'Save code', act: () => G.saveOut(), label: 'Copy', note: 'Best times, ghosts, season and settings as a piece of text to keep or to move to another device. Browsers may clear a game’s saves; this one cannot be cleared.' }, { id: 'saveIn', n: 'Restore from a code', act: () => G.saveIn(), label: 'Paste' },
    { id: 'info', n: 'What drives the car', act: () => G.info(), label: 'Read' }, { id: 'credits', n: 'Credits and licences', act: () => G.credits(), label: 'Read' },
  ]);
  add('gam', 'Start again', [{ id: 'resetTab', n: 'Graphics back to the level', act: () => G.resetGfx(), label: 'Reset', note: 'Clears everything picked by hand under Graphics.' }, { id: 'resetAll', n: 'Reset all to default', act: () => G.resetAll(), label: 'Reset', note: 'Puts every setting back as it was the first time you opened the game: rally, car, camera, graphics, sound, film look and controls. Best times, ghosts and downloaded stages are kept.' }]);
  return items;
}
export const TABS = [['gfx', 'Graphics'], ['cam', 'Camera'], ['snd', 'Sound'], ['ctl', 'Controls'], ['acc', 'Accessibility'], ['gam', 'Game']];

// ---------- the rows themselves ----------
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function rowHTML(it) {
  if (it.act) return `<button class="set act" data-id="${it.id}" data-tab="${it.tab}"><span class="sn">${esc(it.n)}</span><span class="sv">${esc(it.label || 'Open')}</span></button>`;
  const v = it.get(); let t, g = ''; if (it.range) { const [a, b, , f] = it.range; t = f(v); g = `<em class="g" style="--v:${((v - a) / (b - a) * 100).toFixed(1)}%"></em>`; } else { const o = it.opts(), k = o.find(x => x[0] === v); t = (it.show && it.show()) || (k ? k[1] : '–'); }
  return `<button class="set" data-id="${it.id}" data-tab="${it.tab}"><span class="sn">${esc(it.n)}</span><span class="sv"><i></i><b>${esc(t)}${g}</b><i></i></span></button>`;
}
export function step(it, d) { if (it.act) return; if (it.range) { const [a, b, s] = it.range; it.set(Math.max(a, Math.min(b, Math.round((it.get() + d * s) / s) * s))); return; } const o = it.opts(), i = o.findIndex(x => x[0] === it.get()); it.set(o[(i + d + o.length) % o.length][0]); }

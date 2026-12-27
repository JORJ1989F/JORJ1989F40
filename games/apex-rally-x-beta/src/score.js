// Apex Rally X Beta: the new soundtrack, the background sound of each place, the menu sounds, warnings, and the last stage
// of the output (tone, stereo width, balance, mono). Everything is played live by Web Audio from notes written here: no
// recordings, nothing downloaded, so it starts with the first key, click, tap or button and never holds up a stage.
// The original Apex Rally X had no music; "Classic" in Settings is that: engines, roads and effects only.
// Produced by Jack Orville Rose Jr

export const SCORE_DEFAULTS = { music: 0.5, amb: 0.5, menu: 0.6, warn: 0.9, track: 'new', follow: true, pauseMusic: false, mono: false, bal: 0, width: 100, bass: 0, treble: 0, subs: false, caps: false, cues: true, alarm: true };

// which music each rally has: rallies near each other on the map share a sound, and no two neighbouring styles sound alike
const STYLE_OF = {
  fin: 'north', swe: 'north', nor: 'north', isl: 'north', gl: 'north', aq: 'north', uak: 'north', me: 'north',
  mon: 'alpine', sui: 'alpine', fra: 'alpine', ita: 'alpine', cro: 'alpine', por: 'alpine', chl: 'alpine', arg: 'alpine',
  ken: 'desert', mar: 'desert', egy: 'desert', mex: 'desert', aus: 'desert', uaz: 'desert', sar: 'desert', gre: 'desert',
  jap: 'tropic', hi: 'tropic', pr: 'tropic', bra: 'tropic', tha: 'tropic', uhi: 'tropic', ufl: 'tropic',
  wal: 'isles', sco: 'isles', irl: 'isles', nzl: 'isles',
  wva: 'hollow', chs: 'hollow', cln: 'hollow', oh: 'hollow', vt: 'hollow', nh: 'hollow', ri: 'hollow', de: 'hollow', dc: 'hollow', ms: 'hollow', can: 'hollow',
  sd: 'plains', wy: 'plains', mt: 'plains', ne: 'plains', mtn: 'plains', usa: 'plains', offr: 'plains', uco: 'plains',
  wvi: 'highway', fan: 'fae',
};
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const MODE = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], phryd: [0, 1, 4, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], penta: [0, 2, 4, 7, 9, 12, 14] };
// root (MIDI), mode, tempo, swing, the chord degrees of the A and B sections, and the instruments each layer uses
export const THEMES = {
  title: { name: 'Title: Service Park', root: 40, mode: 'minor', bpm: 112, prog: [[0, 5, 3, 6], [0, 5, 6, 4]], kit: 'rock', bass: 'pick', chord: 'stab', lead: 'saw', mood: 'The garage before the start: palm-muted bass, a stab on the off-beat, a riff that climbs' },
  north: { name: 'North: Frost Line', root: 38, mode: 'dorian', bpm: 96, prog: [[0, 6, 3, 4], [0, 3, 6, 4]], kit: 'soft', bass: 'round', chord: 'pad', lead: 'kantele', mood: 'Lakes, snow and spruce: a plucked zither over a slow pad, soft drums' },
  alpine: { name: 'Alpine: Col and Coast', root: 45, mode: 'major', bpm: 120, prog: [[0, 4, 5, 3], [3, 4, 0, 4]], kit: 'brush', bass: 'walk', chord: 'squeeze', lead: 'squeeze', mood: 'Mountain passes and harbour towns: a reedy box over a walking bass' },
  desert: { name: 'Desert: Hot Dust', root: 40, mode: 'phryd', bpm: 104, prog: [[0, 1, 0, 6], [0, 6, 5, 1]], kit: 'hand', bass: 'drone', chord: 'drone', lead: 'reed', mood: 'Red earth and sand: hand drums, a drone and a bending reed' },
  tropic: { name: 'Tropic: Red Mud, Green Rain', root: 43, mode: 'major', bpm: 108, prog: [[0, 3, 4, 3], [5, 3, 4, 4]], kit: 'shaker', bass: 'round', chord: 'marimba', lead: 'bell', mood: 'Rainforest and volcano coasts: marimba and bells over a shaker' },
  isles: { name: 'Isles: Wet Stone', root: 50, mode: 'mixo', bpm: 132, swing: 0.18, prog: [[0, 6, 0, 4], [3, 0, 6, 4]], kit: 'frame', bass: 'round', chord: 'pad', lead: 'fiddle', mood: 'Moor, bog and green lanes: a fiddle line with a frame drum, quick and lilting' },
  hollow: { name: 'Hollow: Morning Fog', root: 43, mode: 'major', bpm: 116, swing: 0.12, prog: [[0, 3, 0, 4], [0, 3, 4, 0]], kit: 'brush', bass: 'walk', chord: 'banjo', lead: 'fiddle', mood: 'West Virginia and the old east: a picked banjo pattern, a fiddle and an upright bass' },
  plains: { name: 'Plains: Big Sky', root: 43, mode: 'mixo', bpm: 92, prog: [[0, 6, 3, 0], [3, 6, 0, 4]], kit: 'brush', bass: 'round', chord: 'strum', lead: 'slide', mood: 'Grass to the horizon: strummed chords and a sliding steel line' },
  highway: { name: 'Highway: No Limit', root: 45, mode: 'minor', bpm: 124, prog: [[0, 5, 6, 4], [0, 3, 4, 4]], kit: 'machine', bass: 'synth', chord: 'arp', lead: 'saw', mood: 'Interstates at full speed: a machine beat, arpeggios and a synth bass' },
  fae: { name: 'Fantasy: Mushroom Dusk', root: 48, mode: 'lydian', bpm: 84, prog: [[0, 1, 4, 0], [5, 1, 4, 4]], kit: 'soft', bass: 'round', chord: 'pad', lead: 'bell', mood: 'Glowing hollows: bells and a slow pad, the Lydian lift' },
  finish: { name: 'Stage complete', root: 45, mode: 'major', bpm: 104, prog: [[0, 3, 4, 0]], kit: 'rock', bass: 'pick', chord: 'stab', lead: 'saw', mood: 'Results: the title riff, major and brighter', calm: 0.6 },
  credits: { name: 'Credits: Long Road Home', root: 41, mode: 'dorian', bpm: 88, prog: [[0, 6, 3, 4], [0, 3, 6, 4]], kit: 'brush', bass: 'round', chord: 'pad', lead: 'kantele', mood: 'The drive home: everything gentler', calm: 0.8 },
};
// measured with tools/loud.mjs (K-weighted, at the default Music level): each piece is trimmed so all of them sit at about -18 LUFS
// on their own, under the engines and the road, and the whole game lands near -16
const TRIM = {title: 0.61, north: 0.966, alpine: 0.653, desert: 0.575, tropic: 0.646, isles: 0.692, hollow: 0.716, plains: 0.759, highway: 0.562, fae: 0.966, finish: 0.692, credits: 0.933};
export const STINGS = { split: 'Split time', finish: 'Finish line', lose: 'Stage lost or retired', rival: 'Rival beaten', record: 'New best time' };
export const UISND = { move: 'Menu: move', ok: 'Menu: choose', back: 'Menu: back', err: 'Menu: not allowed', tab: 'Menu: turn the page' };
export const WARN = { damage: 'Warning: heavy damage', puncture: 'Warning: puncture', police: 'Warning: police behind' };
// the background of each place: wind, birds, insects, water, sea, frogs, crowd murmur at the start
const BED = {
  north: { wind: 0.7, birds: 0.2, water: 0.25 }, alpine: { wind: 0.5, birds: 0.5, bells: 0.15 }, desert: { wind: 0.8, insects: 0.2 }, tropic: { insects: 0.6, birds: 0.8, frogs: 0.4, water: 0.2 },
  isles: { wind: 0.6, birds: 0.35, sea: 0.2 }, hollow: { birds: 0.8, water: 0.3, insects: 0.25 }, plains: { wind: 0.65, insects: 0.45, birds: 0.25 }, highway: { wind: 0.4 }, fae: { wind: 0.25, bells: 0.5, water: 0.3, insects: 0.2 },
};
const SEA = { me: 1, ri: 0.8, de: 0.6, pr: 0.8, uhi: 1, ufl: 0.6, cro: 0.7, sar: 0.8, gl: 0.6, sco: 0.4, irl: 0.5, isl: 0.5 };

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Score {
  constructor(audio) { this.a = audio; this.mix = { ...SCORE_DEFAULTS }; this.theme = null; this.want = null; this.layers = { base: 1, drive: 0, chase: 0, hurt: 0 }; this.paused = false; this.capEl = null; this.events = []; }
  get ctx() { return this.a.ctx; }
  // called once the game's sound has started from a key, click, tap or button
  attach() {
    const ctx = this.ctx; if (!ctx || this.out) return;
    const A = this.a; try { A.comp.disconnect(); } catch (e) { /* not yet connected */ }
    // tone, width, balance and mono, in that order, after the game's own compressor ("Even out loud and quiet")
    this.bassF = ctx.createBiquadFilter(); this.bassF.type = 'lowshelf'; this.bassF.frequency.value = 140;
    this.trebF = ctx.createBiquadFilter(); this.trebF.type = 'highshelf'; this.trebF.frequency.value = 5200;
    A.comp.connect(this.bassF); this.bassF.connect(this.trebF);
    const sp = ctx.createChannelSplitter(2), mg = ctx.createChannelMerger(2); this.trebF.connect(sp);
    // mid/side: L' = M + wS, R' = M - wS, with M = (L+R)/2 and S = (L-R)/2
    const g = () => ctx.createGain(); this.w = { ll: g(), lr: g(), rl: g(), rr: g() };
    sp.connect(this.w.ll, 0); sp.connect(this.w.lr, 0); sp.connect(this.w.rl, 1); sp.connect(this.w.rr, 1);
    this.w.ll.connect(mg, 0, 0); this.w.rl.connect(mg, 0, 0); this.w.lr.connect(mg, 0, 1); this.w.rr.connect(mg, 0, 1);
    this.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); mg.connect(this.pan);
    this.peak = ctx.createDynamicsCompressor(); this.peak.threshold.value = -1.5; this.peak.knee.value = 0; this.peak.ratio.value = 20; this.peak.attack.value = 0.002; this.peak.release.value = 0.1; // a guard so nothing clips
    this.pan.connect(this.peak); this.peak.connect(ctx.destination); this.out = this.peak;
    // the new buses, all under Master
    this.bus = { music: g(), amb: g(), menu: g(), warn: g() }; for (const b of Object.values(this.bus)) b.connect(A.master);
    this.mus = { base: g(), drive: g(), chase: g(), hurt: g() }; this.duck = g(); this.trim = g(); for (const b of Object.values(this.mus)) b.connect(this.duck); this.duck.connect(this.trim); this.trim.connect(this.bus.music);
    this.rev = ctx.createConvolver(); { const n = ctx.sampleRate * 2.2 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = mulberry(7 + c); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 3); } this.rev.buffer = b; }
    this.revIn = g(); this.revIn.gain.value = 0.22; this.revIn.connect(this.rev); this.rev.connect(this.bus.music);
    this.noiseB = (() => { const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = mulberry(3); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; return b; })();
    this.brownB = (() => { const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = mulberry(5); let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (r() * 2 - 1)) / 1.02; d[i] = l * 3.5; } return b; })();
    this.bedL = {}; for (const [k, f, q, br] of [['wind', 'lowpass', 380, 1], ['water', 'bandpass', 640, 1], ['sea', 'lowpass', 520, 1], ['hush', 'highpass', 5200, 0]]) { const s = ctx.createBufferSource(); s.buffer = br ? this.brownB : this.noiseB; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = f; fl.frequency.value = q; const v = g(); v.gain.value = 0; s.connect(fl); fl.connect(v); v.connect(this.bus.amb); s.start(); this.bedL[k] = { v, fl }; }
    this.setMix(); this.timer = setInterval(() => this.pump(), 50);
  }
  setMix(m) {
    Object.assign(this.mix, m || {}); const M = this.mix, ctx = this.ctx; if (!ctx || !this.out) return; const t = ctx.currentTime, s = (p, v) => p.setTargetAtTime(v, t, 0.05);
    const on = M.track !== 'classic'; s(this.bus.music.gain, on ? M.music * 0.8 : 0); s(this.bus.amb.gain, M.amb * 0.9); s(this.bus.menu.gain, M.menu); s(this.bus.warn.gain, M.warn);
    s(this.bassF.gain, M.bass); s(this.trebF.gain, M.treble);
    const w = M.mono ? 0 : M.width / 100, a = (1 + w) / 2, b = (1 - w) / 2; s(this.w.ll.gain, a); s(this.w.rr.gain, a); s(this.w.lr.gain, b); s(this.w.rl.gain, b);
    if (this.pan.pan) s(this.pan.pan, M.mono ? 0 : M.bal / 100);
  }
  // ---- music
  play(key) { this.want = THEMES[key] ? key : 'title'; if (!this.ctx || !this.out) return; if (this.theme && this.theme.key === this.want) return; const T = THEMES[this.want];
    const ctx = this.ctx, now = ctx.currentTime, bar = 240 / T.bpm; this.theme = { key: this.want, T, t0: this.theme ? Math.ceil((now + 0.1 - this.theme.t0) / (240 / this.theme.T.bpm)) * (240 / this.theme.T.bpm) + this.theme.t0 : now + 0.15, step: 0, r: mulberry(this.want.length * 977 + 11), bars: 0, fill: 0 };
    // starts on the next bar line of what was playing, so a change of place never cuts a note off
    this.theme.t0 = Math.max(this.theme.t0, now + 0.05); this.nextT = this.theme.t0; this.trim.gain.setTargetAtTime(TRIM[this.want] || 1, this.theme.t0, 0.3); void bar; }
  styleFor(id) { return STYLE_OF[id] || 'hollow'; }
  stage(id, o = {}) { this.play(this.styleFor(id)); this.bed(id, o); }
  pump() {
    const ctx = this.ctx; if (!ctx || !this.theme || ctx.state !== 'running') return; const T = this.theme.T, st = 60 / T.bpm / 4, ahead = ctx.currentTime + 0.25;
    const t = ctx.currentTime, M = this.mix, L = this.layers, follow = M.follow, pz = this.paused && !M.pauseMusic;
    const sg = (b, v) => b.gain.setTargetAtTime(v, t, 0.4); sg(this.mus.base, pz ? 0 : 1); sg(this.mus.drive, pz ? 0 : follow ? L.drive : 0.6); sg(this.mus.chase, pz ? 0 : follow ? L.chase : 0); sg(this.mus.hurt, pz ? 0 : follow ? L.hurt : 0);
    while (this.nextT < ahead) { this.note16(this.nextT, this.theme.step); this.nextT += st * (this.theme.step % 2 ? 1 - (T.swing || 0) : 1 + (T.swing || 0)); this.theme.step++; }
    // occasional sounds of the place
    if (this.bedW) { for (const [k, v] of Object.entries(this.bedW)) { if (!v || this.bedL[k]) continue; this.bedN[k] = (this.bedN[k] ?? t + 1 + Math.random() * 3); if (t > this.bedN[k]) { this.bedN[k] = t + ({ birds: 2, insects: 0.8, frogs: 1.2, bells: 9 }[k] || 3) + Math.random() * ({ birds: 6, insects: 1, frogs: 2, bells: 12 }[k] || 4); this.critter(k, v); } } }
  }
  // one sixteenth of the bar: what every instrument does on it. The form is 64 bars (A A B A A B B A, eight bars each), at least
  // 116 s at the quickest tempo, and the lead line is made fresh every bar, so no stretch of a piece ever comes round the same
  note16(t, n) {
    const th = this.theme, T = th.T, s = n % 16, barN = Math.floor(n / 16), sec = Math.floor(barN / 8) % 8, P = T.prog[[0, 0, 1, 0, 0, 1, 1, 0][sec] && T.prog[1] ? 1 : 0], deg = P[barN % 4], m = MODE[T.mode], calm = T.calm || 0;
    if (s === 0) { th.r = mulberry(barN * 131 + T.root); if (barN % 8 === 7) th.fill = 1; else th.fill = 0; }
    const sc = (d, o = 0) => T.root + m[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + o), r = th.r, B = this.mus;
    const chordN = [sc(deg, 1), sc(deg + 2, 1), sc(deg + 4, 1)];
    // drums
    const k = T.kit, kick = (s === 0 || s === 8 || (k === 'rock' && s === 10) || (k === 'machine' && s % 4 === 0) || (k === 'hand' && (s === 3 || s === 11))) && !(calm && s === 8);
    if (kick) this.kick(t, k === 'soft' || k === 'frame' ? 0.5 : 0.8, B.base);
    if ((s === 4 || s === 12) && k !== 'hand') this.snare(t, k === 'brush' || k === 'soft' ? 0.18 : 0.42, k === 'brush' || k === 'soft' ? 'brush' : 'snare', B.drive);
    if (k === 'hand' && (s % 4 === 2 || (r() < 0.35 && s % 2))) this.hand(t, 0.35 + r() * 0.2, B.drive);
    if (k === 'frame' && s % 4 === 0) this.hand(t, 0.5, B.base, 90);
    if (s % 2 === 0 && k !== 'hand') this.hat(t, s % 4 ? 0.1 : 0.16, k === 'shaker' ? 'shaker' : 'hat', B.drive);
    if (s % 2 === 1) this.hat(t, 0.11, 'hat', B.chase);
    if (th.fill && s >= 12) this.snare(t, 0.22 + (s - 12) * 0.06, 'snare', B.drive);
    // bass
    const bt = T.bass, bn = sc(deg, -1);
    if (bt === 'walk') { if (s % 4 === 0) this.bass(t, s === 0 ? bn : sc(deg + [0, 2, 4, 5][s / 4], -1), 0.5, 0.22, B.base); }
    else if (bt === 'pick') { if (s % 2 === 0) this.bass(t, s % 8 === 6 ? bn + 12 : bn, 0.12, 0.26, B.base); }
    else if (bt === 'synth') { if (s % 2 === 0 || r() < 0.2) this.bass(t, s % 4 === 2 ? bn + 12 : bn, 0.11, 0.24, B.base, 'sawtooth'); }
    else if (bt === 'drone') { if (s === 0) this.pad(t, [T.root - 12, T.root - 5], 240 / T.bpm, 0.08, B.base, 'sawtooth', 500); }
    else if (s === 0 || (s === 10 && r() < 0.6)) this.bass(t, bn, 0.4, 0.26, B.base);
    if (s % 4 === 0) this.bass(t, bn + 12, 0.1, 0.12, B.chase, 'square');
    // chords
    const ct = T.chord, bar = 240 / T.bpm;
    if (ct === 'pad' && s === 0) this.pad(t, chordN, bar * 0.98, 0.07, B.base);
    if (ct === 'stab' && (s === 2 || s === 10 || (s === 7 && r() < 0.5))) this.pad(t, chordN, 0.12, 0.09, B.drive, 'sawtooth', 2400);
    if (ct === 'squeeze' && s % 4 === 2) this.pad(t, chordN, 0.16, 0.06, B.drive, 'square', 1800);
    if (ct === 'marimba' && (s % 4 === 0 || (s % 2 === 0 && r() < 0.4))) this.pluck(t, chordN[(s / 2) % 3 | 0] + (s > 8 ? 12 : 0), 0.18, 0.5, B.base, 'marimba');
    if (ct === 'banjo') this.pluck(t, [chordN[0], chordN[1], chordN[2] + 12, chordN[1], chordN[0] + 12, chordN[2]][n % 6] , 0.13, 0.25, B.drive, 'banjo');
    if (ct === 'strum' && (s === 0 || s === 6 || s === 10 || s === 14)) chordN.concat([chordN[0] + 12]).forEach((q, i) => this.pluck(t + i * 0.012, q - 12, 0.12, 0.6, B.base, 'guitar'));
    if (ct === 'arp') this.pluck(t, chordN[[0, 1, 2, 1][s % 4]] + (s >= 8 ? 12 : 0), 0.08, 0.16, B.drive, 'arp');
    if (ct === 'drone' && s % 8 === 4 && r() < 0.6) this.pluck(t, sc(deg + 4, 1), 0.1, 0.4, B.drive, 'oud');
    // the lead: a short phrase every other bar, made fresh each bar from the scale, landing on the chord
    if (barN % 2 === 1 && !calm && s % 2 === 0 && r() < 0.62) { const d = deg + [0, 2, 4, 5, 4, 2, 1, 0][s / 2] + (r() < 0.25 ? 1 : 0); this.lead(t, sc(d, 1), 60 / T.bpm / 2 * (r() < 0.3 ? 2 : 1), T.lead, B.drive); }
    if (calm && s === 0 && barN % 2 === 0) this.lead(t, sc(deg + 4, 1), bar * 0.6, T.lead, B.base);
    // trouble: a low pulse under everything when the car is badly hurt
    if (s % 8 === 0) this.pad(t, [T.root - 24 + 1], 0.35, 0.09, B.hurt, 'sine', 300);
    if (s === 0) this.pad(t, [sc(deg + 6, 0)], bar, 0.04, B.chase, 'sawtooth', 900);
  }
  env(g, t, a, peak, dur, rel = 0.08) { const p = g.gain; p.cancelScheduledValues(t); p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(0, t + Math.max(a, dur), rel); }
  osc(type, f, t, end, out) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(out); o.start(t); o.stop(end); return o; }
  kick(t, v, out) { const c = this.ctx, g = c.createGain(); g.connect(out); const o = this.osc('sine', 130, t, t + 0.4, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); this.env(g, t, 0.003, v, 0.05, 0.09); }
  noise(t, dur, type, f, q, v, out, a = 0.002, rel = 0.05) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseB; s.playbackRate.value = 0.8 + Math.random() * 0.4; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + rel * 5); this.env(g, t, a, v, dur, rel); return g; }
  snare(t, v, kind, out) { if (kind === 'brush') { this.noise(t, 0.08, 'bandpass', 3000, 0.6, v, out, 0.01, 0.08); return; } this.noise(t, 0.04, 'bandpass', 1800, 0.7, v, out, 0.001, 0.06); const g = this.ctx.createGain(); g.connect(out); this.osc('triangle', 190, t, t + 0.15, g); this.env(g, t, 0.001, v * 0.5, 0.02, 0.04); }
  hat(t, v, kind, out) { this.noise(t, kind === 'shaker' ? 0.04 : 0.015, 'highpass', kind === 'shaker' ? 5000 : 8000, 0.7, v * (0.8 + Math.random() * 0.4), out, kind === 'shaker' ? 0.012 : 0.001, 0.02); }
  hand(t, v, out, f = 220) { const g = this.ctx.createGain(); g.connect(out); const o = this.osc('sine', f * (0.95 + Math.random() * 0.1), t, t + 0.3, g); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.15); this.env(g, t, 0.002, v, 0.03, 0.06); this.noise(t, 0.01, 'bandpass', 1200, 1, v * 0.3, out); }
  bass(t, n, dur, v, out, type = 'triangle') { const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = type === 'triangle' ? 900 : 700; fl.connect(g); g.connect(out); this.osc(type, NOTE(n), t, t + dur + 0.5, fl); this.env(g, t, 0.006, v, dur, 0.06); }
  pad(t, ns, dur, v, out, type = 'sawtooth', cut = 1200) { const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.connect(g); g.connect(out); g.connect(this.revIn); for (const n of ns) for (const d of [-6, 6]) { const o = this.osc(type, NOTE(n), t, t + dur + 1.5, fl); o.detune.value = d; } this.env(g, t, Math.min(0.4, dur * 0.3), v, dur, 0.3); }
  pluck(t, n, dur, v, out, kind) { const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; const f = NOTE(n); fl.frequency.setValueAtTime(Math.min(9000, f * ({ banjo: 9, guitar: 6, marimba: 3, arp: 8, oud: 7 }[kind] || 6)), t); fl.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur * 2); fl.connect(g); g.connect(out); g.connect(this.revIn);
    const type = { banjo: 'square', guitar: 'sawtooth', marimba: 'sine', arp: 'sawtooth', oud: 'sawtooth' }[kind] || 'triangle'; this.osc(type, f, t, t + dur * 4 + 0.3, fl); if (kind === 'marimba') this.osc('sine', f * 4, t, t + 0.08, g); this.env(g, t, 0.002, v * (kind === 'marimba' ? 0.5 : 0.22), 0.01, dur * (kind === 'banjo' ? 0.9 : 1.6)); }
  lead(t, n, dur, kind, out) { const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = { saw: 2600, fiddle: 3200, squeeze: 2200, slide: 2400, reed: 2000, kantele: 3600, bell: 6000 }[kind] || 2500; fl.connect(g); g.connect(out); g.connect(this.revIn);
    const f = NOTE(n), type = { saw: 'sawtooth', fiddle: 'sawtooth', squeeze: 'square', slide: 'triangle', reed: 'square', kantele: 'triangle', bell: 'sine' }[kind] || 'triangle'; const o = this.osc(type, kind === 'slide' || kind === 'reed' ? f * 0.94 : f, t, t + dur + 0.8, fl);
    if (kind === 'slide' || kind === 'reed') o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    if (kind === 'fiddle' || kind === 'squeeze' || kind === 'reed') { const lfo = this.osc('sine', 5.5, t, t + dur + 0.8, c.createGain()), lg = c.createGain(); lfo.disconnect(); lfo.connect(lg); lg.gain.value = f * 0.008; lg.connect(o.frequency); }
    if (kind === 'bell') { const m = this.osc('sine', f * 3.5, t, t + dur + 0.8, c.createGain()), mg = c.createGain(); m.disconnect(); m.connect(mg); mg.gain.setValueAtTime(f * 2, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.6); mg.connect(o.frequency); }
    const pluck = kind === 'kantele' || kind === 'bell'; this.env(g, t, pluck ? 0.003 : 0.03, pluck ? 0.14 : 0.08, pluck ? 0.01 : dur * 0.85, pluck ? 0.5 : 0.08); }
  // ---- action
  // speed 0..1, chase 0..1 (police heat), hurt 0..1 (damage): layers come and go, the tune keeps going
  action(o) { const L = this.layers; L.drive = Math.min(1, 0.35 + (o.speed || 0) * 0.9); L.chase = o.chase || 0; L.hurt = Math.max(0, ((o.hurt || 0) - 0.55) / 0.45); }
  duckFor(sec) { if (!this.out) return; const p = this.duck.gain, t = this.ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(0.45, t, 0.05); p.setTargetAtTime(1, t + sec, 0.4); }
  pause(p) { this.paused = p; }
  stinger(kind) {
    if (!this.out || this.mix.track === 'classic') return; const T = (this.theme && this.theme.T) || THEMES.title, m = MODE[T.mode], t = this.ctx.currentTime + 0.02, o = this.bus.music, sc = d => T.root + 12 + m[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const seq = { split: [[0, 0], [4, 0.09]], finish: [[0, 0], [2, 0.12], [4, 0.24], [7, 0.36]], lose: [[4, 0], [3, 0.16], [1, 0.32], [0, 0.48]], rival: [[4, 0], [7, 0.1]], record: [[0, 0], [4, 0.08], [7, 0.16], [9, 0.24], [11, 0.32]] }[kind] || [[0, 0]];
    for (const [d, dt] of seq) this.lead(t + dt, sc(d), 0.18, kind === 'lose' ? 'slide' : 'bell', o);
    if (kind === 'finish' || kind === 'record') this.duckFor(1.2);
  }
  // ---- the menu: pages of a road book, a pencil tick, a rubber stamp
  ui(kind) {
    if (!this.out) return; const t = this.ctx.currentTime, o = this.bus.menu;
    if (kind === 'move') { this.noise(t, 0.012, 'bandpass', 2600 + Math.random() * 400, 2, 0.22, o); const g = this.ctx.createGain(); g.connect(o); this.osc('triangle', 1320, t, t + 0.06, g); this.env(g, t, 0.001, 0.05, 0.01, 0.02); }
    else if (kind === 'ok') { this.kick(t, 0.35, o); this.noise(t, 0.03, 'lowpass', 1200, 0.7, 0.35, o); const g = this.ctx.createGain(); g.connect(o); this.osc('triangle', 880, t + 0.02, t + 0.2, g); this.osc('triangle', 1320, t + 0.07, t + 0.25, g); this.env(g, t + 0.02, 0.002, 0.08, 0.06, 0.05); }
    else if (kind === 'back') { this.noise(t, 0.05, 'bandpass', 1500, 0.8, 0.2, o, 0.01, 0.05); const g = this.ctx.createGain(); g.connect(o); const q = this.osc('triangle', 990, t, t + 0.2, g); q.frequency.exponentialRampToValueAtTime(620, t + 0.12); this.env(g, t, 0.002, 0.07, 0.06, 0.04); }
    else if (kind === 'err') { const g = this.ctx.createGain(); g.connect(o); this.osc('square', 150, t, t + 0.25, g); this.osc('square', 158, t, t + 0.25, g); this.env(g, t, 0.003, 0.06, 0.12, 0.04); }
    else if (kind === 'tab') this.noise(t, 0.14, 'bandpass', 1900, 0.4, 0.25, o, 0.03, 0.06);
  }
  // ---- warnings: never later than the event, louder than the music
  warn(kind) {
    if (!this.out) return; const t = this.ctx.currentTime, o = this.bus.warn; if (kind === 'damage' && !this.mix.alarm) return;
    const pat = { damage: [[740, 0], [554, 0.16], [740, 0.32]], puncture: [[1046, 0], [1046, 0.12]], police: [[660, 0], [880, 0.2]] }[kind] || [[880, 0]];
    for (const [f, dt] of pat) { const g = this.ctx.createGain(); g.connect(o); this.osc('square', f, t + dt, t + dt + 0.14, g); this.env(g, t + dt, 0.003, 0.08, 0.09, 0.02); }
    this.duckFor(0.6); this.caption({ damage: 'Alarm: the car is badly damaged', puncture: 'A tyre has gone flat', police: 'Police siren behind you' }[kind] || kind, 'cue');
  }
  // ---- the background of the place
  bed(id, o = {}) {
    if (!this.out) { this.bedWant = [id, o]; return; } const st = this.styleFor(id), W = id === 'menu' ? { wind: 0.15 } : { ...(BED[st] || {}) }, t = this.ctx.currentTime; if (SEA[id]) W.sea = SEA[id]; if (o.night) { W.birds = 0; W.insects = Math.max(W.insects || 0, 0.6); } if (o.rain) W.hush = 1; if (o.snow) { W.insects = 0; W.frogs = 0; }
    const lv = { wind: 0.45, water: 0.35, sea: 0.4, hush: 0.06 }; for (const k of Object.keys(this.bedL)) this.bedL[k].v.gain.setTargetAtTime((W[k] || 0) * lv[k], t, 1.2); this.bedW = W; this.bedN = {};
  }
  critter(k, v) {
    const t = this.ctx.currentTime, o = this.bus.amb, pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null, out = pan || o; if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(o); }
    if (k === 'birds') { const f = 2000 + Math.random() * 1800, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) { const g = this.ctx.createGain(); g.connect(out); const q = this.osc('sine', f * (1 + (Math.random() - 0.5) * 0.25), t + i * 0.11, t + i * 0.11 + 0.12, g); q.frequency.exponentialRampToValueAtTime(f * 1.25, t + i * 0.11 + 0.08); this.env(g, t + i * 0.11, 0.01, 0.03 * v, 0.04, 0.02); } }
    else if (k === 'insects') { for (let i = 0; i < 5; i++) { const g = this.ctx.createGain(); g.connect(out); this.osc('square', 4200 + (i & 1) * 110, t + i * 0.05, t + i * 0.05 + 0.03, g); this.env(g, t + i * 0.05, 0.002, 0.006 * v, 0.015, 0.01); } }
    else if (k === 'frogs') { const g = this.ctx.createGain(); g.connect(out); const q = this.osc('sawtooth', 210, t, t + 0.25, g); q.frequency.exponentialRampToValueAtTime(140, t + 0.18); this.env(g, t, 0.01, 0.02 * v, 0.1, 0.04); }
    else if (k === 'bells') { for (const [m, i] of [[1, 0], [2.01, 1], [2.76, 2]]) { const g = this.ctx.createGain(); g.connect(out); this.osc('sine', 660 * m, t, t + 3, g); this.env(g, t, 0.003, 0.025 * v / (i + 1), 0.01, 1.2); } }
    this.caption({ birds: 'Birds', frogs: 'Frogs', bells: 'Distant bells' }[k], 'cap');
  }
  // ---- words on the screen for what is heard: subtitles for the co-driver, captions for sounds, cues for warnings
  caption(text, kind) {
    if (!text) return; const M = this.mix; if (kind === 'sub' ? !M.subs : kind === 'cap' ? !M.caps : !M.cues) return; const el = this.capEl || (this.capEl = document.getElementById('caps')); if (!el) return;
    const p = document.createElement('p'); p.className = kind; p.textContent = kind === 'cap' ? '[' + text + ']' : text; el.appendChild(p); while (el.children.length > 3) el.firstChild.remove(); setTimeout(() => p.remove(), kind === 'sub' ? 3200 : 2400);
  }
  // for the sound test screen
  list() { return [...Object.entries(THEMES).map(([k, v]) => ['music', k, v.name]), ...Object.entries(STINGS).map(([k, v]) => ['sting', k, v]), ...Object.entries(UISND).map(([k, v]) => ['ui', k.slice(0), v]), ...Object.entries(WARN).map(([k, v]) => ['warn', k, v])]; }
  test(kind, k) { if (kind === 'music') { this.theme = null; this.play(k); } else if (kind === 'sting') this.stinger(k); else if (kind === 'ui') this.ui(k); else if (kind === 'warn') this.warn(k); }
}

'use strict';
/* Sieges, Clash style (2.122.0). Loaded after siege2.js. You look down on their island and bring an army:
   your own character as the hero (your stats, class and class skill) and troops. Tap the coast to drop them,
   a few at a time, wherever you like. Once ashore they fight on their own and go for the nearest thing:
   - 🗡️ Swordsmen: quick, hit anything.            - 🪓 Brutes: slow and tough, smash walls 3× harder.
   - 🏹 Archers: shoot from 2 hexes away, weak.     - ✨ Healers: heal whoever is hurt nearby, don't fight.
   Tap a building to send your hero at it, and press 1 (or the button) for the class skill.
   The island fights back as before: towers shoot the nearest attacker in range (the mage tower splashes),
   guards come out and fight the nearest attacker, traps spring on whoever steps on them.
   Same 3 minutes, same stars (half destroyed, the banner at the great hall, everything), same rewards.
   The auto-battle uses the same army and the same sim: it lands everything on the side you picked.
   The sim is fixed-tick and seeded. A played run saves its orders (what you dropped, where, and when) as a
   short text track, so the replay is exact. Runs from before 2.122 (one attacker, no ch.army) replay with sgRun. */

const SGA = {
  space: 12,         // army space with no War Camp (troops.js: the camp raises it, up to 48)
  hero: { reach: 1.05 },
  // 2.134 (troop stage T1): pref is what a troop goes for first: any, wall, loot, defence (towers) or guard.
  // tier: when it unlocks (troops.js), ek: the Ember share of its upgrade cost (the rest is Lumen).
  // col, sc, hair: its colour, size and hair as a stand-in on the hero rig (real models come in T2)
  types: {
    // hp and dps are shares of your own (the hero's) health and damage, so troops grow with you
    sword: { n: 'Swordsman', ns: 'Swordsmen', e: '🗡️', o: 'Knight', sz: 1, hp: .11, dps: .07, sp: 1.25, r: 0, pref: 'any', tier: 1, ek: .75, col: '#4dabf7', sc: .46, hair: 'h_short', d: 'Quick and cheap, hits anything' },
    archer: { n: 'Archer', ns: 'Archers', e: '🏹', o: 'Rogue', sz: 1, hp: .055, dps: .06, sp: 1.15, r: 2, pref: 'any', tier: 1, ek: .25, col: '#51cf66', sc: .43, hair: 'h_long', d: 'Shoots from 2 hexes away, over walls. Fragile' },
    brute: { n: 'Brute', ns: 'Brutes', e: '🪓', o: 'Barbarian', sz: 3, hp: .32, dps: .095, sp: .85, r: 0, wall: 3, pref: 'any', tier: 1, ek: .75, col: '#e8590c', sc: .6, hair: 'h_bald', d: 'Slow and tough, smashes walls 3× harder' },
    healer: { n: 'Healer', ns: 'Healers', e: '✨', o: 'Mage', sz: 4, hp: .16, heal: .03, sp: 1, r: 2, pref: 'heal', tier: 1, ek: .25, col: '#9775fa', sc: .44, hair: 'h_topknot', d: 'Heals the most hurt troop nearby, never attacks' },
    scamp: { n: 'Scamp', ns: 'Scamps', e: '🍄', o: 'Rogue', sz: 1, hp: .07, dps: .06, sp: 1.6, r: 0, loot: 2, pref: 'loot', tier: 1, ek: .75, col: '#c0a36e', sc: .36, hair: 'h_mohawk', d: 'Fast. Runs for the banks and treasury first and hits them 2× harder' },
    boom: { n: 'Boomcap', ns: 'Boomcaps', e: '💣', o: 'Barbarian', sz: 2, hp: .06, dps: .06, sp: 1.5, r: 0, boom: .4, pref: 'wall', tier: 1, ek: .75, col: '#fa5252', sc: .38, hair: 'h_spiky', d: 'Runs at the nearest wall and blows up: 40% of a wall, and the walls next to it' },
    // 2.137 (troop stage T3): tier 2, from player level 8 with a level 2 Drill Yard
    stone: { n: 'Stoneback', ns: 'Stonebacks', e: '🪨', o: 'Barbarian', sz: 6, hp: .7, dps: .06, sp: .7, r: 0, pref: 'defence', tier: 2, ek: .8, col: '#868e96', sc: .7, hair: 'h_bald', bar: 2, d: 'A big, slow tank that walks straight for the towers and soaks up their fire' },
    charger: { n: 'Charger', ns: 'Chargers', e: '🦖', o: 'Barbarian', sz: 5, hp: .28, dps: .11, sp: 1.7, r: 0, pref: 'defence', jump: 1, tier: 2, ek: .75, col: '#e8590c', sc: .55, hair: 'h_spiky', bar: 1.5, d: 'Fast tower hunter that jumps over single walls (not cliffs or moats). Weak to traps and guards' },
    lmage: { n: 'Lumen Mage', ns: 'Lumen Mages', e: '🔮', o: 'Mage', sz: 4, hp: .1, dps: .09, sp: 1, r: 2, splash: 1, pref: 'any', tier: 2, ek: .25, col: '#ffd43b', sc: .44, hair: 'h_topknot', bar: 1.2, d: 'Casts from 2 hexes away and hits everything within 1 hex of its target: walls, buildings and guards' },
    // 2.138 (troop stage T4): tier 3 flyers, from player level 14 with a level 3 Drill Yard. air: they fly over walls,
    // moats, cliffs and ground traps; only archer towers, Sunlances, Skybolts, Sky snares and guards can hurt them
    bee: { n: 'Armabee', ns: 'Armabees', e: '🐝', o: 'Rogue', sz: 4, hp: .34, dps: .18, sp: 1.3, r: 1, pref: 'defence', air: 1, tier: 3, ek: .4, col: '#ffc531', sc: .4, hair: 'h_short', bar: 1, d: 'Flies straight over walls, moats and cliffs to the towers. Ground traps and mage towers can\'t touch it' },
    drake: { n: 'Ember Drake', ns: 'Ember Drakes', e: '🐉', o: 'Barbarian', sz: 12, hp: 1.1, dps: .3, sp: .9, r: 1.5, splash: 1, pref: 'any', air: 1, tier: 3, ek: .7, col: '#e8590c', sc: .6, hair: 'h_bald', bar: 1.6, d: 'A big flying dragon that breathes fire on everything within 1 hex of its target. Ignores walls, moats and cliffs' },
    // 2.139 (troop stage T5): tier 3. hide: seconds it can't be seen after landing (towers, guards and traps miss it); guard: × vs guards
    wisp: { n: 'Wisp', ns: 'Wisps', e: '👻', o: 'Rogue', sz: 3, hp: .09, dps: .08, guard: 2, sp: 1.4, r: 0, pref: 'guard', hide: 5, tier: 3, ek: .3, col: '#e7f5ff', sc: .42, hair: 'h_long', bar: 1.3, d: 'Unseen for its first 5 seconds: slips past towers, traps and guards, then ambushes the guards. Hits guards 2× harder' },
  },
  order: ['sword', 'archer', 'brute', 'healer', 'scamp', 'boom', 'stone', 'charger', 'lmage', 'bee', 'drake', 'wisp'],
  def: { sword: 5, archer: 4, brute: 1, healer: 0, scamp: 0, boom: 0, stone: 0, charger: 0, lmage: 0, bee: 0, drake: 0, wisp: 0 },
  v: 7, // the rules a new run is played with (ch.v). 3 = 2.137: the mage tower's blind spot, archer towers finish what they hurt, Sunlances and Gust traps.
        // 4 = 2.138: flyers, Skybolts and Sky snares; the mage tower can't hit flyers
        // 5 = 2.139: siege spells (ch.sp) and Wisps that can't be seen for their first seconds
        // 6 = 2.140: the balance pass (t6 below, SG.t6 in sgT6), spells grow with your Mind, and allies (ch.al) who lent a hand
        // 7 = 2.141: your hero's Body move (ch.bm) and siege engines from the Siege Workshop (ch.en)
  alt: 1.7, // 2.138: how high flyers fly above the ground
  lvm: [1, 1.12, 1.25, 1.4, 1.55], // troop level: × its health and damage shares
  jumpT: .6, // 2.137: seconds a charger's jump over a wall adds (before its speed)
  // 2.140 (troop stage T6): the balance pass. Changes to the troops above for runs played with the v6 rules (older runs keep
  // the numbers they were played with). Why each one changed is in siege-troops/t6-tuning.md
  t6: {
    scamp: { hp: .08, dps: .07, loot: 2.5 },
    boom: { hp: .07 },
    healer: { heal: .035 },
    stone: { hp: .75 },
    charger: { hp: .3, dps: .12 },
    bee: { hp: .3, dps: .14 },
    drake: { hp: .85, dps: .24 },
    wisp: { hp: .1 },
  },
  // 2.140: a housemate who lent a hand, dropped like a troop: their own published character (stats, health, class passives,
  // no class skill). keep: × their health and damage by Keep of Allies level; n: how many can come, by Keep level
  ally: { n: 'Ally', ns: 'Allies', e: '🤝', sz: 0, r: 0, pref: 'any', bar: 1.6, keep: [1, 1.05, 1.1, 1.15, 1.2], max: [1, 1, 2, 2, 3] },
  // 2.140: siege spells grow with your Mind (v6): × (a + Mind / b), between lo and hi
  spMind: { a: .75, b: 200, lo: .8, hi: 1.5 },
};
// 2.141 (troop stage T7): siege engines, built by the Siege Workshop on the house island (one comes with each attack, no army space).
// Same shape as a troop: hp and dps are shares of your own; their level is the Workshop's (ch.tl). eng: an engine (guards don't
// stop it, Gust traps can't throw it). pref 'hall': the ram rolls for the great hall and smashes whatever's in its way.
SGA.engines = {
  ram: { n: 'Battering ram', ns: 'Battering ram', e: '🪵', sz: 0, hp: 1.1, dps: .2, wall: 5, sp: .55, r: 0, pref: 'hall', eng: 1, bar: 1.5, ws: 1, d: 'Rolls for the great hall and smashes walls and gates 5× harder. Tough, but slow' },
  cata: { n: 'Catapult', ns: 'Catapult', e: '☄️', sz: 0, hp: .45, dps: .22, sp: .45, r: 3.5, splash: 1, pref: 'defence', eng: 1, bar: 1.5, ws: 2, d: 'Lobs boulders at towers from 4 hexes away, hitting everything within 1 hex. Fragile up close' },
};
// 2.141: your hero's second ability, from your first equipped Body move (fight.js), once a run (key Q). [kind, strength]
// smash: your next hit lands this many seconds of your damage at once; whirl: everything within 1 hex takes that many
// seconds of your damage; rush: ×1.6 speed and damage for that many seconds (phoenix also heals); heal: a share of your
// health back; guard: a shield worth a share of your health. All × your Body (sgbBodyK), like spells with Mind.
const SGB = {
  of: { jab: ['smash', 4], burn: ['smash', 5], haymaker: ['smash', 6], meteor: ['smash', 10], cleave: ['whirl', 4], tackle: ['whirl', 3],
    dash: ['rush', 5], flurry: ['rush', 6], phoenix: ['rush', 8, .15], wind: ['heal', .25], brace: ['guard', .3] },
  kinds: {
    smash: { n: 'Power hit', e: '💥', d: s => `Your next hit lands ${s} seconds of your damage at once`, col: '#ff922b' },
    whirl: { n: 'Whirlwind', e: '🌪️', d: s => `Hits everything within 1 hex of you for ${s} seconds of your damage`, col: '#ffa94d' },
    rush: { n: 'Charge', e: '💨', d: s => `You move and hit 60% faster for ${s} seconds`, col: '#ffe066' },
    heal: { n: 'Catch your breath', e: '🌬️', d: s => `Heals ${Math.round(s * 100)}% of your health`, col: '#8ce99a' },
    guard: { n: 'Brace', e: '🧱', d: s => `A shield worth ${Math.round(s * 100)}% of your health`, col: '#91a7ff' },
  },
  rushK: 1.6, body: { a: .75, b: 200, lo: .8, hi: 1.5 },
};
const sgbBodyK = A => { const M = SGB.body; return Math.round(Math.max(M.lo, Math.min(M.hi, M.a + (+A?.body || 0) / M.b)) * 100) / 100; };
// the Body move that goes with a run: your first equipped one that has a siege effect
function sgbMove() { try { const st = ftState(); return (st.eq?.move || []).find(id => st.own.includes(id) && SGB.of[id]) || ''; } catch (e) { return ''; } }
const sgbOf = id => { const F = SGB.of[id]; if (!F) return null; const sk = typeof ftSkill === 'function' ? ftSkill(id) : null; return { ...SGB.kinds[F[0]], kind: F[0], s: F[1], sn: sk?.n || id, se: sk?.e || '💪' }; };
// the troop list a run is played with: the v6 balance pass on top of the old numbers (and the ally), or the old numbers
let SGA_T6 = null;
function sgaT6() {
  if (SGA_T6) return SGA_T6;
  const o = {}; for (const [t, C] of Object.entries(SGA.types)) o[t] = { ...C, ...(SGA.t6[t] || {}) };
  o.ally = { ...SGA.ally };
  return (SGA_T6 = o);
}
// 2.141: v7 runs add the siege engines
let SGA_T7 = null;
function sgaT7() { return SGA_T7 || (SGA_T7 = { ...sgaT6(), ...SGA.engines }); }
// 2.140: an ally's fighting stats from what was saved with the run (numbers only, with safe defaults)
function sgaAllyA(x) {
  const A = x?.A || {}, n = (v, d) => Number.isFinite(+v) ? +v : d;
  return { n: x?.n || 'Ally', cls: A.cls || '', pw: n(A.pw, 1), max: Math.max(50, Math.min(5000, n(A.max, 240))), body: Math.max(1, Math.min(2000, n(A.body, 12))), mind: Math.max(1, Math.min(2000, n(A.mind, 10))), spd: Math.max(.8, Math.min(1.6, n(A.spd, 1.05))), spot: 0, dr: Math.min(.3, n(A.dr, 0)), dodge: Math.min(.3, n(A.dodge, 0)), regen: Math.min(.01, n(A.regen, 0)), noRoot: !!A.noRoot };
}
// how much your Mind adds to your siege spells (v6 runs)
const sgsMindK = A => { const M = SGA.spMind; return Math.round(Math.max(M.lo, Math.min(M.hi, M.a + (+A?.mind || 0) / M.b)) * 100) / 100; };
// 2.139 (troop stage T5): siege spells. No spell shop: your equipped Mind spells (fight.js) each get a siege effect,
// cast by tapping the island (keys 2 to 4). Once a run each, twice with 3+ points in the Arcana talents. They go with the run (ch.sp, ch.spn).
const SGSP = {
  // spell id: [effect, strength]. bolt: a share of a tower's health (nova splashes 1 hex for half); reveal: radius in hexes
  of: { spark: ['bolt', .15], bolt: ['bolt', .2], beam: ['bolt', .25], nova: ['bolt', .25, 1], recall: ['reveal', 3], burst: ['reveal', 4], verse: ['banner'], calm: ['mend'], ward: ['ward'], paradox: ['frost'], crown: ['sun'] },
  kinds: {
    bolt: { n: 'Bolt', e: '⚡', d: 'Strikes one building or tower for a quarter of a tower\'s health', col: '#74c0fc' },
    reveal: { n: 'Reveal', e: '👁️', d: 'Shows and disarms the hidden traps around where you tap', col: '#69db7c' },
    banner: { n: 'War banner', e: '🚩', r: 2, T: 8, k: 1.3, d: 'Troops in the ring hit 30% harder and move 30% faster for 8 s', col: '#ff6b6b' },
    mend: { n: 'Mend circle', e: '💚', r: 2, T: 6, heal: .4, d: 'Heals troops in the ring by 40% over 6 s', col: '#8ce99a' },
    ward: { n: 'Ward', e: '🔰', r: 2, T: 8, sh: .3, d: 'Gives troops in the ring a shield worth 30% of their health for 8 s', col: '#91a7ff' },
    frost: { n: 'Frost', e: '❄️', r: 1.6, T: 4, d: 'Towers, traps and guards in the ring stop for 4 s', col: '#a5d8ff' },
    sun: { n: 'Sunburst', e: '☀️', T: 10, k: 1.4, d: 'Your whole army hits 40% harder and moves 40% faster for 10 s', col: '#ffd43b' },
  },
  twice: 3, // Arcana talent points for two casts of each spell
};
// the equipped Mind spells that do something in a siege, and how many times each can be cast
function sgsSpells() { try { const st = ftState(); return (st.eq?.spell || []).filter(id => st.own.includes(id) && SGSP.of[id]).slice(0, 3); } catch (e) { return []; } }
function sgsCasts() { try { const tal = knS().tal; return ['a1', 'a2', 'a3', 'a4'].reduce((a, k) => a + (+tal[k] || 0), 0) >= SGSP.twice ? 2 : 1; } catch (e) { return 1; } }
const sgsOf = id => { const F = SGSP.of[id], sk = typeof ftSkill === 'function' ? ftSkill(id) : null; return F ? { ...SGSP.kinds[F[0]], kind: F[0], sn: sk?.n || id, se: sk?.e || '✨' } : null; };
// army space (troops already grow with your stats, level and gear; the War Camp adds space)
const sgaSpace = A => typeof trSpace === 'function' ? trSpace() : SGA.space;
const sgaUsed = army => SGA.order.reduce((a, t) => a + (army[t] || 0) * SGA.types[t].sz, 0);
// troops you can bring now (troops.js: by tier, player level and Drill Yard)
const sgaOpen = () => SGA.order.filter(t => typeof trOpen !== 'function' || trOpen(t));
// the army you bring: your last pick (ui.sgArmy, or the one saved on your island), cut to fit
function sgaArmy(A) {
  const cap = sgaSpace(A), open = new Set(sgaOpen()), last = ui.sgArmy || (typeof trLast === 'function' && trLast()), a = { ...SGA.def, ...(last || {}) };
  for (const t of SGA.order) if (!open.has(t)) a[t] = 0;
  for (const t of [...SGA.order].reverse()) while (sgaUsed(a) > cap && a[t] > 0) a[t]--;
  if (!last) { a.sword += cap - sgaUsed(a); } // the default fills the space with swordsmen
  return Object.fromEntries(SGA.order.map(t => [t, Math.max(0, a[t] | 0)]));
}
// a troop's level in a run (ch.tl, saved with the run; runs from before 2.134 are all level 1)
const sgaLvK = (ch, t) => SGA.lvm[Math.max(1, Math.min(5, ch?.tl?.[t] || 1)) - 1];

// ---------- the sim ----------
// sgArmySim(d, ch, A, seed): ch = { side, prio, when, army: { sword, archer, brute, healer }, auto }.
// step(o): o.d = [type or 'hero', coast hex] drops one, o.s fires the skill, o.g = structure index sends the hero.
function sgArmySim(d, ch, A, seed = 'test') {
  const { st, S, own, traps } = sgWorld(d), rnd = sgRnd(seed + '|army|' + JSON.stringify(ch)), T = new Map();
  const terr = k => { if (!T.has(k)) T.set(k, sgTerr(k, st)); return T.get(k); };
  const H = k => hxHt(k, st), pos = k => hxPos(...hxQR(k)), dist = (x1, z1, x2, z2) => Math.hypot(x1 - x2, z1 - z2) / 2;
  const coast = sgRim(st).filter(k => sgReach(st, k)), coastSet = new Set(coast), start = sgSpawn(st, ch.side || 0);
  const left = { hero: 1, ...ch.army }, U = [], ev = [], frames = [];
  if ((ch.v || 0) >= 6 && ch.al?.length) left.ally = Math.min(3, ch.al.length); // 2.140: allies who lent a hand
  if ((ch.v || 0) >= 7 && SGA.engines[ch.en?.t]) left[ch.en.t] = 1; // 2.141: a siege engine from the Siege Workshop
  const sum = { dmgBy: {}, trapsHit: 0, trapsSpot: 0, guardsBeat: 0, broke: 0, walls: 0, lost: {}, sent: {} };
  let t = 0, step = 0, over = false, banner = 0, planted = false, stars = 0;
  const E = (kind, o = {}) => ev.push({ t: +t.toFixed(2), kind, ...o });
  const scored = S.filter(s => s.kind !== 'wall' && s.kind !== 'gate'), pct = () => scored.length ? scored.filter(s => s.hp <= 0).length / scored.length : 1;
  const starN = () => (pct() >= .5 ? 1 : 0) + (planted ? 1 : 0) + (pct() >= 1 ? 1 : 0);
  const starCheck = () => { const n = starN(); while (stars < n) { stars++; E('star', { n: stars }); } };
  const alive = i => i != null && S[i].hp > 0, blocker = k => { const i = own[k]; return alive(i) ? i : null; };
  const guards = S.filter(s => s.guard), towerCd = {};
  let hero = null;
  // 2.137 (troop stage T3): runs from now on (ch.v 3) play the new defence rules; older runs replay as they were
  const V3 = (ch.v || 0) >= 3, towerTg = {}, lanceOn = {}; let beams = [];
  // 2.138 (troop stage T4, ch.v 4): flyers (u.air), Skybolts and Sky snares. Runs from before only ever had ground troops
  // 2.139 (troop stage T5, ch.v 5): siege spells (SP, casts, zones Z, frozen towers frz) and hidden wisps (u.hide)
  const V5 = (ch.v || 0) >= 5, SP = V5 ? (ch.sp || []).slice(0, 3) : [], casts = SP.map(() => ch.spn || 1), Z = [], frz = {}; let lastAuto = -9;
  // 2.140 (troop stage T6, ch.v 6): the balance pass (TYP, DF), spells that grow with your Mind (spK) and allies (ch.al)
  // 2.141 (troop stage T7, ch.v 7): your hero's Body move (BM, key Q) and siege engines (in TYP)
  const V7 = (ch.v || 0) >= 7, BM = V7 ? SGB.of[ch.bm] || null : null, bmK = V7 ? sgbBodyK(A) : 1;
  const V6 = (ch.v || 0) >= 6, TYP = V7 ? sgaT7() : V6 ? sgaT6() : SGA.types, DF = V6 ? sgT6() : SG, spK = V6 ? sgsMindK(A) : 1, AL = V6 ? (ch.al || []).slice(0, 3) : [];
  if (V6 && DF.lvm !== SG.lvm) { // 2.140: towers, guards, buildings and traps of levels 4 and 5 are stronger in v6 runs (walls, gates and the hall as before)
    const r = lv => { const i = Math.max(0, Math.min(4, (lv || 1) - 1)); return DF.lvm[i] / SG.lvm[i]; };
    for (const s of S) { if (s.kind === 'hall' || s.kind === 'wall' || s.kind === 'gate') continue; const k = r(s.lv); s.hp *= k; s.max *= k; s.m = (s.m || 1) * k; if (s.guard) { s.guard.hp *= k; s.guard.max *= k; s.guard.dps *= k; } }
    for (const tr of Object.values(traps)) tr.lvm *= r(tr.lv);
  }
  const V4 = (ch.v || 0) >= 4, landR = hxW(st).R || HH_R, onMap = k => { const [q, r] = hxQR(k); return hxDist(q, r) <= landR; };
  // how hard a unit hits a structure kind, per second
  const LOOT = ['lbank', 'ebank', 'vault', 'treasury'], lvK = t => sgaLvK(ch, t);
  const dps = (u, kind, base) => {
    if (u.hero) return u.ban > 0 ? sgDps(A, kind, u) * u.banK : sgDps(A, kind, u); // 2.139: a War banner or Sunburst
    if (u.al) { const v = sgDps(u.A0, kind, u) * u.alk; return u.ban > 0 ? v * u.banK : v; } // 2.140: an ally hits with their own character
    const C = TYP[u.t]; let v = (C.dps || 0) * sgDps(A, kind, u) * lvK(u.t);
    if (C.guard && (kind === 'guard' || kind === 'guardU')) v *= C.guard; // 2.139: wisps hit guards harder
    if (u.ban > 0) v *= u.banK;
    if ((kind === 'wall' || kind === 'gate') && C.wall) v *= C.wall;
    if (C.loot && LOOT.includes(base)) v *= C.loot; // 2.134: scamps hit banks harder
    return v;
  };
  const reach = u => u.hero ? 1 : Math.floor((TYP[u.t].r || 0) + 1); // in hexes from your hex to the target's hex (1 = next to it)
  // cheapest route (in seconds) for this unit; breaking through costs the time to break it
  const dij = (u, tgt) => {
    const cost = new Map([[u.k, 0]]), prev = new Map(), done = new Set(), q = [[0, u.k]];
    while (q.length) {
      let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
      const [c, k] = q.splice(bi, 1)[0]; if (done.has(k)) continue; done.add(k);
      if (u.air) { // 2.138: flyers go straight over everything (walls, moats, cliffs, buildings), as long as it's over the island
        for (const n of hxNb(k)) { if (done.has(n) || !onMap(n)) continue; const nc = c + 1 / u.sp; if (nc < (cost.get(n) ?? 1e9)) { cost.set(n, nc); prev.set(n, k); q.push([nc, n]); } }
        continue;
      }
      for (const n of hxNb(k)) {
        if (done.has(n)) continue;
        const tn = terr(n); if (!sgStep(terr(k), tn)) continue;
        const b = blocker(n); if (b != null && b === tgt) continue;
        let w = (tn.cost + (tn.h > terr(k).h ? SG.move.up : 0)) / u.sp;
        if (b != null) w += u.t === 'boom' ? 1 : S[b].hp / Math.max(1, dps(u, S[b].kind, S[b].base));
        const nc = c + w; if (nc < (cost.get(n) ?? 1e9)) { cost.set(n, nc); prev.set(n, k); q.push([nc, n]); }
      }
      if (TYP[u.t]?.jump) for (const [n2, w] of jumps(k)) { if (done.has(n2)) continue; const nc = c + w / u.sp; if (nc < (cost.get(n2) ?? 1e9)) { cost.set(n2, nc); prev.set(n2, k); q.push([nc, n2]); } }
    }
    return { cost, prev };
  };
  const hexDist = (a, b) => { const [q1, r1] = hxQR(a), [q2, r2] = hxQR(b); return hxDist(q1 - q2, r1 - r2); };
  // 2.137: where a charger can jump to from hex k: over one standing wall or gate, onto open ground on the far side
  // (not up a cliff, not into a moat, not onto another wall). [[hex, seconds before its speed]]
  function jumps(k) {
    const out = [], [q1, r1] = hxQR(k), tk = terr(k);
    for (const n of hxNb(k)) {
      const b = blocker(n); if (b == null || (S[b].kind !== 'wall' && S[b].kind !== 'gate')) continue;
      const [q2, r2] = hxQR(n), n2 = hxK(2 * q2 - q1, 2 * r2 - r1), tw = terr(n), t2 = terr(n2);
      if (!tw.pass || tw.h - tk.h > 1 || !t2.pass || t2.h - tk.h > 1 || blocker(n2) != null || n2 === '0,0') continue;
      out.push([n2, t2.cost * 2 + SGA.jumpT]);
    }
    return out;
  }
  // is hex b two steps from a in a straight line, over a standing wall or gate?
  function jumpOver(a, b) {
    const [q1, r1] = hxQR(a), [q2, r2] = hxQR(b); if ((q1 + q2) % 2 || (r1 + r2) % 2 || hxDist(q2 - q1, r2 - r1) !== 2) return false;
    const m = blocker(hxK((q1 + q2) / 2, (r1 + r2) / 2)); return m != null && (S[m].kind === 'wall' || S[m].kind === 'gate');
  }
  // where this unit can stand to hit structure s (next to it, or in range for archers and healers)
  const spots = (u, s) => { const r = reach(u), out = new Set(); for (const hk of s.hexes) { const [q, rr] = hxQR(hk); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (hxDist(a, b) > r || (!a && !b)) continue; const k = hxK(q + a, rr + b); if (!s.hexes.includes(k)) out.add(k); } } return out; };
  const inRange = (u, s) => s.hexes.some(h => hexDist(h, u.k) <= reach(u)) && !s.hexes.includes(u.k);
  const pick = u => { // the next thing to go for
    const R = dij(u, null), cands = [], hp = u.hero ? ch.prio : '';
    for (const s of S) {
      if (s.hp <= 0) continue;
      let best = 1e9; for (const n of spots(u, s)) { const c = R.cost.get(n); if (c != null && c < best) best = c; }
      if (best >= 1e9) continue;
      const isDef = s.kind === 'tower' || s.kind === 'guard', isBank = LOOT.includes(s.base), isWall = s.kind === 'wall' || s.kind === 'gate', pref = u.hero ? '' : TYP[u.t].pref;
      if (isWall && u.air) continue; // 2.138: flyers have no reason to break walls
      let pen = 0;
      // 2.134: each troop's own target. Brutes don't mind walls; boomcaps want them; the rest only break what's in the way
      if (isWall) pen += u.t === 'brute' ? 3 : pref === 'wall' ? 0 : 400;
      else if (pref === 'wall') pen += 200;
      if (pref === 'loot' && !isBank) pen += 60;
      if (pref === 'defence' && s.kind !== 'tower') pen += 200;
      if (pref === 'hall' && s.kind !== 'hall') pen += 300; // 2.141: the battering ram
      if (pref === 'guard' && s.kind !== 'guard') pen += 60;
      if (hp === 'towers' && !isDef) pen += 60;
      if (hp === 'hall' && s.kind !== 'hall' && !planted) pen += 300;
      if (hp === 'treasury' && !isBank) pen += s.kind === 'hall' ? 40 : 80;
      cands.push({ i: s.i, c: best + pen });
    }
    cands.sort((a, b) => a.c - b.c); return cands[0]?.i ?? null;
  };
  const routeTo = (u, i) => {
    const s = S[i], R = dij(u, i); let best = null, bc = 1e9;
    for (const n of spots(u, s)) { const c = R.cost.get(n); if (c != null && c < bc) { bc = c; best = n; } }
    if (best == null) return null;
    const out = []; for (let x = best; x && x !== u.k; x = R.prev.get(x)) out.push(x);
    return out.reverse();
  };
  const hurt = (u, dmg, from, pierce) => {
    if (u.hp <= 0) return;
    if (u.hero && A.dodge && rnd() < A.dodge) { E('dodge', { from, u: u.id }); return; }
    if (u.hero) { dmg *= 1 - A.dr; if (u.shield > 0 && !pierce) { const s = Math.min(u.shield, dmg); u.shield -= s; dmg -= s; } }
    if (u.al) { if (u.A0.dodge && rnd() < u.A0.dodge) { E('dodge', { from, u: u.id }); return; } dmg *= 1 - (u.A0.dr || 0); } // 2.140: an ally keeps its class passives
    if (u.ward > 0 && !pierce) { const s = Math.min(u.ward, dmg); u.ward -= s; dmg -= s; } // 2.139: a Ward spell's shield
    u.hp -= dmg; sum.dmgBy[from] = (sum.dmgBy[from] || 0) + dmg;
    if (u.hp <= 0) { u.hp = 0; u.act = 'dead'; sum.lost[u.t] = (sum.lost[u.t] || 0) + 1; E('fall', { u: u.id, ut: u.t }); if (u.hero) E('dead'); }
  };
  // 2.134: a boomcap blows up on what it reached: a share of a wall's (or gate's) strength, and the walls next to it;
  // anything else takes 8 seconds of its hits. It's gone after.
  const boom = (u, s) => {
    const C = TYP.boom, k = lvK('boom'), hit = [];
    const one = o => { if (o.hp <= 0) return; const dm = o.kind === 'wall' || o.kind === 'gate' ? o.max * C.boom * k : dps(u, o.kind, o.base) * 8; o.hp -= dm; sum.dmgDone = (sum.dmgDone || 0) + dm; hit.push(o.i); if (o.hp <= 0) sgaBreak(o); };
    one(s);
    for (const o of S) if (o !== s && o.hp > 0 && (o.kind === 'wall' || o.kind === 'gate') && o.hexes.some(h => s.hexes.some(h2 => hexDist(h, h2) <= 1))) one(o);
    E('boom', { u: u.id, x: +u.x.toFixed(2), z: +u.z.toFixed(2), hit });
    u.hp = 0; u.act = 'dead'; sum.lost.boom = (sum.lost.boom || 0) + 1; E('fall', { u: u.id, ut: u.t });
    starCheck();
  };
  const useSkill = () => { const F = hero; if (!F || F.hp <= 0 || F.skill || F.sil > 0) return; F.skill = true; const sk = SG_SKILL[A.cls] || SG_SKILL['']; sk[1](F); if (F.buff > 0) for (const u of U) if (!u.hero && u.hp > 0 && dist(u.x, u.z, F.x, F.z) < 3) { u.buff = F.buff; u.buffK = F.buffK; } E('skill', { n: sk[0] }); };
  // 2.141: the hero's Body move. Not stopped by rune traps (it isn't a spell). False (not used up) if a Whirlwind has nothing to hit
  const useMove = live => {
    const F = hero; if (!BM || !F || F.hp <= 0 || F.moved) return false;
    const s = BM[1] * (BM[0] === 'heal' || BM[0] === 'guard' ? bmK : 1), sec = BM[1] * bmK;
    if (BM[0] === 'smash') F.smash = sec;
    else if (BM[0] === 'whirl') {
      const hitS = S.filter(o => o.hp > 0 && o.hexes.some(h => hexDist(h, F.k) <= 1)), hitG = guards.filter(g => g.guard.out && g.guard.hp > 0 && dist(g.guard.x, g.guard.z, F.x, F.z) <= 1.3);
      if (!hitS.length && !hitG.length) return false;
      for (const o of hitS) { const dm = dps(F, o.kind, o.base) * sec; o.hp -= dm; sum.dmgDone = (sum.dmgDone || 0) + dm; if (o.hp <= 0) sgaBreak(o); }
      for (const g of hitG) hitGuard(g, dps(F, 'guardU') * sec, live);
      starCheck();
    } else if (BM[0] === 'rush') { F.ban = Math.max(F.ban || 0, sec); F.banK = Math.max(F.banK || 1, SGB.rushK); if (BM[2]) F.hp = Math.min(F.max, F.hp + F.max * BM[2]); }
    else if (BM[0] === 'heal') F.hp = Math.min(F.max, F.hp + F.max * s);
    else if (BM[0] === 'guard') F.shield = Math.max(F.shield || 0, F.max * s);
    F.moved = true; const K = SGB.kinds[BM[0]]; E('move', { n: K.n, e: K.e, mk: BM[0] }); return true;
  };
  // 2.141: a Power hit lands on the hero's next blow
  const smashOn = (u, kind, base) => { if (!u.hero || !(u.smash > 0)) return 0; const v = dps(u, kind, base) * u.smash; u.smash = 0; E('smash', { u: u.id }); return v; };
  const spotAround = u => {
    if (!u.hero) return;
    for (const n of [u.k, ...hxNb(u.k)]) {
      const tr = traps[n]; if (!tr || tr.done || n === u.k || (tr.kind === 'skysnare' && !V4)) continue;
      if (rnd() < (u.eagle ? 1 : Math.min(.95, A.spot))) { tr.done = 'spot'; sum.trapsSpot++; E('spot', { k: n, n: tr.n }); }
    }
  };
  const small = o => !o.hero && !o.air && !TYP[o.t]?.eng && (TYP[o.t]?.sz || 9) <= DF.trap.gust.sz;
  const trigger = u => {
    if (u.hide > 0) return; // 2.139: a wisp nobody can see yet
    if (u.air) { skyTrap(u); return; } // 2.138: flyers pass over ground traps; Sky snares wait for them
    const tr = traps[u.k]; if (!tr || tr.done || tr.kind === 'skysnare' || tr.frz > t) return; // 2.139: frozen by a Frost spell
    if (tr.kind === 'gust' && (!V3 || !small(u))) return; // 2.137: a Gust trap waits for a small troop (the hero and big troops don't set it off)
    tr.done = 'hit'; sum.trapsHit++; E('trap', { k: u.k, tk: tr.kind, n: tr.n });
    if (tr.kind === 'gust') { // throws up to 1 to 3 small troops (by its level) on and next to it back to the coast
      const n = DF.trap.gust.n[Math.max(0, Math.min(4, (tr.lv || 1) - 1))];
      for (const o of U.filter(o => o.hp > 0 && !o.fly && small(o) && (o === u || hexDist(o.k, u.k) <= 1)).sort((a, b) => (b === u) - (a === u) || a.id - b.id).slice(0, n)) gust(o, tr);
      return;
    }
    if (tr.kind === 'spike') { for (const o of U) if (o.hp > 0 && o.k === u.k) hurt(o, DF.trap.spike.dmg * tr.lvm, tr.n, true); }
    else if (tr.kind === 'snare') { if (!(u.hero && A.noRoot) && !(u.al && u.A0.noRoot)) u.root = DF.trap.snare.root * tr.lvm; }
    else if (tr.kind === 'rune') u.sil = DF.trap.rune.sil * tr.lvm;
  };
  // 2.138: a Sky snare springs on the first flyer that passes over it or next to it: a net that hurts it and holds it in the air
  const skyTrap = u => {
    for (const n of [u.k, ...hxNb(u.k)]) {
      const tr = traps[n]; if (!tr || tr.done || tr.kind !== 'skysnare' || tr.frz > t) continue;
      tr.done = 'hit'; sum.trapsHit++; E('trap', { k: n, tk: tr.kind, n: tr.n, u: u.id });
      hurt(u, DF.trap.sky.dmg * tr.lvm, tr.n, true); if (u.hp > 0) u.root = DF.trap.sky.hold;
      return;
    }
  };
  // 2.137: a Gust trap throws a troop back to the nearest coast: it flies for a moment (nothing can hit it), lands a little hurt and starts again
  const gust = (o, tr) => {
    let ck = start, bd = 1e9; for (const k of coast) { const [x, z] = pos(k), dd = Math.hypot(x - o.x, z - o.z); if (dd < bd) { bd = dd; ck = k; } }
    const [cx, cz] = pos(ck);
    o.fly = { from: [o.x, o.z, o.y || 0], to: [cx, cz, H(ck)], k: ck, t: 0, T: DF.trap.gust.fly }; o.next = null; o.path = null; o.tgt = null; o.fight = null; o.repick = null; o.want = null;
    E('gust', { u: o.id, ut: o.t, k: ck }); sum.thrown = (sum.thrown || 0) + 1;
    hurt(o, DF.trap.gust.dmg * tr.lvm, tr.n, true);
  };
  const drop = (type, k) => {
    if (!(left[type] > 0)) return false;
    if (!coastSet.has(k)) k = start;
    const [x, z] = pos(k), j = U.length, off = j ? [(rnd() - .5) * .9, (rnd() - .5) * .9] : [0, 0];
    const C = type === 'hero' ? null : TYP[type];
    const ai = type === 'ally' ? AL.length - left.ally : -1, A0 = ai >= 0 ? sgaAllyA(AL[ai]) : null, alk = ai >= 0 ? +ch.alk || 1 : 1; // 2.140: the next ally
    const hp0 = A0 ? Math.round(A0.max * alk) : C ? C.hp * A.max * lvK(type) : A.max;
    const air = !!(C?.air && V4); // 2.138
    const u = { id: j, t: type, hero: type === 'hero', air, hide: V5 && C?.hide ? C.hide : 0, x: x + off[0], z: z + off[1], y: H(k) + (air ? SGA.alt : 0), k, hp: hp0, max: hp0, sp: C ? C.sp : A.spd, tgt: null, path: null, next: null, prog: 0, fight: null, act: 'walk', yaw: 0, root: 0, sil: 0, buff: 0, buffK: 1, shield: 0, smoke: 0, eagle: 0, skill: false, want: null, A };
    if (A0) Object.assign(u, { al: 1, ai, A0, alk, sp: A0.spd, n: AL[ai].n || 'Ally' });
    left[type]--; U.push(u); sum.sent[type] = (sum.sent[type] || 0) + 1;
    if (u.hero) hero = u;
    E('drop', { u: j, ut: type, k }); spotAround(u); return true;
  };
  // the auto-battle drops everything on the side picked: the tough ones first, then the rest, then the hero
  const autoPlan = () => {
    const a0 = (ch.side || 0) * Math.PI / 3, near = coast.map(k => { const [x, z] = pos(k); let dd = Math.atan2(z, x) - a0; return [Math.abs(Math.atan2(Math.sin(dd), Math.cos(dd))), k]; }).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    const plan = []; let n = 0;
    for (const ty of ['boom', 'ram', 'stone', 'brute', 'charger', 'drake', 'sword', 'scamp', 'wisp', 'bee', 'archer', 'lmage', 'cata', 'healer', 'ally', 'hero']) for (let i = 0; i < (left[ty] || 0); i++) plan.push([Math.round(n++ * 2.5), ty, near[n % near.length] || start]);
    return plan;
  };
  const plan = ch.auto ? autoPlan() : [];
  // 2.139: cast spell slot i at hex k. False (nothing used up) if it can't do anything there
  const cast = (i, k) => {
    const id = SP[i], F = SGSP.of[id]; if (!F || !(casts[i] > 0) || !k || !onMap(k)) return false;
    const K = SGSP.kinds[F[0]], [x, z] = pos(k), near = (o, r) => dist(o.x, o.z, x, z) <= r;
    if (F[0] === 'bolt') {
      let tg = null, bd = 1.6; for (const o of S) { if (o.hp <= 0) continue; const dd = dist(o.x, o.z, x, z) + (o.kind === 'wall' || o.kind === 'gate' ? 1 : 0); if (dd < bd) { bd = dd; tg = o; } }
      if (!tg) return false;
      const tw = S.filter(o => o.kind === 'tower'), base = tg.kind === 'tower' ? tg.max : tw.length ? tw.reduce((a, o) => a + o.max, 0) / tw.length : tg.max, dm = V6 ? base * F[1] * spK : base * F[1]; // 2.140: × your Mind
      const one = (o, d) => { if (o.hp <= 0) return; o.hp -= d; sum.dmgDone = (sum.dmgDone || 0) + d; if (o.hp <= 0) sgaBreak(o); };
      one(tg, dm); if (F[2]) for (const o of S) if (o !== tg && o.hp > 0 && o.hexes.some(h => tg.hexes.some(h2 => hexDist(h, h2) <= F[2]))) one(o, dm / 2);
      starCheck();
    } else if (F[0] === 'reveal') {
      for (const tr of Object.values(traps)) { if (tr.done || hexDist(tr.k, k) > F[1]) continue; tr.done = 'spot'; sum.trapsSpot++; E('spot', { k: tr.k, n: tr.n }); }
    } else if (F[0] === 'frost') {
      const fT = V6 ? K.T * spK : K.T;
      for (const o of S) if (o.kind === 'tower' && o.hp > 0 && near(o, K.r)) frz[o.i] = t + fT;
      for (const tr of Object.values(traps)) if (!tr.done && hexDist(tr.k, k) <= 1) tr.frz = t + fT;
      for (const g of guards) if (g.guard.hp > 0 && near(g.guard, K.r)) g.guard.frz = t + fT;
    } else if (F[0] === 'ward') { for (const u of U) if (u.hp > 0 && near(u, K.r)) { u.ward = V6 ? u.max * K.sh * spK : u.max * K.sh; u.wardT = K.T; } }
    else if (F[0] === 'sun') { const kk = V6 ? 1 + (K.k - 1) * spK : K.k; for (const u of U) if (u.hp > 0) { u.ban = K.T; u.banK = Math.max(u.banK || 1, kk); } }
    casts[i]--; sum.spells = (sum.spells || 0) + 1;
    if (K.T) Z.push({ kd: F[0], x, z, r: K.r || 0, end: t + K.T });
    E('spell', { i, sp: F[0], n: K.n, e: K.e, k, x: +x.toFixed(2), z: +z.toFixed(2) });
    return true;
  };
  // 2.139: the auto-battle casts your spells when they'd help: heals and wards on hurt groups, banners on busy fights, bolts and frost on towers
  const autoCast = live => {
    if (t < lastAuto + 2) return;
    const tr = live.filter(u => !u.hero && !u.fly && !(u.hide > 0)); if (!tr.length) return;
    const most = (list, r) => { let b = null, bn = 0; for (const u of list) { const n = list.filter(o => dist(o.x, o.z, u.x, u.z) <= r).length; if (n > bn) { bn = n; b = u; } } return [b, bn]; };
    const want = kind => {
      if (kind === 'mend' || kind === 'ward') { const [b, n] = most(tr.filter(u => u.hp < u.max * .55), 2); return n >= 3 ? b.k : null; }
      if (kind === 'banner') { const [b, n] = most(tr.filter(u => u.act === 'hit'), 2); return n >= 4 ? b.k : null; }
      if (kind === 'sun') { const h = tr.filter(u => u.act === 'hit'); return h.length >= 6 ? h[0].k : null; }
      if (kind === 'bolt' || kind === 'frost') { let b = null, bn = 1; for (const s of S) { if (s.kind !== 'tower' || s.hp <= 0 || frz[s.i] > t) continue; const n = tr.filter(u => dist(u.x, u.z, s.x, s.z) <= 3.2).length; if (n > bn) { bn = n; b = s; } } return b ? b.k : null; }
      if (kind === 'reveal') { if (t < 4) return null; const cx = tr.reduce((a, u) => a + u.x, 0) / tr.length, cz = tr.reduce((a, u) => a + u.z, 0) / tr.length, k = hxFromXZ(cx * .6, cz * .6); return onMap(k) ? k : null; }
      return null;
    };
    for (let i = 0; i < SP.length; i++) { const F = SGSP.of[SP[i]]; if (!F || !(casts[i] > 0)) continue; const k = want(F[0]); if (k && cast(i, k)) { lastAuto = t; return; } }
  };

  const tick = o => {
    const dt = SG.dt; t = step * dt; step++;
    if (o?.d) drop(o.d[0], o.d[1]);
    while (plan.length && plan[0][0] <= step - 1) { const [, ty, k] = plan.shift(); drop(ty, k); }
    if (o?.s) useSkill();
    if (o?.g != null && hero && hero.hp > 0 && alive(o.g)) { hero.want = o.g; E('order', { i: o.g }); }
    if (o?.c && V5) cast(o.c[0], o.c[1]); // 2.139: a spell
    const live = U.filter(u => u.hp > 0);
    if (o?.b && V7) useMove(live); // 2.141: the hero's Body move
    if (V7 && ch.auto && BM && hero && hero.hp > 0 && !hero.moved && ((BM[0] === 'heal' || BM[0] === 'guard') ? hero.hp < hero.max * .5 : hero.act === 'hit')) useMove(live);
    for (const u of live) {
      u.root = Math.max(0, u.root - dt); u.sil = Math.max(0, u.sil - dt); u.buff = Math.max(0, u.buff - dt); u.smoke = Math.max(0, u.smoke - dt); u.hit = -1;
      if (V5) { // 2.139: spell effects wear off; a wisp shows itself
        if (u.ban > 0) { u.ban -= dt; if (u.ban <= 0) { u.ban = 0; u.banK = 1; } }
        if (u.wardT > 0) { u.wardT -= dt; if (u.wardT <= 0) { u.wardT = 0; u.ward = 0; } }
        if (u.hide > 0) { u.hide = Math.max(0, u.hide - dt); if (!u.hide) E('show', { u: u.id }); }
      }
      if (u.hero && A.regen) u.hp = Math.min(u.max, u.hp + u.max * A.regen * dt);
      if (u.al && u.A0.regen) u.hp = Math.min(u.max, u.hp + u.max * u.A0.regen * dt);
    }
    if (V5) { // 2.139: Mend circles heal and War banners lift everyone inside them
      for (let j = Z.length - 1; j >= 0; j--) if (Z[j].end <= t) Z.splice(j, 1);
      for (const zn of Z) { const K = SGSP.kinds[zn.kd]; if (zn.kd !== 'mend' && zn.kd !== 'banner') continue; for (const u of live) { if (dist(u.x, u.z, zn.x, zn.z) > zn.r) continue; if (zn.kd === 'mend') u.hp = Math.min(u.max, u.hp + (V6 ? u.max * K.heal * spK / K.T * dt : u.max * K.heal / K.T * dt)); else { u.ban = Math.max(u.ban || 0, dt * 1.5); u.banK = Math.max(u.banK || 1, V6 ? 1 + (K.k - 1) * spK : K.k); } } }
      if (ch.auto && SP.length && step % 5 === 0) autoCast(live);
    }
    if (hero && hero.hp > 0 && !hero.skill && ch.auto) { const w = ch.when || 'hurt'; if ((w === 'early' && hero.act === 'hit') || (w === 'hurt' && hero.hp < hero.max * .45) || (w === 'hall' && hero.tgt != null && S[hero.tgt].kind === 'hall' && hero.act === 'hit')) useSkill(); }
    // guards come out when an attacker gets close, go for the nearest one and fight it
    for (const g of guards) {
      const G = g.guard; if (G.hp <= 0) continue;
      if (G.frz > t) { G.act = 'idle'; continue; } // 2.139: frozen
      let near = null, nd = 1e9; for (const u of live) { if (u.hp <= 0 || u.hide > 0) continue; const dd = dist(u.x, u.z, G.x, G.z); if (dd < nd) { nd = dd; near = u; } }
      if (!near) { G.act = 'idle'; continue; }
      if (!G.out && dist(near.x, near.z, g.x, g.z) <= (G.forest ? DF.guardU.seeForest : G.see || DF.guardU.see)) { G.out = true; G.first = G.forest; E('guard', { id: g.id, forest: G.forest }); }
      if (!G.out) continue;
      if (nd > 1.05) { const sp = DF.guardU.sp * 2 * dt / Math.max(.01, nd * 2); G.x += (near.x - G.x) * Math.min(1, sp); G.z += (near.z - G.z) * Math.min(1, sp); G.act = 'walk'; }
      else { G.act = 'hit'; hurt(near, G.dps * dt * (G.first ? DF.guardU.ambush : 1) * (near.air ? DF.guardU.air : 1), 'Guard', false); if (G.first) { G.firstT = (G.firstT || 0) + dt; if (G.firstT > 1.5) G.first = false; } if (near.fight == null && !(near.t === 'healer') && !near.air && !(V7 && TYP[near.t]?.eng)) near.fight = g.i; } // 2.138: guards swing up at flyers for half, and flyers don't stop to fight them
    }
    // towers shoot the nearest attacker in range (higher ground reaches further); smoke hides the hero
    // 2.137 (ch.v 3): archer towers finish off what they already hurt, the mage tower can't hit right under itself,
    // and Sunlances hold a beam on one attacker that gets stronger the longer it stays on
    beams = [];
    const seen = u => u.hp > 0 && !(u.smoke > 0) && !u.fly && !(u.hide > 0);
    // 2.138 (ch.v 4): Skybolts shoot only flyers; the mage tower only things on the ground; archer towers and Sunlances both
    const can = (s, u) => s.base === 'skybolt' ? u.air : s.base === 'magetw' ? !u.air : true;
    for (const s of S) {
      if (s.kind !== 'tower' || s.hp <= 0) continue;
      if (frz[s.i] > t) continue; // 2.139: frozen by a Frost spell
      if (s.base === 'sunlance') { if (V3) lance(s, live, dt); continue; }
      if (s.base === 'skybolt' && !V4) continue;
      const C = s.base === 'magetw' ? DF.mage : s.base === 'skybolt' ? DF.sky : DF.archer, r = C.r + Math.min(SG.hiRMax, (s.h || 0) * SG.hiR), blind = V3 && s.base === 'magetw' ? DF.mage.min : 0;
      towerCd[s.i] = (towerCd[s.i] || 0) - dt; if (towerCd[s.i] > 0) continue;
      let tg = null, td = r;
      if (V3 && !blind) { const f = towerTg[s.i]; if (f && seen(f) && can(s, f) && dist(f.x, f.z, s.x, s.z) <= r) tg = f; }
      if (!tg) for (const u of live) { if (V3 ? !seen(u) : u.hp <= 0 || u.smoke > 0) continue; if (V4 && !can(s, u)) continue; const dd = dist(u.x, u.z, s.x, s.z); if (dd < blind) continue; if (dd <= td) { td = dd; tg = u; } }
      if (!tg) continue;
      towerCd[s.i] = C.cd; if (V3 && !blind) towerTg[s.i] = tg;
      if (s.base === 'magetw') { for (const u of live) if (u.hp > 0 && !u.air && !(u.hide > 0) && dist(u.x, u.z, tg.x, tg.z) <= (C.splash || 0) * .6 && !(blind && (u.fly || dist(u.x, u.z, s.x, s.z) < blind))) hurt(u, C.dmg * s.m, s.n, true); }
      else hurt(tg, C.dmg * s.m, s.n, false);
      E('shot', { from: s.i, tb: s.base, x: +tg.x.toFixed(2), z: +tg.z.toFixed(2), u: tg.id });
    }
    // each attacker: heal, fight a guard that reached it, or go for a structure
    for (const u of live) {
      if (u.hp <= 0) continue;
      if (u.fly) { // 2.137: thrown by a Gust trap
        const F = u.fly; F.t += dt; const p = Math.min(1, F.t / F.T);
        u.x = F.from[0] + (F.to[0] - F.from[0]) * p; u.z = F.from[1] + (F.to[1] - F.from[1]) * p; u.y = F.from[2] + (F.to[2] - F.from[2]) * p + Math.sin(p * Math.PI) * 2.5; u.act = 'fly';
        if (p >= 1) { u.k = F.k; u.y = H(F.k); u.fly = null; u.root = .5; }
        continue;
      }
      if (u.root > 0) { u.act = 'root'; continue; }
      if (u.t === 'healer') { sgaHealer(u, live, dt); continue; }
      if (u.fight != null) {
        const g = S[u.fight], G = g.guard;
        if (!G || G.hp <= 0 || dist(u.x, u.z, G.x, G.z) > 1.3 + (TYP[u.t]?.r || 0)) u.fight = null;
        else {
          u.act = 'hit'; u.yaw = Math.atan2(G.x - u.x, G.z - u.z); hitGuard(g, dps(u, 'guardU') * dt + (V7 ? smashOn(u, 'guardU') : 0), live);
          if (TYP[u.t]?.splash) for (const g2 of guards) if (g2 !== g && g2.guard.out && g2.guard.hp > 0 && dist(g2.guard.x, g2.guard.z, G.x, G.z) <= TYP[u.t].splash * .6) hitGuard(g2, dps(u, 'guardU') * dt, live);
          continue;
        }
      }
      if (u.want != null && !u.next) { if (alive(u.want)) { u.tgt = u.want; u.path = routeTo(u, u.want); } u.want = null; }
      if (u.tgt == null || !alive(u.tgt)) { u.tgt = null; if (u.repick == null || t >= u.repick) { u.repick = t + .5; u.tgt = pick(u); u.path = u.tgt != null ? routeTo(u, u.tgt) : null; } }
      if (u.tgt == null) { if (!u.next) { u.act = 'idle'; continue; } }
      const T0 = u.tgt != null ? S[u.tgt] : null;
      if (T0 && !u.next && inRange(u, T0)) {
        u.act = 'hit'; u.yaw = Math.atan2(T0.x - u.x, T0.z - u.z); u.hit = T0.i;
        if (u.t === 'boom') { boom(u, T0); continue; }
        if (T0.kind === 'hall' && !planted) { banner += dt; if (banner >= SG.bannerT) { planted = true; E('banner', { u: u.id }); } }
        const dm = dps(u, T0.kind, T0.base) * dt + (V7 ? smashOn(u, T0.kind, T0.base) : 0); T0.hp -= dm; sum.dmgDone = (sum.dmgDone || 0) + dm;
        if (T0.hp <= 0) sgaBreak(T0);
        if (TYP[u.t]?.splash) splash(u, T0, dt, live);
        starCheck(); continue;
      }
      if (!u.next) {
        if (!u.path?.length) { u.path = T0 ? routeTo(u, u.tgt) : null; if (!u.path) { u.tgt = null; u.act = 'idle'; continue; } if (!u.path.length) continue; }
        const n = u.path[0], b = u.air ? null : blocker(n);
        if (b != null) { const s = S[b]; if (u.t === 'boom') { boom(u, s); continue; } u.act = 'hit'; u.yaw = Math.atan2(s.x - u.x, s.z - u.z); u.hit = s.i; s.hp -= dps(u, s.kind, s.base) * dt + (V7 ? smashOn(u, s.kind, s.base) : 0); if (s.hp <= 0) sgaBreak(s); if (TYP[u.t]?.splash) splash(u, s, dt, live); starCheck(); continue; }
        u.next = n; u.from = [u.x, u.z]; u.prog = 0; u.path.shift();
        const tn = terr(n); u.jumping = !!TYP[u.t]?.jump && jumpOver(u.k, n); // 2.137: a charger's jump over a wall (two hexes in one go)
        u.legT = u.air ? 1 / u.sp : u.jumping ? (tn.cost * 2 + SGA.jumpT) / u.sp : (tn.cost + (tn.h > terr(u.k).h ? SG.move.up : 0)) / u.sp;
        const [nx0, nz0] = pos(n); u.to = [nx0 + (rnd() - .5) * .6, nz0 + (rnd() - .5) * .6];
        if (u.jumping) E('jump', { u: u.id });
      }
      u.prog += u.ban > 0 ? dt / u.legT * u.banK : dt / u.legT; u.act = u.jumping ? 'jump' : 'walk';
      const [nx, nz] = u.to; u.yaw = Math.atan2(nx - u.from[0], nz - u.from[1]);
      const p = Math.min(1, u.prog); u.x = u.from[0] + (nx - u.from[0]) * p; u.z = u.from[1] + (nz - u.from[1]) * p; u.y = H(u.k) + (H(u.next) - H(u.k)) * p + (u.jumping ? Math.sin(p * Math.PI) * 1.4 : 0) + (u.air ? SGA.alt : 0);
      if (u.prog >= 1) { u.k = u.next; u.next = null; u.jumping = false; u.y = H(u.k) + (u.air ? SGA.alt : 0); trigger(u); spotAround(u); }
    }
    frames.push(sgaFrame());
    const allDead = U.length && U.every(u => u.hp <= 0) && !Object.values(left).some(v => v > 0);
    if (allDead || S.every(s => s.hp <= 0)) over = true;
  };
  function sgaHealer(u, live, dt) {
    let tg = null, worst = .999; for (const o of live) { if (o === u || o.hp <= 0) continue; const f = o.hp / o.max; if (f < worst && dist(u.x, u.z, o.x, o.z) <= TYP.healer.r) { worst = f; tg = o; } }
    if (tg) { tg.hp = Math.min(tg.max, tg.hp + TYP.healer.heal * A.max * lvK('healer') * dt); u.act = 'heal'; u.yaw = Math.atan2(tg.x - u.x, tg.z - u.z); u.hit = -2 - tg.id; return; }
    // follow the nearest fighter
    let f = null, fd = 1e9; for (const o of live) { if (o === u || o.t === 'healer' || o.hp <= 0) continue; const dd = dist(u.x, u.z, o.x, o.z); if (dd < fd) { fd = dd; f = o; } }
    if (!f || fd < 1.2) { u.act = 'idle'; return; }
    const step = Math.min(fd * 2 - 1.6, u.sp * 2 * dt), kk = hxFromXZ(u.x + (f.x - u.x) / (fd * 2) * step, u.z + (f.z - u.z) / (fd * 2) * step);
    if (blocker(kk) != null || !terr(kk).pass) { u.act = 'idle'; return; }
    u.x += (f.x - u.x) / (fd * 2) * step; u.z += (f.z - u.z) / (fd * 2) * step; u.act = 'walk'; u.yaw = Math.atan2(f.x - u.x, f.z - u.z);
    if (kk !== u.k) { u.k = kk; u.y = H(kk); trigger(u); }
  }
  // 2.137: a guard unit takes a hit
  function hitGuard(g, dm, live) { const G = g.guard; if (G.hp <= 0) return; G.hp -= dm; if (G.hp <= 0) { sum.guardsBeat++; E('guardDown', { id: g.id }); for (const o2 of live) if (o2.fight === g.i) o2.fight = null; } }
  // 2.137: a Lumen Mage's spell also hits everything within its splash (in hexes) of what it hit: structures and guards
  function splash(u, T0, dt, live) {
    const r = TYP[u.t].splash;
    for (const o of S) { if (o === T0 || o.hp <= 0 || !o.hexes.some(h => T0.hexes.some(h2 => hexDist(h, h2) <= r))) continue; const dm = dps(u, o.kind, o.base) * dt; o.hp -= dm; sum.dmgDone = (sum.dmgDone || 0) + dm; if (o.hp <= 0) sgaBreak(o); }
    for (const g of guards) if (g.guard.out && g.guard.hp > 0 && dist(g.guard.x, g.guard.z, T0.x, T0.z) <= r + .6) hitGuard(g, dps(u, 'guardU') * dt, live);
  }
  // 2.137: a Sunlance holds its beam on one attacker in range (the nearest when it picks), ×1 to ×4 over 4 seconds; a new target starts at ×1
  function lance(s, live, dt) {
    const L = DF.lance, r = L.r + Math.min(SG.hiRMax, (s.h || 0) * SG.hiR), ok = u => u && u.hp > 0 && !(u.smoke > 0) && !u.fly && !(u.hide > 0) && dist(u.x, u.z, s.x, s.z) <= r;
    let b = lanceOn[s.i];
    if (!b || !ok(b.u)) {
      let tg = null, td = 1e9; for (const u of live) { if (!ok(u)) continue; const dd = dist(u.x, u.z, s.x, s.z); if (dd < td) { td = dd; tg = u; } }
      if (!tg) { delete lanceOn[s.i]; return; }
      b = lanceOn[s.i] = { u: tg, on: 0 }; E('beam', { from: s.i, u: tg.id });
    }
    b.on += dt; const k = 1 + (L.max - 1) * Math.min(1, b.on / L.ramp);
    hurt(b.u, L.dps * k * s.m * dt, s.n, false);
    beams.push([s.i, +b.u.x.toFixed(2), +(b.u.y || 0).toFixed(2), +b.u.z.toFixed(2), +k.toFixed(2)]);
  }
  function sgaBreak(s) { s.hp = 0; sum.broke++; if (s.kind === 'wall' || s.kind === 'gate') sum.walls++; E('break', { i: s.i, id: s.id, sk: s.kind }); T.clear(); for (const u of U) if (u.tgt === s.i) { u.tgt = null; u.path = null; u.repick = null; } }
  // a frame: the hero as before ([0-5]), guards [6], what the hero hits [7], then every unit [8]: [id, type, x, y, z, hp, act, yaw, hit]
  const sgaFrame = () => {
    const h = hero || { x: 0, y: 0, z: 0, hp: A.max, act: 'wait', yaw: 0, hit: -1 };
    const fr = [+h.x.toFixed(2), +(h.y || 0).toFixed(2), +h.z.toFixed(2), Math.max(0, Math.round(h.hp)), h.act, +h.yaw.toFixed(2),
      guards.filter(g => g.guard.out).map(g => [g.i, +g.guard.x.toFixed(2), +g.guard.z.toFixed(2), Math.max(0, Math.round(g.guard.hp)), g.guard.act || 'walk']), h.hit ?? -1,
      U.filter(u => !u.hero).map(u => { const a = [u.id, u.t, +u.x.toFixed(2), +(u.y || 0).toFixed(2), +u.z.toFixed(2), Math.max(0, Math.round(u.hp)), u.act, +u.yaw.toFixed(2), u.hit ?? -1]; if (u.hide > 0) a.push(1); return a; }), // [9] 2.139: 1 while a wisp is hidden
      S.map(s => Math.max(0, Math.round(s.hp))), beams.length ? beams : 0]; // [10] 2.137: Sunlance beams [structure, x, y, z of whoever it's on, strength]
    if (V5) fr.push(Z.length ? Z.map(zn => [zn.kd, +zn.x.toFixed(2), +zn.z.toFixed(2), zn.r]) : 0, Object.keys(frz).filter(i => frz[i] > t).map(Number)); // [11] 2.139: spell rings, [12] frozen towers
    return fr;
  };
  const steps = Math.round(SG.len / SG.dt);
  const res = () => {
    starCheck();
    const sent = U.length, lostN = U.filter(u => u.hp <= 0).length;
    return { stars: starN(), pct: Math.round(pct() * 100), t: +t.toFixed(1), dead: !!U.length && U.every(u => u.hp <= 0), hp: hero ? Math.max(0, Math.round(hero.hp)) : A.max, max: A.max, frames, ev, sum, start, army: { ...ch.army }, sentN: sent, lostN, U: U.map(u => u.al ? { id: u.id, t: u.t, max: Math.round(u.max), ai: u.ai, n: u.n } : { id: u.id, t: u.t, max: Math.round(u.max) }),
      S: S.map(s => ({ id: s.id, kind: s.kind, base: s.base, lv: s.lv, n: s.n, e: s.e, x: s.x, z: s.z, k: s.k, hexes: s.hexes, left: Math.round(s.hp), max: Math.round(s.max), gmax: s.guard ? Math.round(s.guard.max) : 0 })), traps: Object.values(traps).map(t => ({ k: t.k, n: t.n, kind: t.kind, done: t.done || '' })) };
  };
  return { S, U, ev, frames, sum, st, start, coast, left, res, sp: SP, casts: () => casts.slice(), t: () => t, n: () => step, over: () => over, hero: () => hero, end: () => { over = true; },
    step: o => { if (over) return; tick(o); if (step >= steps) over = true; } };
}

// ---------- the track: what you dropped, where, and when ----------
// Each order is tick (base 36), then a letter (x = you retreated or left here): h/s/a/b/l = drop the hero, a swordsman, an archer, a brute or a
// healer on that coast hex (c/p scamp, boomcap; 2.137: n/r/m stoneback, charger, Lumen Mage; 2.138: e/d Armabee, Ember Drake; 2.139: w Wisp; 2.140: y the next ally; 2.141: q/j a battering ram or catapult) ("12h3,-9"); k = class skill; g = send the hero at structure n ("40g12"); 2.141: v = the hero's Body move;
// 2.139: z = cast spell slot 0 to 2 on a hex ("50z1-2,3"). Orders are joined by ';'. Since 2.139 a tick with several orders writes each one
// (before, a skill or target given in the same tick as a drop was left out of the track).
const SGA_CODE = { hero: 'h', sword: 's', archer: 'a', brute: 'b', healer: 'l', scamp: 'c', boom: 'p', stone: 'n', charger: 'r', lmage: 'm', bee: 'e', drake: 'd', wisp: 'w', ally: 'y', ram: 'q', cata: 'j' }, SGA_UNCODE = Object.fromEntries(Object.entries(SGA_CODE).map(([a, b]) => [b, a]));
const sgaEnc = list => list.flatMap(([n, o]) => { const p = n.toString(36); if (o.x) return [p + 'x']; const out = []; if (o.d) out.push(p + SGA_CODE[o.d[0]] + o.d[1]); if (o.s) out.push(p + 'k'); if (o.g != null) out.push(p + 'g' + o.g); if (o.c) out.push(p + 'z' + o.c[0] + o.c[1]); if (o.b) out.push(p + 'v'); return out; }).join(';');
function sgaDec(s) {
  const m = new Map();
  for (const p of (s || '').split(';')) {
    // 2.134: the whole order has to match, so a tick with a letter in it (base 36, like "1a") reads back right
    const x = /^([0-9a-z]+?)(?:([hsablcpnrmedwyqj])(-?\d+,-?\d+)|(k)|(x)|g(\d+)|z([0-2])(-?\d+,-?\d+)|(v))$/.exec(p); if (!x) continue;
    const n = parseInt(x[1], 36), o = x[9] ? { b: 1 } : x[5] ? { x: 1 } : x[4] ? { s: 1 } : x[6] != null ? { g: +x[6] } : x[7] != null ? { c: [+x[7], x[8]] } : { d: [SGA_UNCODE[x[2]], x[3]] };
    (m.get(n) || m.set(n, []).get(n)).push(o);
  }
  return m;
}
// run a whole army siege: the auto-battle (ch.auto) or a played one from its track
function sgArmyRun(d, ch, A, seed, tr) {
  const M = sgArmySim(d, ch, A, seed), Q = sgaDec(tr);
  while (!M.over()) { const os = Q.get(M.n()); if (os?.some(o => o.x)) { M.end(); break; } M.step(os ? sgaMerge(os) : undefined); } // x: you retreated here
  return { ...M.res(), live: ch.auto ? 0 : 1, army2: 1 };
}
// several orders in one tick become one (playing sends at most one drop a tick, so this only joins a drop with a skill or a target)
const sgaMerge = os => Object.assign({}, ...os);

// ---------- choosing the army (in the briefings) ----------
function sgaPickHtml(A) {
  const a = sgaArmy(A), cap = sgaSpace(A), used = sgaUsed(a), open = new Set(sgaOpen()), L = typeof trLevels === 'function' ? trLevels() : {};
  const row = t => { const C = SGA.types[t], on = open.has(t), lv = L[t] || 1;
    if (!on) return `<div class="sga-tr off" title="${esc(C.d)}"><b>${C.e}</b><span>${C.ns}<small>🔒 ${esc(typeof trLockWhy === 'function' ? trLockWhy(t) : 'Locked')}</small></span></div>`;
    return `<div class="sga-tr" title="${esc(C.d)}"><b>${C.e}</b><span><div>${C.ns} <em class="sga-lv">Lv ${lv}</em></div><small>${C.sz} space · ${esc(C.d)}</small></span><button class="btn small" data-sga="dec" data-t="${t}" ${a[t] ? '' : 'disabled'}>−</button><i>${a[t]}</i><button class="btn small" data-sga="inc" data-t="${t}" ${used + C.sz <= cap ? '' : 'disabled'}>+</button></div>`; };
  return `<div class="ftlbl">🪖 Your army <span class="muted">(${used}/${cap} space, plus you as the hero)</span></div>${typeof trSavedHtml === 'function' ? trSavedHtml(a) : ''}<div class="sga-pick">${SGA.order.map(row).join('')}</div>${typeof trPickNote === 'function' ? trPickNote() : ''}${sgsPickHtml()}${sgbPickHtml(A)}${typeof sgePickHtml === 'function' ? sgePickHtml() : ''}${typeof alPickHtml === 'function' ? alPickHtml() : ''}`;
}
// 2.141: what your Body move does in the siege
function sgbPickHtml(A) {
  const K = sgbOf(sgbMove());
  if (!K) return `<div class="sgb-pick muted small-text">💪 Equip a Body move (Battles → Your build) for a second hero ability in sieges.</div>`;
  const s = Math.round(K.s * sgbBodyK(A) * 100) / 100;
  return `<div class="sgb-pick"><div class="ftlbl">💪 Your hero's Body move <span class="muted">(key Q, once a run; ×${sgbBodyK(A)} strength from your Body)</span></div><div class="sgb-row"><b>${K.se} ${esc(K.sn)}</b> → <b>${K.e} ${esc(K.n)}</b> <small class="muted">${esc(K.d(s))}</small></div></div>`;
}
// 2.139: what your equipped Mind spells do in the siege
function sgsPickHtml() {
  const sp = sgsSpells(), n = sgsCasts();
  if (!sp.length) return `<div class="sgs-pick muted small-text">🔮 Equip Mind spells (Battles → Your build) to cast them in sieges.</div>`;
  const mk = sgsMindK(sgAttacker()); // 2.140: spells grow with your Mind
  return `<div class="sgs-pick"><div class="ftlbl">🔮 Your siege spells <span class="muted">(keys 2 to 4, ${n > 1 ? 'twice each' : 'once each'} a run${n > 1 ? '' : '; twice with 3 Arcana talent points'}; ×${mk} strength from your Mind)</span></div>${sp.map(id => { const K = sgsOf(id); return `<div class="sgs-row"><b>${K.se} ${esc(K.sn)}</b> → <b>${K.e} ${esc(K.n)}</b> <small class="muted">${esc(K.d)}</small></div>`; }).join('')}</div>`;
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-sga]'); if (!el) return;
  const a = el.dataset.sga;
  if (a === 'inc' || a === 'dec') { const A = sgAttacker(), cur = sgaArmy(A), t = el.dataset.t; cur[t] = Math.max(0, cur[t] + (a === 'inc' ? 1 : -1)); if (sgaUsed(cur) <= sgaSpace(A)) { ui.sgArmy = cur; if (typeof trRemember === 'function') trRemember(cur); } render(); return; }
  if (a === 'go') { if (ui.sgRun) { sgReplayStop(); ui.sgRun = null; } sgaStart(SG_VIS?.why === 'march' ? 'march' : 'test'); return; }
  if (a === 'pick') { const P = SGA_P; if (P) { P.sel = el.dataset.t; sgaHud(); } return; }
  if (a === 'skill') { if (SGA_P) SGA_P.q.push({ s: 1 }); return; }
  if (a === 'move') { sgbUse(); return; }
  if (a === 'spell') { sgsArm(+el.dataset.i); return; }
  if (a === 'speed') { const R = ui.sgRun; if (R) { R.speed = R.speed === 1 ? 2 : 1; sgaHud(); } return; }
  if (a === 'retreat') { if (SGA_P && confirm('Retreat now? The run ends here and keeps the stars you have.')) sgaEnd('retreat'); return; }
});

// ---------- playing ----------
let SGA_P = null; // the army siege going on now
async function sgaStart(mode) {
  if (SGA_P || !HI.doc) return;
  if (!window.THREE || !IS3.R) { toast('🪖 Lead an army', 'Army sieges need the 3D view. Use ⚔️ Attack to auto-battle instead.'); return; }
  if ((!heroReady() && !HERO.fail) || (typeof tmReady === 'function' && !tmReady() && !TM.fail)) { toast('🪖 Lead an army', 'Getting the troops ready…'); await Promise.all([heroLoad(), typeof tmLoad === 'function' ? tmLoad() : null]); }
  const B = sgBrief(), real = mode === 'march';
  let W = null, seed = 'test|' + hsState().id + '|' + Date.now(), d = HI.doc, i = 0, A = sgAttacker();
  if (real) {
    const V = SG_VIS; if (!V?.home || V.why !== 'march') return;
    W = sgDoc(V.home.doc).war; if (!W || Date.now() < W.open || Date.now() >= W.end) { toast('Siege', 'The siege window isn\'t open.'); return; }
    i = (W.runs?.[HI.uid] || []).length; if (i >= sgRunsPer(W) || !W.vol?.[HI.uid] || SGSP.cfg?.paused) return;
    seed = `${W.id}|${HI.uid}|${i}`; d = sgSnap(HI.doc); A = sgRoundA(A);
  } else if (B.who !== 'me') { const k = B.who === 'weak' ? .5 : 1.5; A = { ...A, n: B.who === 'weak' ? 'A weaker raider' : 'A stronger raider', body: A.body * k, mind: A.mind * k, pw: (A.pw || 1) * k, max: Math.round(A.max * (k > 1 ? 1.35 : .7)) }; }
  const army = sgaArmy(A), tl = typeof trLevels === 'function' ? trLevels() : {}, ch = { side: B.side, prio: B.prio, when: B.when, army, v: SGA.v }; // 2.134: troop levels go with the run; 2.137: and the rules it's played by
  const sp = sgsSpells(); if (sp.length) { ch.sp = sp; ch.spn = sgsCasts(); } // 2.139: your siege spells go with the run
  const bm = sgbMove(); if (bm) ch.bm = bm; // 2.141: your Body move
  const en = typeof sgeForRun === 'function' ? sgeForRun() : null; if (en) ch.en = { t: en.t }; // 2.141: a siege engine (its level goes in ch.tl)
  const al = typeof alForRun === 'function' ? alForRun(W) : null; if (al) { ch.al = al.al; ch.alk = al.alk; } // 2.140: housemates who lent a hand
  if (Object.keys(tl).some(t => army[t] > 0 && tl[t] > 1)) ch.tl = Object.fromEntries(Object.entries(tl).filter(([t, v]) => army[t] > 0 && v > 1));
  if (en && en.lv > 1) ch.tl = { ...(ch.tl || {}), [en.t]: en.lv };
  const M = sgArmySim(d, ch, A, seed);
  const res = { ev: M.ev, S: M.S, frames: M.frames, max: A.max, t: 1e9, sum: M.sum, U: [] };
  SGA_P = { mode, real, W, i, d, ch, A, seed, M, q: [], orders: [], acc: 0, sel: 'sword', down: null, lastDrop: 0, hint: '', arm: null };
  ui.isPanel = null; ui.isSel = null; ui.hxP = null; ui.hiMenu = null;
  ui.sgRun = { live: true, army: true, ch, res, A, B: { ...B }, rt: 0, speed: 1, follow: false, done: false };
  render(); sgReplayStart();
  if (SGR.H?.root) SGR.H.root.visible = false;
  IS3.tgt = [0, 0]; IS3.dist = 50; is3draw(); // look down on the whole island
  sgaCoast(true); sgaHud();
  if (real) { // the run counts from now: saved as 0 stars, updated at the end
    const run = { u: HI.uid, n: HI.user, s: 0, p: 0, sd: seed, ch, A, sn: sgHash(JSON.stringify(d)), b: [], at: Date.now(), lv: 1 };
    const ok = await sgHomeWrite(h => {
      const G = sgG(h), WW = G.war; if (!WW || WW.id !== W.id || !WW.vol?.[HI.uid]) return false;
      const mine = WW.runs?.[HI.uid] || []; if (mine.length >= sgRunsPer(WW) || Date.now() >= WW.end) return false;
      WW.runs = { ...(WW.runs || {}), [HI.uid]: [...mine, run] }; WW.sn = WW.sn || {}; if (!WW.sn[run.sn] && Object.keys(WW.sn).length < SGW.snaps) WW.sn[run.sn] = d;
    });
    if (!ok && SGA_P) { toast('Siege', 'Couldn\'t start the run (no connection, or it\'s used up). Nothing was counted.'); sgaEnd('cancel'); return; }
    if (SGA_P) SGA_P.saved = true;
  }
}
// each frame (from the replay loop): run the sim at 0.1 s a tick, at 1× or 2×, with your orders
function sgaAdvance(R, dt) {
  const P = SGA_P; if (!P || P.ending) return;
  const M = P.M; P.acc += dt * R.speed;
  while (P.acc >= SG.dt && !M.over()) {
    P.acc -= SG.dt;
    // one drop per tick (so a held drag drops a line of troops), and any skill or target order with it
    const o = {}; let di = P.q.findIndex(x => x.d); if (di >= 0) { o.d = P.q[di].d; P.q.splice(di, 1); }
    for (let j = 0; j < P.q.length; j++) if (!P.q[j].d && !(P.q[j].c && o.c)) { Object.assign(o, P.q[j]); P.q.splice(j--, 1); } // 2.139: one spell a tick (the next waits a tick)
    if (o.d && !(M.left[o.d[0]] > 0)) delete o.d;
    const has = o.d || o.s || o.g != null || o.c || o.b;
    if (has) P.orders.push([M.n(), o]);
    M.step(has ? o : undefined);
    if (o.d) { sgaHud(); if (o.d[0] === 'hero' && SGR.H?.root) SGR.H.root.visible = true; }
  }
  const N = M.frames.length; R.rt = Math.max(0, (N - 2) * SG.dt + Math.min(SG.dt, P.acc));
  if (P.coast && !Object.values(M.left).some(v => v > 0)) sgaCoast(false);
  else if (P.coast) P.coast.userData.fill.opacity = .3 + .2 * Math.sin(performance.now() / 260);
  if (M.over()) sgaEnd(M.S.every(s => s.hp <= 0) ? 'all' : M.U.length && M.U.every(u => u.hp <= 0) ? 'dead' : 'time');
}
// glowing rings on the coast where you can drop troops
function sgaCoast(on) {
  const P = SGA_P; if (!P) return;
  if (P.coast) { SGR.g?.remove(P.coast); P.coast = null; }
  if (!on || !SGR.g) return;
  const g = P.coast = new THREE.Group(), st = P.M.st, fill = new THREE.MeshBasicMaterial({ color: '#8ce99a', transparent: true, opacity: .45, depthWrite: false }), edge = new THREE.MeshBasicMaterial({ color: '#d3f9d8', transparent: true, opacity: .95, depthWrite: false });
  const gf = new THREE.CircleGeometry(.95, 6), ge = new THREE.RingGeometry(.82, 1, 6);
  for (const k of P.M.coast) { const [x, z] = hxPos(...hxQR(k)); for (const [geo, mat] of [[gf, fill], [ge, edge]]) { const r = new THREE.Mesh(geo, mat); r.rotation.set(-Math.PI / 2, 0, Math.PI / 6); r.position.set(x, hxHt(k, st) + .14, z); r.renderOrder = 5; g.add(r); } }
  g.userData.fill = fill;
  SGR.g.add(g);
}
// taps on the island: on the coast, drop the picked troop (hold and drag to drop a line); on a building, send your hero
function sgaPointer(type, e) {
  const P = SGA_P; if (!P || P.ending) return null;
  if (type === 'leave') { P.down = null; return null; }
  if (type === 'context') return null;
  if (e.button === 2 || e.button === 1) return null; // right or middle drag still moves the camera
  if (type === 'down') { const k = hxKey(e), pt = HX3.pt; P.down = { x: e.clientX, y: e.clientY, k, pt, drop: P.arm == null && !!sgaCoastAt(pt), moved: 0 }; if (P.down.drop) { sgaDropAt(pt); return true; } return false; }
  if (type === 'move') { if (!P.down) return null; if (P.down.drop) { hxKey(e); sgaDropAt(HX3.pt, true); return true; } return null; }
  if (type === 'up') {
    const D0 = P.down; P.down = null; if (!D0) return null;
    if (D0.drop) return true;
    if (Math.abs(e.clientX - D0.x) + Math.abs(e.clientY - D0.y) > 6) return null; // that was a camera drag
    if (P.arm != null) { const k = hxKey(e); if (k) sgsCastAt(P.arm, k); else sgaTip('Tap the island to cast it (Esc to cancel).'); return true; } // 2.139: a spell is ready
    const k = hxKey(e), s = k && P.M.S.find(s => s.hp > 0 && s.hexes.includes(k));
    if (s) { const h = P.M.hero(); if (h && h.hp > 0) { P.q.push({ g: s.i }); sgaMark(s); } else sgaTip(h ? 'Your hero has fallen.' : 'Drop your hero first (the 🦸 card), then tap a building to send them at it.'); }
    else sgaTip('Drop troops on the glowing coast. Tap a building to send your hero at it.');
    return true;
  }
  return null;
}
// the coast hex nearest a point, if the point is close enough to the coast
function sgaCoastAt(pt) {
  const P = SGA_P; if (!pt || !P) return null;
  let best = null, bd = 2.2; for (const k of P.M.coast) { const [x, z] = hxPos(...hxQR(k)), dd = Math.hypot(x - pt[0], z - pt[1]); if (dd < bd) { bd = dd; best = k; } }
  if (!best) { const [q, r] = hxQR(hxFromXZ(pt[0], pt[1])); if (hxDist(q, r) > (HH_R || 9)) { bd = 1e9; for (const k of P.M.coast) { const [x, z] = hxPos(...hxQR(k)), dd = Math.hypot(x - pt[0], z - pt[1]); if (dd < bd) { bd = dd; best = k; } } } } // in the water: the nearest coast
  return best;
}
function sgaDropAt(pt, drag) {
  const P = SGA_P, k = sgaCoastAt(pt); if (!P || !k) return;
  const now = performance.now(); if (drag && now - P.lastDrop < 160) return; P.lastDrop = now;
  let t = P.sel; if (!(P.M.left[t] > 0)) t = ['hero', 'ally', 'ram', 'cata', ...SGA.order].find(x => P.M.left[x] > 0 && x !== 'hero') || (P.M.left.hero > 0 ? 'hero' : null);
  if (!t) { sgaTip('Everyone is ashore. Tap a building to send your hero at it.'); return; }
  const queued = P.q.filter(x => x.d && x.d[0] === t).length; if (queued >= P.M.left[t]) return;
  P.q.push({ d: [t, k] }); if (t === 'hero') P.sel = SGA.order.find(x => P.M.left[x] > 0) || 'sword';
  if (typeof sfx === 'function') sfx('pop', { gap: 60 });
}
// 2.139: cast the armed spell on hex k
function sgsCastAt(i, k) {
  const P = SGA_P; if (!P) return;
  const [q, r] = hxQR(k); if (hxDist(q, r) > (hxW(P.M.st).R || HH_R)) { sgaTip('Cast it on the island.'); return; }
  P.q.push({ c: [i, k] }); P.arm = null; sgaHud();
  if (SGR.g) { const K = sgsOf(P.M.sp[i]), [x, z] = hxPos(q, r), m = new THREE.Mesh(new THREE.RingGeometry(.4, .7, 24), new THREE.MeshBasicMaterial({ color: K?.col || '#fff', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, hxHt(k, P.M.st) + .2, z); SGR.g.add(m); SGR.fx.push({ m, t0: performance.now(), dur: 600, grow: 1.5 }); }
  if (typeof sfx === 'function') sfx('cast', { gap: 120 });
}
function sgsArm(i) {
  const P = SGA_P; if (!P || !P.M.sp[i]) return;
  if (!(P.M.casts()[i] - P.q.filter(o => o.c && o.c[0] === i).length > 0)) { sgaTip('That spell is used up for this run.'); return; }
  P.arm = P.arm === i ? null : i; const K = sgsOf(P.M.sp[i]);
  sgaTip(P.arm == null ? 'Spell put away.' : `${K.e} ${K.n}: tap the island to cast it. ${K.d}. (Esc to cancel)`);
}
// 2.141: use your Body move (once a run)
function sgbUse() {
  const P = SGA_P; if (!P || !P.ch.bm) return; const h = P.M.hero();
  if (!h || h.hp <= 0) { sgaTip(h ? 'Your hero has fallen.' : 'Drop your hero first (the 🦸 card).'); return; }
  if (h.moved || P.q.some(o => o.b)) { sgaTip('You\'ve used your Body move this run.'); return; }
  P.q.push({ b: 1 }); setTimeout(() => { if (SGA_P === P) { sgaHud(); const H = P.M.hero(); if (H && !H.moved && sgbOf(P.ch.bm)?.kind === 'whirl') sgaTip('🌪️ Nothing next to you to hit. Get your hero up close first.'); } }, 250);
}
function sgaMark(s) {
  if (!SGR.g) return; const st = SGA_P.M.st, m = new THREE.Mesh(new THREE.RingGeometry(.8, 1.1, 24), new THREE.MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(s.x, hxHt(s.k, st) + .15, s.z); SGR.g.add(m); SGR.fx.push({ m, t0: performance.now(), dur: 900, grow: .6 });
}
function sgaTip(t) { const P = SGA_P; if (!P) return; P.hint = t; sgaHud(); clearTimeout(P.tipT); P.tipT = setTimeout(() => { if (SGA_P === P) { P.hint = ''; sgaHud(); } }, 3500); }
// the bar at the bottom: a card per troop (how many are left; tap to pick), the skill, speed and retreat
function sgaHud() { const el = document.getElementById('sgabar'); if (el && SGA_P) el.innerHTML = sgaHudHtml(); }
function sgaHudHtml() {
  const P = SGA_P; if (!P) return '';
  const L = P.M.left, h = P.M.hero(), sk = SG_SKILL[P.A.cls] || SG_SKILL[''];
  const keys = sgaCardKeys(), card = (t, e, n) => `<button class="sga-c ${P.sel === t ? 'on' : ''}" data-sga="pick" data-t="${t}" ${L[t] > 0 ? '' : 'disabled'} title="${keys[t] ? 'Key ' + keys[t] : ''}"><b>${e}</b><span>${n}</span><i>×${L[t] || 0}${keys[t] ? ' · ' + keys[t] : ''}</i></button>`;
  return `<div class="sga-tip">${esc(P.hint || (Object.values(L).some(v => v > 0) ? 'Pick a troop, then tap or drag along the glowing coast. Right-drag turns the camera.' : 'Everyone is ashore. Tap a building to send your hero at it.'))}</div>
    <div class="sga-row">${card('hero', '🦸', 'You')}${P.ch.al?.length ? card('ally', '🤝', P.ch.al.length === 1 ? esc(P.ch.al[0].n || 'Ally') : 'Allies') : ''}${SGA.engines[P.ch.en?.t] ? card(P.ch.en.t, SGA.engines[P.ch.en.t].e, SGA.engines[P.ch.en.t].n.split(' ').pop()) : ''}${SGA.order.filter(t => P.ch.army[t] > 0).map(t => card(t, SGA.types[t].e, SGA.types[t].ns)).join('')}
    <button class="sga-c sk" data-sga="skill" ${h && h.hp > 0 && !h.skill ? '' : 'disabled'} title="Your class skill (key 1), once a run"><b>${esc(sk[0].split(' ')[0])}</b><span>${esc(sk[0].split(' ').slice(1).join(' '))}</span><i>1</i></button>
    ${(() => { const K = sgbOf(P.ch.bm); return K ? `<button class="sga-c sk bm" data-sga="move" ${h && h.hp > 0 && !h.moved && !P.q.some(o => o.b) ? '' : 'disabled'} title="${esc(K.sn)}: ${esc(K.d(Math.round(K.s * sgbBodyK(P.A) * 100) / 100))} (key Q), once a run"><b>${K.e}</b><span>${esc(K.n)}</span><i>Q</i></button>` : ''; })()}
    ${P.M.sp.map((id, i) => { const K = sgsOf(id); if (!K) return ''; const n = P.M.casts()[i] - P.q.filter(o => o.c && o.c[0] === i).length; return `<button class="sga-c sp ${P.arm === i ? 'on' : ''}" data-sga="spell" data-i="${i}" ${n > 0 ? '' : 'disabled'} title="${esc(K.sn)}: ${esc(K.d)} (key ${i + 2})"><b>${K.e}</b><span>${esc(K.n)}</span><i>×${n} · ${i + 2}</i></button>`; }).join('')}
    <button class="btn small" data-sga="speed">⏩ ${ui.sgRun?.speed || 1}×</button><button class="btn small" data-sga="retreat" title="End the run now and keep the stars you have">🏳️ Retreat</button></div>`;
}
// 2.139: the keys for the cards on the bar: you (the hero), then each troop you brought, from 5
const SGA_KEYS = ['5', '6', '7', '8', '9', '0', '-', '=', '[', ']', '\\'];
function sgaCardKeys() { const P = SGA_P; if (!P) return {}; const L = ['hero', ...(P.ch.al?.length ? ['ally'] : []), ...(SGA.engines[P.ch.en?.t] ? [P.ch.en.t] : []), ...SGA.order.filter(t => P.ch.army[t] > 0)]; return Object.fromEntries(L.slice(0, SGA_KEYS.length).map((t, i) => [t, SGA_KEYS[i]])); }
addEventListener('keydown', e => {
  const P = SGA_P; if (!P || P.ending || view !== 'islands' || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
  // 2.139: 1 = class skill, 2 to 4 = your spells, then your cards in order from 5 (shown on each card); Tab picks the next one, Esc puts a spell away
  if (e.key === 'Escape' && P.arm != null) { e.preventDefault(); e.stopImmediatePropagation(); P.arm = null; sgaTip('Spell put away.'); return; }
  if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); const L = ['hero', 'ally', 'ram', 'cata', ...SGA.order].filter(t => P.M.left[t] > 0); if (L.length) { P.sel = L[(L.indexOf(P.sel) + 1) % L.length]; sgaHud(); } return; }
  if ((e.key === 'q' || e.key === 'Q') && !e.ctrlKey && !e.metaKey && P.ch.bm) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) sgbUse(); return; } // 2.141: your Body move
  const keys = { '1': 'skill', '2': 0, '3': 1, '4': 2, ...Object.fromEntries(Object.entries(sgaCardKeys()).map(([t, k]) => [k, t])) }, a = keys[e.key]; if (a == null) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  if (a === 'skill') P.q.push({ s: 1 }); else if (typeof a === 'number') sgsArm(a); else if (P.M.left[a] > 0) { P.sel = a; sgaHud(); }
}, true);
// end the run: 'all', 'time', 'dead' (the whole army fell), 'retreat', 'cancel'
async function sgaEnd(why) {
  const P = SGA_P; if (!P || P.ending) return; P.ending = true;
  const R = ui.sgRun, M = P.M; if (!M.over()) P.orders.push([M.n(), { x: 1 }]); M.end();
  const res = { ...M.res(), live: 1, army2: 1, tr: sgaEnc(P.orders) };
  sgaCoast(false); SGA_P = null;
  if (why === 'cancel' || !R) { // cancelled, or you left the island another way: a real run still keeps what it got
    if (why !== 'cancel' && P.real && P.saved) { const run = { u: HI.uid, n: HI.user, s: res.stars, p: res.pct, sd: P.seed, ch: P.ch, A: P.A, sn: sgHash(JSON.stringify(P.d)), b: res.S.filter(s => s.left <= 0 && ['bld', 'tower', 'guard'].includes(s.kind)).map(s => s.id), at: Date.now(), tr: res.tr }; sgHomeWrite(h => { const WW = sgG(h).war; if (!WW || WW.id !== P.W.id) return false; const mine = [...(WW.runs?.[HI.uid] || [])], j = mine.findIndex(r => r.sd === P.seed); if (j < 0) return false; mine[j] = { ...run, at: mine[j].at }; WW.runs = { ...WW.runs, [HI.uid]: mine }; }); }
    if (R) { sgReplayStop(); ui.sgRun = null; render(); } return;
  }
  R.res = res; R.rt = res.t + 1; R.done = true; R.why = why; R.seed = P.seed; R.ch = P.ch; R.army = true;
  if (P.real && P.saved) {
    R.saving = true; render();
    const run = { u: HI.uid, n: HI.user, s: res.stars, p: res.pct, sd: P.seed, ch: P.ch, A: P.A, sn: sgHash(JSON.stringify(P.d)), b: res.S.filter(s => s.left <= 0 && ['bld', 'tower', 'guard'].includes(s.kind)).map(s => s.id), at: Date.now(), tr: res.tr };
    const ok = await sgHomeWrite(h => {
      const WW = sgG(h).war; if (!WW || WW.id !== P.W.id) return false;
      const mine = [...(WW.runs?.[HI.uid] || [])], j = mine.findIndex(r => r.sd === P.seed); if (j < 0) return false;
      mine[j] = { ...run, at: mine[j].at }; WW.runs = { ...WW.runs, [HI.uid]: mine };
    });
    if (ok) {
      const K = P.W.K * (P.W.rev ? SGW.rev : 1), rl = Math.round(SGW.rew[res.stars] * K), gear = res.stars >= 2 && typeof ftRollGear === 'function' ? ftRollGear() : null;
      ftAddCurrency(rl, rl); save();
      R.real = { l: rl, gear: gear ? `${gear.e} ${gear.n}` : '' };
    } else { R.real = { l: 0, gear: '' }; toast('Siege', 'Couldn\'t save the result. The run counts as 0 stars.'); }
    R.saving = false;
  }
  render();
  if (typeof sfx === 'function') sfx(res.stars >= 2 ? 'success' : 'deny');
}

// ---------- drawing the army, health bars ----------
// troops (frame [8]) and health bars over everyone who's hurt and anything being hit (frame [9]); called by sgReplayStep
const SGA_HAIR = Object.fromEntries(Object.entries(SGA.types).map(([t, C]) => [t, C.hair]));
// a troop: its own model from troops.glb (2.136, tmodels.js), a new look at each level.
// Until that has loaded, the T1 stand-in on the hero rig (its own colour and size, a little bigger each level).
function sgaMake(t, lv = 1, k = 1) {
  if (SGA.engines[t]) return typeof sgeModel === 'function' ? sgeModel(t, lv, k) : null; // 2.141: siege engines (engines.js)
  const C = SGA.types[t]; if (!C) return null;
  if (typeof tmReady === 'function' && tmReady()) { try { const m = tmMake(t, lv, k); if (m) return m; } catch (e) { console.error('troop model', e); } }
  if (!heroReady()) return null;
  const h = heroMake({ outfit: C.o, cls: C.col, scale: C.sc * k * (1 + .04 * (lv - 1)), spec: { ...avatarSpec(), hair: C.hair || 'h_short' } });
  if (h && t === 'boom') { const b = is3mesh(new THREE.SphereGeometry(.26, 10, 8), '#343a40', 0, 1.15, -.38, h.root); is3mesh(new THREE.CylinderGeometry(.035, .035, .2, 5), '#ffd43b', 0, 1.45, -.38, h.root, true); b.castShadow = true; } // a bomb on its back
  if (h && t === 'scamp') { const c = is3mesh(new THREE.SphereGeometry(.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#e03131', 0, 1.72, 0, h.root); c.scale.y = .75; } // a mushroom cap
  if (h && lv >= 5) { const g = is3mesh(new THREE.TorusGeometry(.6, .05, 4, 16), '#ffd43b', 0, .06, 0, h.root, true); g.rotation.x = Math.PI / 2; } // a gold ring at level 5
  return h;
}
// each troop's own attack effects: archers loose arrows, brutes slam the ground, healers glow, swordsmen flash a slash
function sgaTroopFx(O, t, act, hp, x, y, z, yaw, dt, R) {
  const g = SGR.g; if (!g || hp <= 0 || !window.THREE) return;
  O.fx = O.fx || [];
  const spawn = (geo, col, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false })); m.position.set(o.x, o.y, o.z); if (o.rx != null) m.rotation.set(o.rx, o.ry || 0, 0); g.add(m); O.fx.push({ m, ...o, age: 0 }); };
  const T = O.t || t;
  if (act === 'hit' || act === 'heal') {
    O.cd = (O.cd || 0) - dt * R.speed;
    if (O.cd <= 0) {
      const sx = Math.sin(yaw), sz = Math.cos(yaw);
      if (t === 'archer') { O.cd = .9; spawn(new THREE.CylinderGeometry(.015, .015, .5, 5), '#f1e4c0', { x: x + sx * .3, y: y + .6, z: z + sz * .3, rx: Math.PI / 2, ry: yaw, vx: sx * 9, vz: sz * 9, vy: .4, life: .35, kind: 'arrow' }); }
      else if (t === 'brute') { O.cd = 1.3; spawn(new THREE.RingGeometry(.2, .35, 20), '#ffd8a8', { x: x + sx * .5, y: y + .05, z: z + sz * .5, rx: -Math.PI / 2, grow: 3.5, life: .5, kind: 'ring' }); }
      else if (t === 'lmage') { O.cd = 1; spawn(new THREE.IcosahedronGeometry(.16, 1), '#ffe066', { x: x + sx * .3, y: y + .7, z: z + sz * .3, vx: sx * 7, vz: sz * 7, vy: 0, life: .4, kind: 'orb' }); spawn(new THREE.RingGeometry(.3, .5, 24), '#fff3bf', { x: x + sx * 3, y: y + .08, z: z + sz * 3, rx: -Math.PI / 2, grow: 3, life: .55, kind: 'ring' }); } // 2.137: a spark, then a splash where it lands
      else if (t === 'drake') { O.cd = 1.1; for (let i = 0; i < 3; i++) spawn(new THREE.IcosahedronGeometry(.14 + i * .05, 0), i ? '#ff922b' : '#ffd43b', { x: x + sx * .6, y: y + .5, z: z + sz * .6, vx: sx * (5 - i), vz: sz * (5 - i), vy: -2.2 + i * .3, life: .45 + i * .08, kind: 'orb' }); spawn(new THREE.RingGeometry(.3, .55, 20), '#ff6b2b', { x: x + sx * 3, y: y - SGA.alt + .1, z: z + sz * 3, rx: -Math.PI / 2, grow: 3, life: .6, kind: 'ring' }); } // 2.138: fire breath, then a burst on the ground
      else if (t === 'bee') { O.cd = .7; spawn(new THREE.ConeGeometry(.05, .25, 5), '#ffd43b', { x: x + sx * .3, y: y + .3, z: z + sz * .3, rx: Math.PI / 2, ry: yaw, vx: sx * 6, vz: sz * 6, vy: -1.5, life: .3, kind: 'arrow' }); }
      else if (t === 'stone') { O.cd = 1.4; spawn(new THREE.RingGeometry(.25, .45, 20), '#ced4da', { x: x + sx * .7, y: y + .05, z: z + sz * .7, rx: -Math.PI / 2, grow: 4, life: .6, kind: 'ring' }); }
      else if (t === 'cata') { O.cd = 2; spawn(new THREE.IcosahedronGeometry(.2, 0), '#868e96', { x, y: y + 1, z, vx: sx * 4.5, vz: sz * 4.5, vy: 0, life: 1.4, kind: 'orb' }); spawn(new THREE.RingGeometry(.3, .55, 20), '#ced4da', { x: x + sx * 6.3, y: y + .08, z: z + sz * 6.3, rx: -Math.PI / 2, grow: 3.5, life: .5, kind: 'ring' }); } // 2.141: a boulder, and dust where it lands
      else if (t === 'ram') { O.cd = 1; spawn(new THREE.RingGeometry(.25, .45, 20), '#ffd8a8', { x: x + sx * .9, y: y + .4, z: z + sz * .9, rx: 0, ry: yaw, grow: 2.5, life: .4, kind: 'ring' }); }
      else if (t === 'healer') { O.cd = .8; spawn(new THREE.SphereGeometry(.18, 10, 8), '#b197fc', { x, y: y + .5, z, vx: sx * 3, vz: sz * 3, vy: 1.4, life: .7, kind: 'orb' }); spawn(new THREE.RingGeometry(.25, .4, 20), '#d0bfff', { x, y: y + .05, z, rx: -Math.PI / 2, grow: 2.5, life: .6, kind: 'ring' }); }
      else { O.cd = .9; spawn(new THREE.RingGeometry(.35, .5, 12, 1, 0, Math.PI * .8), '#e7f5ff', { x: x + sx * .35, y: y + .6, z: z + sz * .35, rx: 0, ry: yaw, life: .22, kind: 'slash' }); }
    }
  }
  for (let i = O.fx.length - 1; i >= 0; i--) {
    const f = O.fx[i]; f.age += dt * R.speed; const k = f.age / f.life;
    if (k >= 1) { g.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); O.fx.splice(i, 1); continue; }
    if (f.vx) { f.m.position.x += f.vx * dt * R.speed; f.m.position.z += f.vz * dt * R.speed; if (f.kind === 'orb') f.m.position.y += f.vy * dt * R.speed * (1 - k); }
    if (f.grow) f.m.scale.setScalar(1 + f.grow * k);
    f.m.material.opacity = .9 * (1 - k);
  }
}
function sgaDraw(R, f, f2, p, dt) {
  if (!SGR.g) return;
  const st = SGA_P?.M.st || hhSaved(), res = R.res, us = f[8] || [], seen = new Set(), cam = IS3.cam;
  SGR.us = SGR.us || {}; SGR.bars = SGR.bars || {};
  const nx = {}; for (const u of f2?.[8] || []) nx[u[0]] = u;
  for (const u of us) {
    const [id, t, x, y, z, hp, act, yaw] = u, n = nx[id] || u; seen.add('u' + id);
    let O = SGR.us[id];
    if (O && O.stand && typeof tmReady === 'function' && tmReady()) { O.H.dispose?.(); O.H.root.parent?.remove(O.H.root); O.fx?.forEach(f => SGR.g.remove(f.m)); if (O.shadow) SGR.g.remove(O.shadow); delete SGR.us[id]; O = null; } // 2.136: the real models have loaded
    if (!O) {
      let h = null; const C = SGA.types[t], uu = SGA_P?.M.U.find(x => x.id === id) || res.U?.find(x => x.id === id);
      if (t === 'ally') { try { h = typeof alMake === 'function' ? alMake((R.ch || ui.sgRun?.ch)?.al?.[uu?.ai || 0]) : null; } catch (e) { console.error(e); } } // 2.140: an ally looks like themselves
      else try { h = sgaMake(t, (R.ch || ui.sgRun?.ch)?.tl?.[t] || 1); } catch (e) { }
      if (!h) { const w = new THREE.Group(); is3mesh(new THREE.CylinderGeometry(.2, .2, .8, 8), '#ff922b', 0, .4, 0, w); h = { root: w, play() { }, update() { } }; }
      SGR.g.add(h.root); O = SGR.us[id] = { H: h, t, stand: t !== 'ally' && !h.tm, max: uu?.max || ((SGA.types[t] || SGA.engines[t])?.hp || 1) * R.A.max };
      if (typeof sfx === 'function') sfx('step', { gap: 80 });
    }
    const X = x + (n[2] - x) * p, Z = z + (n[4] - z) * p; let Y = y + (n[3] - y) * p;
    // 2.138: flyers cast a shadow on the ground under them, and fall to it when they're beaten
    if (SGA.types[t]?.air) {
      const gy = hxHt(hxFromXZ(X, Z), st);
      if (hp <= 0) { O.fall = (O.fall || 0) + dt * R.speed; Y = Math.max(gy, Y - O.fall * O.fall * 6); }
      if (!O.shadow) { O.shadow = new THREE.Mesh(new THREE.CircleGeometry(.35 * (SGA.types[t].sz > 6 ? 2 : 1), 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .25, depthWrite: false })); O.shadow.rotation.x = -Math.PI / 2; SGR.g.add(O.shadow); }
      O.shadow.position.set(X, gy + .06, Z); O.shadow.visible = hp > 0;
    }
    if (t === 'wisp') { // 2.139: a wisp floats, and is see-through while it's hidden
      Y += .18 + Math.sin(performance.now() / 400 + id) * .06;
      if (!O.mats) { O.mats = []; O.H.root.traverse(m => { if (m.isMesh && m.material) { m.material = m.material.clone(); m.material.transparent = true; O.mats.push(m.material); } }); }
      const op = u[9] ? .3 : 1; for (const m of O.mats) m.opacity = op;
    }
    O.H.root.position.set(X, Y, Z); O.H.root.visible = true;
    let dy = yaw - O.H.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); O.H.root.rotation.y += dy * Math.min(1, dt * 10);
    O.sw = (O.sw || 0) + (act === 'hit' ? dt * R.speed : 0); // how long it's been fighting (each type swings in its own way)
    const swing = O.H.swing ? O.H.swing(O.sw, id) : t === 'sword' ? ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab'][Math.floor(O.sw / 0.9 + id) % 3] : t === 'brute' ? '2H_Melee_Attack_Chop' : t === 'archer' ? 'Throw' : '1H_Melee_Attack_Chop';
    O.H.play(act === 'dead' || hp <= 0 ? 'Death_A' : act === 'hit' ? swing : act === 'heal' ? 'Spellcast_Raise' : act === 'walk' ? (t === 'brute' || t === 'stone' ? 'Walking_C' : 'Running_A') : act === 'jump' ? 'Jump_Idle' : act === 'fly' ? 'Hit_A' : act === 'root' ? 'Hit_A' : 'Idle', { loop: hp > 0 }); // 2.137: chargers jump walls, gusts throw troops
    sgaTroopFx(O, t, act, hp, X, Y, Z, yaw, dt, R);
    O.H.speed?.(R.speed * (act === 'walk' ? .9 : .7)); O.H.update(dt);
    if (hp <= 0) { O.deadT = (O.deadT || 0) + dt; if (O.deadT > 2.5) O.H.root.visible = false; }
    if (t === 'boom' && hp <= 0 && !O.boomed) { O.boomed = true; O.deadT = 2.4; sgaBoomFx(X, Y, Z); } // 2.134: a boomcap goes up
    else if (hp > 0) O.boomed = false;
    sgaBar('u' + id, X, Y + ((SGA.types[t] || SGA.engines[t])?.bar || (t === 'brute' ? 1.5 : 1.25)), Z, hp / O.max, hp > 0 && hp < O.max, '#69db7c', .7); seen.add('bu' + id);
  }
  // the hero's bar
  if (f[4] !== 'wait') { sgaBar('hero', SGR.H.root.position.x, SGR.H.root.position.y + 1.6, SGR.H.root.position.z, f[3] / res.max, f[3] > 0, '#ffd43b', .9); seen.add('bhero'); }
  // structures being hit or hurt
  const shp = f[9]; if (shp) for (let i = 0; i < shp.length; i++) { const s = res.S[i]; if (!s || s.kind === 'wall' || s.kind === 'gate' ? !(shp[i] > 0 && shp[i] < s.max) : !(shp[i] > 0 && shp[i] < s.max)) continue; sgaBar('s' + i, s.x, hxHt(s.k, st) + (s.kind === 'hall' ? 3.4 : s.kind === 'tower' ? 3 : s.kind === 'wall' || s.kind === 'gate' ? 1.6 : 2.4), s.z, shp[i] / s.max, true, '#ff6b6b', s.kind === 'hall' ? 1.8 : 1.2); seen.add('bs' + i); }
  // guards
  for (const [gi, gx, gz, ghp] of f[6] || []) { const mx = res.S[gi]?.gmax || ghp; if (ghp > 0 && ghp < mx) { sgaBar('g' + gi, gx, hxHt(hxFromXZ(gx, gz), st) + 1.3, gz, ghp / mx, true, '#ff6b6b', .7); seen.add('bg' + gi); } }
  for (const [id, O] of Object.entries(SGR.us)) if (!seen.has('u' + id)) { O.H.root.visible = false; if (O.shadow) O.shadow.visible = false; }
  sgaBeams(f[10] || [], res, st);
  sgsZones(f[11] || [], f[12] || [], res, st);
  if (typeof sfx === 'function' && us.some(u => u[6] === 'hit' && u[5] > 0)) sfx('hit', { gap: 260 });
  for (const [k, b] of Object.entries(SGR.bars)) { b.visible = seen.has('b' + k); if (b.visible) b.quaternion.copy(cam.quaternion); }
}
// 2.139: spell rings on the ground (Mend circle, War banner, Ward, Frost, Sunburst) and ice on frozen towers
function sgsZones(list, fz, res, st) {
  SGR.zones = SGR.zones || []; SGR.ice = SGR.ice || {};
  const tm = performance.now() / 1000;
  for (let i = 0; i < Math.max(list.length, SGR.zones.length); i++) {
    let m = SGR.zones[i]; const z = list[i];
    if (!z) { if (m) m.visible = false; continue; }
    if (!m) { m = SGR.zones[i] = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; SGR.g.add(m); }
    const K = SGSP.kinds[z[0]], r = (z[3] || 1.2) * 2; m.visible = true; m.material.color.set(K?.col || '#fff'); m.material.opacity = .45 + .2 * Math.sin(tm * 4);
    m.scale.setScalar(z[0] === 'sun' ? 1.5 + (tm % 1) * 2 : r); m.position.set(z[1], hxHt(hxFromXZ(z[1], z[2]), st) + .18, z[2]);
  }
  const on = new Set(fz);
  for (const i of on) if (!SGR.ice[i]) { const s = res.S[i]; if (!s) continue; const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 2.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#a5d8ff', transparent: true, opacity: .35, depthWrite: false })); m.position.set(s.x, hxHt(s.k, st) + 1.3, s.z); SGR.g.add(m); SGR.ice[i] = m; }
  for (const [i, m] of Object.entries(SGR.ice)) m.visible = on.has(+i);
}
// 2.137: Sunlance beams, thicker and brighter as they ramp up
function sgaBeams(list, res, st) {
  SGR.beams = SGR.beams || [];
  for (let i = 0; i < Math.max(list.length, SGR.beams.length); i++) {
    let m = SGR.beams[i]; const b = list[i];
    if (!b) { if (m) m.visible = false; continue; }
    if (!m) { m = SGR.beams[i] = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: .85, depthWrite: false, depthTest: false })); m.renderOrder = 7; SGR.g.add(m); }
    const s = res.S[b[0]]; if (!s) { m.visible = false; continue; }
    const a = new THREE.Vector3(s.x, hxHt(s.k, st) + 2.45 * (1 + ((s.lv || 1) - 1) * .07), s.z), c = new THREE.Vector3(b[1], b[2] + .7, b[3]), len = a.distanceTo(c), k = b[4] || 1;
    m.visible = true; m.position.copy(a).lerp(c, .5); m.scale.set(.06 + .04 * k, len, .06 + .04 * k);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize());
    m.material.color.set(k > 3 ? '#fff9db' : k > 2 ? '#ffe066' : '#ffd43b'); m.material.opacity = .6 + .09 * k;
  }
}
function sgaBoomFx(x, y, z) {
  if (!SGR.g || !SGR.fx) return;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .6, 24), new THREE.MeshBasicMaterial({ color: '#ff922b', transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .1, z);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false })); ball.position.set(x, y + .5, z);
  for (const [m, dur, grow] of [[ring, 700, 3], [ball, 450, 1.6]]) { SGR.g.add(m); SGR.fx.push({ m, t0: performance.now(), dur, grow }); }
  if (typeof sfx === 'function') sfx('boom', { gap: 120 });
}
function sgaBar(k, x, y, z, frac, show, col, w) {
  let b = SGR.bars[k];
  if (!b) {
    b = SGR.bars[k] = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, .13), new THREE.MeshBasicMaterial({ color: '#1b1b1b', transparent: true, opacity: .75, depthTest: false, depthWrite: false }));
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(w - .04, .08), new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false }));
    bg.renderOrder = 998; fg.renderOrder = 999; fg.position.z = .001; b.add(bg, fg); b.userData = { fg, w: w - .04 }; SGR.g.add(b);
  }
  const fr = Math.max(0, Math.min(1, frac)), F = b.userData.fg; F.scale.x = Math.max(.001, fr); F.position.x = -(1 - fr) * b.userData.w / 2;
  if (col === '#69db7c' || col === '#ffd43b') F.material.color.set(fr < .35 ? '#ff6b6b' : col);
  b.position.set(x, y, z); b.visible = show;
}

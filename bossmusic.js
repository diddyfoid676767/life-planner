'use strict';
/* Boss-fight music (2.125): one real track per boss, looped quietly under the fight sounds.
   Tracks are CC0 / public domain from the FreePD collection; credits are in MUSIC_CREDITS and Settings → Sound.
   Plays only inside a fight, loads when the fight starts, follows Settings → Sound (on, volume, Fights, Boss music). */
const MUSIC_BY_BOSS = {
  'Snooze Golem': 'somnus', 'The Procrastinator': 'morrow', 'Doomscroll Kraken': 'leviathan', 'Couch Troll': 'grothmar',
  'Cram Wraith': 'wraith', 'Excuse Hydra': 'hydra', 'Fog of Distraction': 'veil', 'The Energy Drain': 'withering',
};
const MUSIC_CREDITS = [
  ['Somnus, the Snooze Golem', 'Strength of the Titans', 'Kevin MacLeod'],
  ['Morrow, The Procrastinator', 'Chronos', 'Alexander Nakarada'],
  ['The Doomscroll Kraken', 'The Abyss', 'Alexander Nakarada'],
  ['Grothmar, the Couch Troll', 'Ancient Rite', 'Kevin MacLeod'],
  ['The Cram Wraith', 'Nightmare', 'Alexander Nakarada'],
  ['The Excuse Hydra', 'The Enemy', 'Alexander Nakarada'],
  ['The Fog of Distraction', 'Mysterious Lights', 'Bryan Teoh'],
  ['The Energy Drain', 'Black Knight', 'Rafael Krux'],
];
const MUS = { cache: {}, cur: null, gain: .42 };
function musLoad(c, name) {
  return MUS.cache[name] || (MUS.cache[name] = fetch('music/' + name + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).catch(() => { delete MUS.cache[name]; return null; }));
}
function musVol() { const cfg = sndCfg(); return (!cfg.on || !cfg.vol || cfg.arena === false || cfg.music === false) ? 0 : MUS.gain; }
async function bossMusicStart(key) {
  try {
    bossMusicStop(true); const name = MUSIC_BY_BOSS[key], v = musVol(); if (!name || !v) return;
    const c = sndCtx(); if (!c || !SND.master) return; SND.master.gain.value = Math.pow(sndCfg().vol, 2.2) * .8;
    const cur = MUS.cur = { name, c, g: null, src: null, dead: false };
    const buf = await musLoad(c, name); if (!buf || cur.dead || MUS.cur !== cur) return;
    const g = c.createGain(), s = c.createBufferSource(); g.gain.value = 0; s.buffer = buf; s.loop = true; s.connect(g); g.connect(SND.master); s.start();
    g.gain.linearRampToValueAtTime(v, c.currentTime + 1.5); cur.g = g; cur.src = s; bossMusicLevel();
  } catch (e) { /* music is never worth breaking the fight for */ }
}
// quieter when paused, off when the player switches it off mid-fight
function bossMusicLevel() {
  const m = MUS.cur; if (!m || !m.g) return;
  try { const t = m.c.currentTime, v = musVol() * (typeof SO !== 'undefined' && SO?.paused ? .3 : 1); m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.linearRampToValueAtTime(v, t + .4); } catch (e) { }
}
function bossMusicStop(fast) {
  const m = MUS.cur; if (!m) return; MUS.cur = null; m.dead = true; if (!m.g) return;
  try { const t = m.c.currentTime, d = fast ? .2 : 2; m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.linearRampToValueAtTime(0, t + d); m.src.stop(t + d + .1); setTimeout(() => m.g.disconnect(), (d + .3) * 1000); } catch (e) { }
}
setInterval(() => { if (MUS.cur) bossMusicLevel(); }, 500);

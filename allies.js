'use strict';
/* 2.140 Troop stage T6: houses together (siege-troops plan, sections 4d and 7). Loaded after troops.js.
   - 🤝 Lend a hand (War room): your published character (stats, health, class; refreshed each day you open the house
     island) is offered to housemates as a reinforcement. It stays offered while you're active (14 days), until you take it back.
   - 🏯 Keep of Allies (house level 4, War tab): needed to bring allies. Its level sets how many come with one attack
     (1, 1, 2, 2, 3) and makes them a little tougher (SGA.ally.keep).
   - Before you attack (the army picker), pick up to that many housemates who lent a hand. In a war each one can go
     with one attack only (anyone's). On the practice island there's no limit.
   - In the siege an ally is dropped like a troop (the 🤝 card, track code y): their character fights as a second hero,
     with their own health, damage and class passives but no class skill. Runs carry them (ch.al, ch.alk), so replays
     are exact; only v6 runs have allies.
   Everything lives in b._sg (lh = who lent a hand), so the house document gets no new top-level keys. */

const AL_CFG = { actD: 14 };

// ---------- the Keep of Allies ----------
const AL_MAKE = {
  allies(col) {
    const g = new THREE.Group();
    const t = hxModel('building_tower_B', col); t.position.set(-.25, 0, -.1); t.scale.setScalar(.9); g.add(t);
    const h = hxModel('building_home_A', col); h.position.set(.45, 0, .25); h.scale.setScalar(.62); g.add(h);
    I2M.part(g, 'flag_' + col, col, .2, -.6, 0, 1.4);
    is3mesh(new THREE.BoxGeometry(.5, .06, .3), '#8f887b', .45, .03, -.45, g); // the steps where allies gather
    return g;
  },
};
const AL_LVX = {
  allies(g, lv, col) { // more allies wait outside each level, then a gold banner and a glowing crest
    const spots = [[.1, .65], [-.2, .7], [.4, .62], [-.5, .55]];
    for (let i = 0; i < Math.min(spots.length, lv - 1); i++) I2M.figure(g, i === 0 && lv >= 4 ? '#ffd43b' : I2_CSS[col] || '#adb5bd', spots[i][0], spots[i][1], 1.1, i === 0 && lv >= 4);
    if (lv >= 3) I2M.part(g, 'flag_' + col, col, -.65, .1, 0, 1.6);
    if (lv >= 5) { const c = is3mesh(new THREE.OctahedronGeometry(.12, 0), '#ffd43b', -.25, 1.75, -.1, g, true); c.scale.y = 1.5; }
  },
};
Object.assign(HH_LOOK, { allies: { make: AL_MAKE.allies, lvx: AL_LVX.allies } });
HI_ITEMS.push({ id: 'allies', u: 4, n: 'Keep of Allies', e: '🏯', l: 500, x: 500, t: 'week', tab: 'war', d: 'Bring housemates who lent a hand on your attacks: their own characters fight beside you', st: [['Allies an attack', lv => i2lv(SGA.ally.max, lv)], ['Ally strength', lv => `×${i2lv(SGA.ally.keep, lv)}`]] });

// the working Keep's level in a house document (0 = none)
const alKeepLv = d => typeof i2HLv === 'function' ? i2HLv('allies', d) : 0;
const alCap = d => { const lv = alKeepLv(d); return lv ? i2lv(SGA.ally.max, lv) : 0; };
const alKeepK = d => { const lv = alKeepLv(d); return lv ? i2lv(SGA.ally.keep, lv) : 1; };
// our own house's document (also while visiting an island to attack or practise)
const alHome = () => (typeof SG_VIS === 'object' && SG_VIS?.home ? SG_VIS.home.doc : HI.doc) || {};

// what's kept for an ally: the numbers the sim needs, and the look (so they look like themselves)
function alMine() {
  const A = sgRoundA(sgAttacker()), out = { n: HI.user, at: today(), p: sgMyPow(), A: { n: A.n, cls: A.cls, pw: A.pw, max: A.max, body: A.body, mind: A.mind, spd: A.spd, dr: A.dr, dodge: A.dodge, regen: A.regen, noRoot: A.noRoot } };
  try { const s = avatarSpec(); out.lk = JSON.parse(JSON.stringify({ hair: s.hair, hairCol: s.hairCol, kit: s.kit, kitC: s.kitC, look: s.look, no: s.no })); } catch (e) { }
  return out;
}
// who lent a hand (active in the last 14 days), not you
function alLenders(d = alHome()) {
  const from = addDays(today(), -AL_CFG.actD);
  return Object.entries(sgDoc(d).lh || {}).filter(([u, x]) => x && u !== HI.uid && x.at >= from && x.A).map(([u, x]) => ({ u, ...x })).sort((a, b) => (b.p || 0) - (a.p || 0));
}
// who has already gone with an attack in this war (anyone's): uid → who took them
function alUsed(W) {
  const out = {}; for (const [u, rs] of Object.entries(W?.runs || {})) for (const r of rs || []) for (const a of r.ch?.al || []) if (a?.u && !out[a.u]) out[a.u] = { by: u, n: r.n };
  return out;
}
// the allies you picked that can still come (in a war: not taken by someone else's attack)
function alPicked(W) {
  const cap = alCap(alHome()), L = alLenders(), used = W ? alUsed(W) : {};
  return (ui.sgAl || []).map(u => L.find(x => x.u === u)).filter(x => x && !(used[x.u] && used[x.u].by !== HI.uid)).slice(0, cap);
}
// what a run carries: ch.al (who, their numbers and look) and ch.alk (the Keep's strength)
function alForRun(W) {
  const P = alPicked(W); if (!P.length) return null;
  return { al: P.map(x => ({ u: x.u, n: x.n, A: x.A, ...(x.lk ? { lk: x.lk } : {}) })), alk: alKeepK(alHome()) };
}

// ---------- the War room card ----------
function alWarHtml(d) {
  const me = HI.uid, mine = !!sgDoc(d).lh?.[me], L = alLenders(d), cap = alCap(d), lv = alKeepLv(d);
  const keep = lv ? `🏯 Keep of Allies level ${lv}: up to <b>${cap}</b> ${cap === 1 ? 'ally' : 'allies'} an attack.` : `🏯 Build a <b>Keep of Allies</b> (house level 4) to bring allies on attacks.`;
  return `<div class="sgcard"><h4>🤝 Lend a hand</h4><p class="small-text">Offer your character to your housemates: when they attack, they can bring you along as a second hero. You fight with your own stats, health and class (no class skill). In a war you can go with one attack.</p>
    <p class="small-text">${L.length ? `Lending a hand: ${L.map(x => `${esc(x.n)} <span class="muted">(${esc(x.A?.cls ? (CD_CLASSES.find(c => c.id === x.A.cls)?.n || x.A.cls) : 'no class')}, power ${x.p || 0})</span>`).join(', ')}` : 'Nobody else is lending a hand yet.'} ${keep}</p>
    <button class="btn small ${mine ? '' : 'primary'}" data-al="lend">${mine ? '✔ Lending a hand (stop)' : '🤝 Lend a hand'}</button></div>`;
}

// ---------- picking allies (under the army picker) ----------
function alPickHtml() {
  if (!HI.uid || !hsState().id) return '';
  const home = alHome(), cap = alCap(home), L = alLenders(home), march = SG_VIS?.why === 'march', W = march ? sgDoc(home).war : null, used = W ? alUsed(W) : {};
  const sel = new Set(alPicked(W).map(x => x.u));
  if (!cap) return `<div class="al-pick muted small-text">🤝 Build a Keep of Allies on the house island (house level 4) to bring housemates who lent a hand.</div>`;
  if (!L.length) return `<div class="al-pick muted small-text">🤝 Nobody has lent a hand yet. Housemates offer their character in the War room (🤝 Lend a hand).</div>`;
  const row = x => { const on = sel.has(x.u), took = used[x.u] && used[x.u].by !== HI.uid, cls = CD_CLASSES.find(c => c.id === x.A?.cls);
    return `<button class="al-row ${on ? 'on' : ''}" data-al="pick" data-u="${esc(x.u)}" ${took || (!on && sel.size >= cap) ? 'disabled' : ''} title="${esc(took ? `Already went with ${used[x.u].n}'s attack in this war` : `${x.A?.max || 0} health, power ${x.p || 0}`)}"><b>${on ? '✔' : '🤝'}</b><span>${esc(x.n)}<small>${esc(cls ? `${cls.e} ${cls.n}` : 'No class')} · power ${x.p || 0}${took ? ` · went with ${esc(used[x.u].n)}` : ''}</small></span></button>`; };
  return `<div class="al-pick"><div class="ftlbl">🤝 Allies <span class="muted">(${sel.size}/${cap}${march ? ', each one can go with one attack this war' : ''})</span></div><div class="al-rows">${L.map(row).join('')}</div></div>`;
}

// ---------- drawing an ally in the siege: their own character, with a green ring ----------
function alMake(x) {
  if (!heroReady()) return null;
  const cls = x?.A?.cls || '', spec = x?.lk ? { ...avatarSpec(), ...x.lk } : avatarSpec();
  const h = heroMake({ outfit: heroOutfitOf(cls), cls: cls ? CD_CLASSES.find(c => c.id === cls)?.col : undefined, scale: .56, spec });
  if (h) { const r = is3mesh(new THREE.TorusGeometry(.55, .04, 4, 20), '#69db7c', 0, .05, 0, h.root, true); r.rotation.x = Math.PI / 2; }
  return h;
}

// ---------- clicks ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-al]'); if (!el) return;
  const a = el.dataset.al;
  if (a === 'pick') {
    const u = el.dataset.u, cur = new Set((ui.sgAl || []).filter(x => alLenders().some(l => l.u === x)));
    if (cur.has(u)) cur.delete(u); else if (cur.size < alCap(alHome())) cur.add(u);
    ui.sgAl = [...cur]; render(); return;
  }
  if (a === 'lend') {
    if (typeof SG_VIS === 'object' && SG_VIS) return;
    const x = alMine();
    const ok = await hiWrite(d => { const g = sgG(d); g.lh = g.lh || {}; if (g.lh[HI.uid]) delete g.lh[HI.uid]; else g.lh[HI.uid] = x; });
    if (ok && sgDoc(HI.doc).lh?.[HI.uid]) toast('🤝 Lending a hand', 'Housemates can now bring your character on their attacks.');
    render();
  }
});

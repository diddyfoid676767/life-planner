// ---------- 2.151: collectible cards ----------
/* One card look for everything you can collect: spells, moves, gear, looks, and later troops, bosses,
   achievements and packs (cards-update/plan.md, stages B-F). Every card is plain DOM and CSS: a frame
   in its rarity colour, a big emoji (or a small picture), its name, up to three stats and a footer for
   a price or a button. No canvas, no per-card scripts. Shimmer only plays on hover, or on the first
   owned legendary in a grid, and "Reduce card effects" in Settings (or Low graphics) turns it all off.

   ccCard(o): o.e emoji or o.art html · o.n name · o.r rarity (common|uncommon|rare|epic|legendary, Fortnite-style since 2.156)
     o.kind small label on top (e.g. '🧠 Spell') · o.kc kind colour · o.stats [[icon, value, title]]
     o.foot footer html · o.own / o.sil (an unowned silhouette) / o.lock (hidden: shows ???)
     o.attrs extra attributes for the outer element (data-*, title) · o.artAttrs the same for the picture
     o.cls extra classes · o.tag a small corner badge (e.g. 'Equipped') · o.sub a line under the name
   The collection book (ccBook) shows every set in CC_BOOK; later stages add theirs with ccBookAdd. */
const CC_RAR = { common: ['Common', '#868e96'], uncommon: ['Uncommon', '#5cb82e'], rare: ['Rare', '#1c7ed6'], epic: ['Epic', '#ae3ec9'], legendary: ['Legendary', '#f59f00'] };
const CC_RAR_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const ccRar = r => CC_RAR[r] ? r : 'common';

function ccCard(o) {
  const r = ccRar(o.r), R = CC_RAR[r], hide = o.lock;
  const art = hide ? '<span class="cc-e">❔</span>' : o.art ? `<span class="cc-pic">${o.art}</span>` : `<span class="cc-e">${o.e || '❔'}</span>`;
  const stats = (o.stats || []).filter(Boolean).slice(0, 3);
  return `<div class="cc r-${r} ${o.own ? 'own' : ''} ${o.sil ? 'sil' : ''} ${hide ? 'lock' : ''} ${o.cls || ''}" style="--rc:${R[1]}${o.kc ? `;--kc:${o.kc}` : ''}" ${o.attrs || ''}>
    <div class="cc-top"><span class="cc-gem" title="${R[0]}"></span><small>${o.kind || ''}</small>${o.tag ? `<em class="cc-tag">${o.tag}</em>` : ''}</div>
    <div class="cc-art" ${o.artAttrs || ''}>${art}</div>
    <b class="cc-n">${hide ? '???' : esc(o.n || '')}</b>
    <small class="cc-r">${R[0]}${o.sub ? ` · ${o.sub}` : ''}</small>
    ${stats.length && !hide ? `<div class="cc-st">${stats.map(([i, v, t]) => `<span title="${esc(t || '')}"><i>${i}</i>${v}</span>`).join('')}</div>` : ''}
    ${o.foot ? `<div class="cc-ft">${o.foot}</div>` : ''}</div>`;
}
// a price chip for a footer: { l, e } in Lumen and Ember
const ccPrice = (p, can = true) => p ? `<span class="cc-price ${can ? '' : 'short'}">${p.l ? `<span class="cd-l">${LUMEN} ${p.l.toLocaleString()}</span>` : ''}${p.e ? `<span class="cd-e">${EMBER} ${p.e.toLocaleString()}</span>` : ''}</span>` : '';

// ---------- what each kind of thing looks like as a card ----------
// a spell or move (from the shop, the book or your collection)
function ccSkill(s, { own, sil, lock, foot, tag, attrs } = {}) {
  const hit = typeof hfxHit === 'function' ? hfxHit(s) : 0;
  return ccCard({
    e: s.e, n: s.n, r: s.r, own, sil, lock, foot, tag, kind: s.k === 'spell' ? '🧠 Spell' : '💪 Move', kc: s.k === 'spell' ? '#748ffc' : '#ff922b',
    sub: CD_STAT[s.st]?.[1] || '',
    stats: [hit ? ['💥', hit, 'Hits for about this with your stats'] : s.fx && HFX_FX[s.fx] ? [HFX_FX[s.fx][0], HFX_FX[s.fx][1], ''] : null,
      ['⏳', s.cd ? s.cd : '∞', s.cd ? `Cooldown: ${s.cd} round${s.cd === 1 ? '' : 's'}` : 'No cooldown'],
      s.hits ? ['✖️', s.hits, `${s.hits} hits`] : s.stun ? ['💫', Math.round(s.stun * 100) + '%', 'Stun chance'] : s.dot ? ['🔥', 3, 'Burns for 3 rounds'] : s.heal ? ['💚', s.heal + '%', 'Heals'] : null],
    attrs: `${lock ? '' : `data-tip="sk" data-tid="${s.id}"`} ${attrs || ''}`,
  });
}
// a look (hat, hair, kit, pet...), with its shop picture
function ccLookArt(c, size = 64) {
  if (c.cat === 'hair' && typeof hairIcon === 'function' && hairIcon(c.id)) return hairIcon(c.id, size);
  if (typeof itemIcon === 'function' && itemIcon(c.id)) return itemIcon(c.id, size);
  if (c.cat === 'bg') return `<i class="cc-bg" style="background:${(typeof BG_CSS === 'object' && BG_CSS[c.id]) || 'var(--panel2)'}"></i>`;
  if (c.e) return '';
  if (c.cat === 'hairCol') return `<i class="cc-dot" style="background:${c.c || '#888'}"></i>`;
  if (c.cat === 'kit' || c.cat === 'shoes') return `<i class="cc-dot" style="background:${c.c || '#5c7cfa'}"></i>`;
  return '';
}
const CC_LOOK_E = { hair: '💇', hairCol: '🎨', face: '😀', hat: '🎩', kit: '👕', shoes: '👟', extra: '✨', pet: '🐾', bg: '🌄', eyes: '🕶️' };
function ccLook(c, { own, sil, foot, tag, attrs, artAttrs, cls } = {}) {
  const art = sil ? '' : ccLookArt(c);
  const cat = (typeof PF_CATS === 'object' && PF_CATS.find(x => x[0] === c.cat)?.[1].replace(/^\S+ /, '')) || c.cat;
  return ccCard({ e: c.e || CC_LOOK_E[c.cat] || '✨', art, n: c.name, r: c.rar, own, sil, foot, tag, kind: '🪞 Look', kc: '#20c997', sub: esc(cat), attrs, artAttrs, cls });
}

// ---------- the collection book ----------
/* Each set: { id, n, e, items() -> [{ key, r, own, html(own) }] }. Owned cards are lit, the rest are
   silhouettes; the header counts how many you have of each rarity. */
const CC_BOOK = [];
const ccBookAdd = set => { const i = CC_BOOK.findIndex(s => s.id === set.id); if (i >= 0) CC_BOOK[i] = set; else CC_BOOK.push(set); };
// the book remembers gear you have ever held, so scrapping a piece doesn't take it out again
const ccSeen = () => { const c = cdState(); c.book = c.book || {}; c.book.g = c.book.g || {}; return c.book; };
const ccGearKey = p => (typeof ftGearBase === 'function' && ftGearBase(p) || p.n) + '|' + (p.r || 'common');
function ccNoteGear(p) { if (p && typeof cdState === 'function') ccSeen().g[ccGearKey(p)] = 1; }
function ccNoteAllGear() { try { const g = ccSeen().g; for (const p of ftState().gear) g[ccGearKey(p)] = 1; } catch (e) { } }

ccBookAdd({ id: 'spell', n: 'Spells', e: '🧠', items: () => ccBookSkills('spell') });
ccBookAdd({ id: 'move', n: 'Moves', e: '💪', items: () => ccBookSkills('move') });
function ccBookSkills(k) {
  const st = ftState(), lv = solisLevel().n;
  return FT_SKILLS.filter(s => s.k === k).sort((a, b) => CC_RAR_ORDER.indexOf(ccRar(a.r)) - CC_RAR_ORDER.indexOf(ccRar(b.r)) || ftSkillLv(a) - ftSkillLv(b)).map(s => {
    const own = st.own.includes(s.id), lock = !own && lv < ftSkillLv(s);
    return { key: s.id, r: ccRar(s.r), own, html: () => ccSkill(s, { own, sil: !own, lock, foot: own ? '<span class="cc-got">✓ Collected</span>' : lock ? `<span class="cc-how">🔒 Level ${ftSkillLv(s)}</span>` : `<span class="cc-how">🛒 Shop · ${s.k === 'spell' ? LUMEN : EMBER} ${s.c}</span>`, attrs: own || lock ? '' : 'data-cc="shop"' }) };
  });
}
const CC_BUFF = { hp: ['❤️', 'Health'], sp: ['🧠', 'Spells'], mv: ['💪', 'Moves'], cr: ['🎯', 'Crit'], dr: ['🛡️', 'Armour'], dg: ['💨', 'Dodge'], rg: ['💚', 'Regen'], wk: ['⭐', 'Weak spot'] };
ccBookAdd({ id: 'gear', n: 'Gear', e: '🛡️', items: () => {
  ccNoteAllGear(); const seen = ccSeen().g, out = [];
  for (const r of CC_RAR_ORDER) for (const [slot, n, se] of FT_GEAR_SLOTS) for (const [base, e, buffs] of FT_GEAR[slot]) {
    const key = base + '|' + r, own = !!seen[key], R = ftRar(r), set = FT_SETS.find(S => S.pcs.includes(base));
    out.push({ key, r, own, html: () => ccCard({ e, n: `${r === 'common' ? '' : R[1] + ' '}${base}`, r, own, sil: !own, kind: `${se} ${n}`, kc: '#94d82d',
      stats: buffs.map(k => [...(CC_BUFF[k] || ['⭐', k]), FT_BUFF[k][1]]),
      foot: own ? `<span class="cc-got">✓ Collected${set ? ' · ' + set.e : ''}</span>` : `<span class="cc-how">⚔️ Drops from fights${r === 'common' ? '' : ` · wear at Lv ${FT_GEAR_LV[r]}`}</span>` }) });
  }
  return out;
} });
ccBookAdd({ id: 'looks', n: 'Looks', e: '🪞', items: () => {
  const gone = typeof heroGone === 'function' ? heroGone : () => false;
  return COSMETICS.filter(c => c.cat !== 'skin' && !/_none$/.test(c.id) && !gone(c.id) && (!c.req?.badge || ownsCos(c.id)))
    .sort((a, b) => CC_RAR_ORDER.indexOf(ccRar(a.rar)) - CC_RAR_ORDER.indexOf(ccRar(b.rar)))
    .map(c => { const own = ownsCos(c.id); return { key: c.id, r: ccRar(c.rar), own, html: () => ccLook(c, { own, sil: !own, foot: own ? '<span class="cc-got">✓ Collected</span>' : c.price ? `<span class="cc-how">🛒 ${cosPrice(c)}</span>` : '', attrs: own ? '' : `data-cc="look" data-id="${c.id}"` }) }; });
} });

function ccBook() {
  const tab = CC_BOOK.find(s => s.id === ui.ccTab) || CC_BOOK[0];
  const tabs = CC_BOOK.map(s => { const it = s.items(), n = it.filter(x => x.own).length; return `<button type="button" class="${s === tab ? 'on' : ''}" data-cc="tab" data-v="${s.id}">${s.e} ${s.n} <small>${n}/${it.length}</small></button>`; }).join('');
  const items = tab.items(), only = ui.ccOwned;
  const byR = CC_RAR_ORDER.map(r => { const all = items.filter(x => x.r === r); return all.length ? `<span class="ccb-r" style="--rc:${CC_RAR[r][1]}"><i></i>${CC_RAR[r][0]} <b>${all.filter(x => x.own).length} of ${all.length}</b></span>` : ''; }).join('');
  const shown = only ? items.filter(x => x.own) : items, got = items.filter(x => x.own).length;
  return `<div class="ccbook">
    <div class="pfcats hcats ccb-tabs">${tabs}</div>
    <div class="ccb-h"><b>${got} of ${items.length}</b><span class="ccb-bar"><i style="width:${items.length ? Math.round(got / items.length * 100) : 0}%"></i></span>${byR}
      <label class="hnote htoggle"><input type="checkbox" data-cc="owned" ${only ? 'checked' : ''}> Only what I have</label></div>
    <div class="ccgrid">${shown.map(x => x.html()).join('') || '<p class="hnote">Nothing here yet.</p>'}</div>
    <p class="hnote">Lit cards are yours; dark ones are still out there. Spells, moves and looks come from the Shop (looks and gear also from packs), and gear drops from fights.</p></div>`;
}
const ccBookCount = () => { let n = 0, t = 0; for (const s of CC_BOOK) { const it = s.items(); t += it.length; n += it.filter(x => x.own).length; } return [n, t]; };

// clicks: book tabs, the owned filter, and jumping to where a missing card comes from
document.addEventListener('click', e => {
  const el = e.target.closest('[data-cc]'); if (!el || el.tagName === 'INPUT' || e.target.closest('button:not([data-cc])')) return;
  const v = el.dataset;
  if (v.cc === 'tab') { ui.ccTab = v.v; render(); }
  else if (v.cc === 'shop') { if (typeof shopOpen === 'function') shopOpen(ui.ccTab === 'move' ? 'move' : 'spell'); } // 2.155: the Shop page
  else if (v.cc === 'look') { const c = cos(v.id); if (c) { ui.pfCat = cosInShop(c.id) ? 'shop' : c.cat; ui.pfTry = c.id; hallGo('looks'); } }
});
document.addEventListener('change', e => { const el = e.target; if (el.dataset?.cc === 'owned') { ui.ccOwned = el.checked; render(); } else if (el.dataset?.cc === 'calm') { D.settings.ccCalm = el.checked; save(); ccApplyCalm(); } });
// Reduce card effects: no shimmer, glow pulses or hover lifts on any card (Low graphics does the same)
function ccApplyCalm() { if (typeof D === 'object' && D?.settings) document.body.classList.toggle('cc-calm', !!(D.settings.ccCalm || D.settings.lowQuality)); }
const ccCalmPick = () => `<label class="row"><input type="checkbox" data-cc="calm" ${D.settings.ccCalm ? 'checked' : ''}> Reduce card effects (no shimmer or glow, lighter on slow computers)</label>`;
// gear from any fight or reward goes in the book as soon as it drops
if (typeof ftRollGear === 'function') { const roll0 = ftRollGear; ftRollGear = function (...a) { const p = roll0.apply(this, a); ccNoteGear(p); return p; }; }

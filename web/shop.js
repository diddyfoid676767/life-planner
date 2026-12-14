'use strict';
/* 2.155: the Shop. One full-screen page (the Market stall opens it, key 6, the Menu ring, Ctrl+K) where
   everything you can buy lives together, as cards:
     📦 Packs (looks and gear, opened one card at a time), ⭐ This week's deals, 🧠 Spells, 💪 Moves,
     🪞 Looks (every look by type), 🛡️ Gear (packs and forging), 🏝️ Island (looks, building, decorations)
     and 📖 the Collection book.
   Before this, spells and moves were folded away in the Hall, the deals sat under Hall > Looks and the
   Market only had buttons leading to those. Trying a look on still happens in the Hall (it needs your
   3D knight), and island previews happen on the island, so those buttons lead there.
   Pack opening is cards-update stage B: pay, the pack shakes (longer and louder for a better best card),
   bursts, and the cards lie face down; click each to flip it (rare and up glow through the back).
   Everything is DOM and CSS. "Reduce card effects" (or Low graphics) skips the shake and the flips. */

const SHOP_TABS = [['packs', '📦', 'Packs'], ['deals', '⭐', 'This week'], ['spell', '🧠', 'Spells'], ['move', '💪', 'Moves'], ['looks', '🪞', 'Looks'], ['gear', '🛡️', 'Gear'], ['island', '🏝️', 'Island'], ['book', '📖', 'Collection']];
// packs: n cards, a price you can pay in either currency (or both at once)
const SHOP_PACKS = {
  look: { e: '🪞', n: 'Look pack', d: '3 random looks for your knight: hats, hair, kits, extras, pets and more. The third card is always rare or better.', cards: 3, pay: [{ l: 200 }, { e: 200 }], col: '#20c997' },
  gear: { e: '🛡️', n: 'Gear pack', d: '2 random gear pieces at the same odds as fight drops. Still only one legendary a term.', cards: 2, pay: [{ l: 150, e: 150 }], col: '#94d82d' },
};
const SHOP_ODDS = [['common', .62], ['rare', .28], ['epic', .09], ['legendary', .01]];
const SHOP_DUP = .4; // a look you already have gives this share of its price back

function shopOpen(tab) {
  if (tab && SHOP_TABS.some(t => t[0] === tab)) ui.shopTab = tab;
  if (typeof shellRing === 'function') shellRing(false);
  Object.assign(ui, { bw: null, isPanel: null, hxSel: null });
  const same = view === 'shop'; view = 'shop'; window.scrollTo(0, 0); render();
  if (!same && typeof sfx === 'function') try { sfx('open'); } catch (e) { }
}

// ---------- the page ----------
function viewShop() {
  const tab = SHOP_TABS.find(t => t[0] === ui.shopTab) ? ui.shopTab : 'packs', w = cdWallet();
  let body = '';
  try { body = SHOP_BODY[tab](); } catch (e) { console.error(e); if (typeof lpReportError === 'function') lpReportError('shop ' + tab + ': ' + (e && e.message), e); body = '<p class="hnote">This part of the shop hit a problem. The other tabs still work.</p>'; }
  const days = 7 - ((new Date(today() + 'T12:00').getDay() + 6) % 7);
  return `<div class="hall room room-shop shop" style="--rmc:#51cf66">
    <header class="hall-top">
      <div class="rm-tt"><span class="rm-ic">🛒</span><div><b>Shop</b><small>Packs, spells, moves, looks, gear and island things</small></div></div>
      <div class="hall-todo"><button type="button" class="hall-chip" data-shop="tab" data-v="deals">⭐ New deals ${days === 1 ? 'tomorrow' : `in ${days} days`}</button></div>
      <span class="hsp"></span>
      <span class="ychip big cd-l" title="Lumen, from study">${LUMEN} <b>${w.lumen.toLocaleString()}</b></span><span class="ychip big cd-e" title="Ember, from training">${EMBER} <b>${w.ember.toLocaleString()}</b></span>
      <button type="button" class="ychip big" data-act="goto" data-v="settings" title="Settings">⚙</button><button type="button" class="ychip big hall-x" data-shell="home" title="Back to your island (Esc)" aria-label="Close">✕</button>
    </header>
    <nav class="shop-tabs" role="tablist">${SHOP_TABS.map(([id, e, n]) => `<button type="button" role="tab" data-shop="tab" data-v="${id}" class="${id === tab ? 'on' : ''}" aria-selected="${id === tab}"><i>${e}</i>${n}</button>`).join('')}</nav>
    <div class="shop-b" data-ks="shop-${tab}">${body}</div>
  </div>`;
}
const shopNote = t => `<p class="hnote">${t}</p>`;
const shopHead = (t, sub) => `<div class="shop-h"><h3>${t}</h3>${sub ? `<span class="hnote">${sub}</span>` : ''}</div>`;

const SHOP_BODY = {
  packs: () => `${shopHead('📦 Packs', 'Open a pack and flip the cards one at a time')}
    <div class="shop-packs">${Object.entries(SHOP_PACKS).map(([id, P]) => shopPackCard(id, P)).join('')}</div>
    <p class="hnote">Odds for each card: ${SHOP_ODDS.map(([r, x]) => `${r} ${Math.round(x * 100)}%`).join(", ")}. A look you already have gives ${Math.round(SHOP_DUP * 100)}% of its price back. You've opened ${shopSt().n || 0} pack${shopSt().n === 1 ? '' : 's'} so far.</p>`,
  deals: () => `${shopHead('⭐ This week\'s deals', '30% off, new looks every Monday')}${pfShop(myAv())}`,
  spell: () => `${shopHead('🧠 Spells', `Bought with ${LUMEN} Lumen · used with your Mind stats`)}${ftShopHtml('spell')}${shopBuildBtn()}`,
  move: () => `${shopHead('💪 Moves', `Bought with ${EMBER} Ember · used with your Body stats`)}${ftShopHtml('move')}${shopBuildBtn()}`,
  looks: shopLooks,
  gear: shopGear,
  island: shopIsland,
  book: () => `${shopHead('📖 Collection', 'Everything you can collect')}${ccBook()}`,
};
const shopBuildBtn = () => `<p class="hnote">Every spell and move is picked and bought here (there are too few to put in packs). New ones go straight into an empty slot. <button type="button" class="ylink" data-shop="hall" data-v="skills">Change your build in the Hall ›</button></p>`;

function shopPackCard(id, P) {
  const w = cdWallet();
  const btns = P.pay.map((p, i) => { const can = w.lumen >= (p.l || 0) && w.ember >= (p.e || 0); return `<button type="button" class="btn ${can ? 'primary' : ''}" data-shop="open" data-v="${id}" data-i="${i}" ${can ? '' : 'disabled title="Not enough yet"'}>Open · ${ccPrice(p, can)}</button>`; }).join('');
  const extra = id === 'gear' ? (() => { const g = ftState().gear.length; return g >= 36 ? `<small class="shop-warn">Your bag has ${g} of 40. When it's full, the oldest piece you aren't wearing makes room.</small>` : ''; })() : '';
  return `<div class="shop-pack" style="--pc:${P.col}"><div class="shop-pk-art"><span class="shop-pk"><i>${P.e}</i><b>${P.cards}</b></span></div>
    <div class="shop-pk-i"><b>${P.n}</b><span class="hnote">${P.d}</span>${extra}<div class="shop-pk-btns">${btns}</div></div></div>`;
}

function shopLooks() {
  const cats = PF_CATS.filter(([k]) => k !== 'look' && k !== 'shop' && k !== 'skin'), cat = cats.find(c => c[0] === ui.shopCat)?.[0] || cats[0][0];
  const w = cdWallet(), av = myAv(), gone = typeof heroGone === 'function' ? heroGone : () => false;
  const items = COSMETICS.filter(c => c.cat === cat && !gone(c.id) && !/_none$/.test(c.id)).sort((a, b) => CC_RAR_ORDER.indexOf(ccRar(a.rar)) - CC_RAR_ORDER.indexOf(ccRar(b.rar)) || (a.price?.l || a.price?.e || 0) - (b.price?.l || b.price?.e || 0));
  const own = items.filter(c => ownsCos(c.id)).length;
  const cards = items.map(c => {
    const has = ownsCos(c.id), on = av[c.cat] === c.id, p = cosCost(c), can = p && p.l <= w.lumen && p.e <= w.ember, r = cosReq(c);
    const foot = has ? (on ? '<span class="cc-got">✓ Wearing</span>' : `<button class="btn small" data-act="wearCos" data-id="${c.id}">Wear</button>`)
      : p ? `${ccPrice(p, can)}<button class="btn small ${can ? 'primary' : ''}" data-act="buyCos" data-id="${c.id}" ${can ? '' : 'disabled title="Not enough yet"'}>Buy</button>`
      : r ? `<span class="cc-how">🔒 ${esc(r.label)}</span>` : '';
    return ccLook(c, { own: has, foot, tag: on ? 'Wearing' : cosInShop(c.id) && !has ? '-30%' : '', artAttrs: `data-shop="try" data-id="${c.id}" title="Try it on in the Hall" role="button" tabindex="0"`, cls: 'pick' });
  }).join('');
  return `${shopHead('🪞 Looks', `${own} of ${items.length} ${esc(PF_CATS.find(c => c[0] === cat)[1].replace(/^\S+ /, '').toLowerCase())} unlocked`)}
    <div class="pfcats hcats">${cats.map(([k, l]) => `<button type="button" class="${k === cat ? 'on' : ''}" data-shop="cat" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="ccgrid ccshop">${cards}</div>
    <p class="hnote">Pick any look here, or try your luck with a Look pack (cheaper per look, but random). Click a card's picture to try it on your knight in the Hall first. <button type="button" class="ylink" data-shop="hall" data-v="looks">Open Look like me and your wardrobe ›</button></p>`;
}

// 2.155 (Eli): gear can also be picked exactly, for more than a pack costs per piece
const SHOP_GEAR_COST = { common: 150, rare: 400, epic: 1000, legendary: 2500 }; // this much Lumen AND this much Ember
function shopGear() {
  const st = ftState(), worn = Object.keys(st.wear).length, w = cdWallet(), lv = solisLevel(w).n;
  const r = CC_RAR_ORDER.includes(ui.shopGr) ? ui.shopGr : 'common', ri = CC_RAR_ORDER.indexOf(r), R = FT_RAR[ri], c = SHOP_GEAR_COST[r], can = w.lumen >= c && w.ember >= c;
  const legGone = r === 'legendary' && st.leg[cdTerm()], need = FT_GEAR_LV[r];
  const cards = FT_GEAR_SLOTS.flatMap(([slot, sn, se]) => FT_GEAR[slot].map(([base, e, buffs], ti) => {
    const foot = legGone ? `<span class="cc-how" title="One legendary per term">Taken this term</span>` : lv < need ? `<span class="cc-how">🔒 Level ${need}</span>`
      : `${ccPrice({ l: c, e: c }, can)}<button class="btn small ${can ? 'primary' : ''}" data-shop="gear" data-v="${slot}" data-i="${ti}" ${can ? '' : 'disabled title="Not enough yet"'}>Buy</button>`;
    return ccCard({ e, n: `${ri ? R[1] + ' ' : ''}${base}`, r, kind: `${se} ${sn}`, kc: '#94d82d', lock: false,
      stats: buffs.map((k, i) => [(CC_BUFF[k] || ['⭐'])[0], FT_BUFF[k][2](k === 'hp' || k === 'rg' ? Math.max(1, Math.round(FT_BUFF[k][0] * R[2] * (i ? .5 : 1))) : Math.round(FT_BUFF[k][0] * R[2] * (i ? .5 : 1) * 100) / 100), FT_BUFF[k][1]]), foot });
  })).join('');
  return `${shopHead('🛡️ Gear', 'Gear also drops from boss fights, spars, duels and raids')}
    <div class="shop-packs">${shopPackCard('gear', SHOP_PACKS.gear)}</div>
    ${shopHead('🎯 Pick a piece', `Choose exactly what you want. Dearer than a pack, but no luck needed. Buffs can land up to 15% either side.`)}
    <div class="pfcats hcats">${CC_RAR_ORDER.map(k => `<button type="button" class="${k === r ? 'on' : ''}" data-shop="gr" data-v="${k}" style="--rc:${CC_RAR[k][1]}">${CC_RAR[k][0]} · ${LUMEN}${SHOP_GEAR_COST[k].toLocaleString()} + ${EMBER}${SHOP_GEAR_COST[k].toLocaleString()}</button>`).join('')}</div>
    <div class="ccgrid ccshop">${cards}</div>
    <div class="shop-row"><div><b>🔨 Forge</b><span class="hnote">Make a piece up to +10 stronger, 10% a step. You have ${st.gear.length} piece${st.gear.length === 1 ? '' : 's'} and wear ${worn}.</span></div><button type="button" class="btn" data-shop="hall" data-v="gear">Forge and wear gear ›</button></div>`;
}
function shopBuyGear(slot, ti) {
  const st = ftState(), r = CC_RAR_ORDER.includes(ui.shopGr) ? ui.shopGr : 'common', ri = CC_RAR_ORDER.indexOf(r), c = SHOP_GEAR_COST[r], w = cdWallet(), tpl = FT_GEAR[slot]?.[ti];
  if (!tpl || w.lumen < c || w.ember < c || solisLevel(w).n < FT_GEAR_LV[r] || (r === 'legendary' && st.leg[cdTerm()])) return;
  const n = `${ri ? FT_RAR[ri][1] + ' ' : ''}${tpl[0]}`;
  if (!confirm(`Buy ${n} for ${c} Lumen and ${c} Ember?${st.gear.length >= 40 ? ' Your bag is full, so the oldest piece you aren\'t wearing makes room.' : ''}`)) return;
  ftTake(c, c); const p = ftMakeGear(slot, ti, ri); if (typeof ccNoteGear === 'function') ccNoteGear(p);
  save(); render(); if (typeof sfx === 'function') try { sfx('coin'); } catch (e) { }
  toast(`${p.e} ${p.n} is yours`, `${ftBuffText(p.b)}. Wear it from the Hall, or the Wear button in your bag.`);
}

function shopIsland() {
  const st = hxState(), own = st.themes || [], cur = HX_THEMES[st.theme] ? st.theme : 'natural';
  const looks = Object.entries(HX_THEMES).filter(([id]) => id !== 'natural').map(([id, t]) => {
    const has = own.includes(id), on = id === cur, can = hxCan(t.l, t.x);
    const foot = on ? '<span class="cc-got">✓ In use</span>' : has ? `<button class="btn small" data-sky="theme" data-v="${id}">Use</button>`
      : `${ccPrice({ l: t.l, e: t.x }, can)}<button class="btn small ${can ? 'primary' : ''}" data-sky="theme" data-v="${id}" ${can ? '' : 'disabled title="Not enough yet"'}>Buy</button>`;
    return ccCard({ e: t.e, n: t.n, r: t.l + t.x >= 1500 ? 'epic' : t.l + t.x >= 700 ? 'rare' : 'common', own: has, kind: '🏝️ Island look', kc: '#51cf66', foot, tag: on ? 'In use' : '' });
  }).join('');
  return `${shopHead('🏝️ Island', 'Buildings, decorations and looks for your island')}
    <div class="shop-row"><div><b>🏗️ Buildings</b><span class="hnote">Farms, mines, defences and perk buildings, placed on your island.</span></div><button type="button" class="btn primary" data-shop="isle" data-v="build">Build on your island ›</button></div>
    <div class="shop-row"><div><b>🌱 Decorations</b><span class="hnote">Plants, fences, statues and more. Preview them on your island for free and only pay when you keep them.</span></div><button type="button" class="btn" data-shop="isle" data-v="deco">Preview decorations ›</button></div>
    ${shopHead('🎨 Island looks', 'Recolour the grass and trees. Switching back is free.')}
    <div class="ccgrid ccshop">${looks}</div>
    <p class="hnote"><button type="button" class="ylink" data-shop="isle" data-v="looks">Preview a look on your island first ›</button></p>`;
}

// ---------- packs ----------
const shopSt = () => { const c = cdState(); c.packs = c.packs || { n: 0 }; return c.packs; };
function shopRollR(minR = 0) { const x = Math.random(); let acc = 0, i = 0; for (; i < SHOP_ODDS.length - 1; i++) { acc += SHOP_ODDS[i][1]; if (x < acc) break; } return SHOP_ODDS[Math.max(i, minR)][0]; }
// what a look pack gives: new looks first, a duplicate (with some back) only when a rarity is all yours
function shopRollLooks(n) {
  const gone = typeof heroGone === 'function' ? heroGone : () => false;
  const pool = COSMETICS.filter(c => c.price && c.cat !== 'skin' && !gone(c.id)), out = [], took = new Set();
  for (let i = 0; i < n; i++) {
    let ri = CC_RAR_ORDER.indexOf(shopRollR(i === n - 1 ? 1 : 0)), list = [];
    for (; ri >= 0 && !list.length; ri--) list = pool.filter(c => ccRar(c.rar) === CC_RAR_ORDER[ri] && !took.has(c.id));
    if (!list.length) break;
    const fresh = list.filter(c => !ownsCos(c.id)), from = fresh.length ? fresh : list, c = from[Math.floor(Math.random() * from.length)];
    took.add(c.id); out.push(c);
  }
  return out;
}
function shopBuyPack(id, i) {
  const P = SHOP_PACKS[id], p = P && P.pay[+i || 0]; if (!p) return;
  const w = cdWallet(), l = p.l || 0, e = p.e || 0;
  if (w.lumen < l || w.ember < e) { toast('Not enough yet', `A ${P.n.toLowerCase()} costs ${hxCost(l, e)}.`); return; }
  if (!confirm(`Open a ${P.n} for ${[l && l + ' Lumen', e && e + ' Ember'].filter(Boolean).join(' and ')}?`)) return;
  ftTake(l, e);
  const cards = [];
  if (id === 'look') {
    const owned = D.arena.owned = { ...(D.arena.owned || {}) };
    for (const c of shopRollLooks(P.cards)) {
      const dup = ownsCos(c.id), back = dup ? Math.round((c.price.l || c.price.e) * SHOP_DUP / 5) * 5 : 0;
      if (dup) ftAddCurrency(c.price.l ? back : 0, c.price.l ? 0 : back); else owned[c.id] = new Date().toISOString();
      cards.push({ r: ccRar(c.rar), html: ccLook(c, { own: true, tag: dup ? 'Duplicate' : 'New!', foot: dup ? `<span class="cc-how">+${c.price.l ? LUMEN : EMBER} ${back} back</span>` : `<button class="btn small" data-act="wearCos" data-id="${c.id}">Wear</button>` }) });
    }
  } else {
    for (let k = 0; k < P.cards; k++) {
      const g = ftRollGear(0), R = ftRar(g.r);
      cards.push({ r: g.r, html: ccCard({ e: g.e, n: g.n, r: g.r, own: true, kind: `${(FT_GEAR_SLOTS.find(s => s[0] === g.slot) || [])[2] || '🛡️'} ${(FT_GEAR_SLOTS.find(s => s[0] === g.slot) || [])[1] || ''}`, kc: '#94d82d', tag: 'New!',
        stats: Object.entries(g.b).map(([k2, v]) => [(CC_BUFF[k2] || ['⭐'])[0], FT_BUFF[k2] ? FT_BUFF[k2][2](v) : v, FT_BUFF[k2]?.[1] || k2]),
        foot: solisLevel().n < ftGearLv(g) ? `<span class="cc-how">🔒 Wear at Lv ${ftGearLv(g)}</span>` : `<button class="btn small" data-ft="wear" data-id="${g.id}">Wear</button>`, attrs: `title="${esc(R[1])}"` }) });
    }
  }
  const s = shopSt(); s.n = (s.n || 0) + 1; s[id] = (s[id] || 0) + 1;
  save(); render();
  shopReveal(id, cards);
}
// the opening: the pack shakes, bursts, and the cards lie face down until you flip them
function shopReveal(id, cards) {
  document.getElementById('packov')?.remove();
  const P = SHOP_PACKS[id], tier = Math.max(0, ...cards.map(c => CC_RAR_ORDER.indexOf(c.r))), calm = document.body.classList.contains('cc-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ov = document.createElement('div'); ov.id = 'packov'; ov.className = `packov t${tier}`; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', P.n);
  ov.innerHTML = `<div class="pk-stage"><div class="pk-pack" style="--pc:${P.col}"><i>${P.e}</i><b>${P.n}</b></div>
    <div class="pk-cards">${cards.map((c, i) => `<div class="pk-c ${calm ? 'up' : ''} r-${c.r}" data-pk="flip" data-i="${i}" style="--rc:${CC_RAR[c.r][1]};--d:${i * 90}ms" role="button" tabindex="0" aria-label="Flip card ${i + 1}"><div class="pk-in"><div class="pk-back"><span>☀️</span></div><div class="pk-front">${c.html}</div></div></div>`).join('')}</div>
    <div class="pk-acts"><span class="hnote pk-hint">Click a card to flip it</span><button type="button" class="btn" data-pk="all">Flip all</button><button type="button" class="btn primary" data-pk="done">Done</button>${P.pay.map((p, i) => `<button type="button" class="btn pk-again" data-shop="open" data-v="${id}" data-i="${i}">Open another · ${ccPrice(p)}</button>`).join('')}</div></div>`;
  document.body.appendChild(ov);
  const secs = calm ? 0 : .7 + tier * .45;
  if (!calm && typeof boxBuildSfx === 'function') boxBuildSfx(tier, secs);
  ov.classList.add(calm ? 'open' : 'shake'); ov.style.setProperty('--shk', secs + 's');
  setTimeout(() => { ov.classList.remove('shake'); ov.classList.add('open'); if (!calm && typeof boxBurstSfx === 'function') boxBurstSfx(tier); shopPkDone(ov); }, secs * 1000);
}
function shopPkFlip(c) { if (!c || c.classList.contains('up')) return; c.classList.add('up'); const r = CC_RAR_ORDER.indexOf([...c.classList].find(x => x.startsWith('r-'))?.slice(2)); if (r >= 2 && typeof boxBurstSfx === 'function') boxBurstSfx(Math.min(3, r)); else if (typeof sfx === 'function') try { sfx('select'); } catch (e) { } shopPkDone(c.closest('#packov')); }
function shopPkDone(ov) { if (ov && ![...ov.querySelectorAll('.pk-c')].some(c => !c.classList.contains('up'))) ov.classList.add('all'); }
function shopPkClose() { document.getElementById('packov')?.remove(); }

// ---------- clicks ----------
document.addEventListener('click', e => {
  const pk = e.target.closest('[data-pk]');
  if (pk) {
    const ov = pk.closest('#packov'), a = pk.dataset.pk;
    if (a === 'flip') { if (ov.classList.contains('open')) shopPkFlip(pk); }
    else if (a === 'all') ov.querySelectorAll('.pk-c').forEach((c, i) => setTimeout(() => shopPkFlip(c), i * 140));
    else if (a === 'done') shopPkClose();
    return;
  }
  const el = e.target.closest('[data-shop]'); if (!el) return;
  const v = el.dataset.v; e.preventDefault();
  switch (el.dataset.shop) {
    case 'tab': ui.shopTab = v; if (view !== 'shop') shopOpen(v); else render(); break;
    case 'cat': ui.shopCat = v; render(); break;
    case 'gr': ui.shopGr = v; render(); break;
    case 'gear': shopBuyGear(v, +el.dataset.i); break;
    case 'open': if (el.closest('#packov')) shopPkClose(); shopBuyPack(v, el.dataset.i); break;
    case 'try': { const c = cos(el.dataset.id); if (!c) return; if (ownsCos(c.id)) { wearCos(c.id); return; } ui.pfCat = c.cat; ui.pfTry = c.id; hallGo('looks'); break; }
    case 'hall': if (v === 'looks') { ui.pfCat = 'look'; ui.pfTry = null; } hallGo(v); break;
    case 'isle':
      if (v === 'build') { view = 'islands'; ui.isTab = 'personal'; Object.assign(ui, { isPanel: 'shop', hxSel: null }); render(); }
      else if (v === 'deco') { view = 'islands'; ui.isTab = 'personal'; render(); setTimeout(() => { const b = document.createElement('button'); b.dataset.hx = 'decopv'; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, 0); }
      else { view = 'islands'; ui.isTab = 'personal'; Object.assign(ui, { isPanel: 'market', mkTab: 'looks', hxSel: null }); render(); }
      break;
  }
});
document.addEventListener('keydown', e => {
  const ov = document.getElementById('packov'); if (!ov) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shopPkClose(); }
  else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.pk-c')) { e.preventDefault(); shopPkFlip(e.target.closest('.pk-c')); }
}, true);
// the deals tab reuses the Hall's weekly-deal cards: there, clicking a picture tries the look on in the Hall
document.addEventListener('click', e => {
  if (view !== 'shop') return; const el = e.target.closest('.shop [data-pf="pick"]'); if (!el) return;
  e.stopImmediatePropagation(); e.preventDefault(); const c = cos(el.dataset.id); if (!c) return;
  if (ownsCos(c.id)) { wearCos(c.id); return; } ui.pfCat = 'shop'; ui.pfTry = c.id; hallGo('looks');
}, true);

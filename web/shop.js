'use strict';
/* 2.155: the Shop. One full-screen page (the Market stall opens it, key 6, the Menu ring, Ctrl+K) where
   everything you can buy lives together, as cards.
   2.157 (Eli): no tabs any more. It is one long page you scroll, like an item shop, and the stock rotates:
     🔥 Best deals (new every day: a pack, a look and a gear piece, each cheaper, once each)
     📦 Packs (five always in, plus a big pack that swaps every Monday)
     ⭐ Featured looks (6 weekly deals at 30% off) and 🕐 today's looks (6 new each day, avatar.js cosDaily)
     🛡️ Gear rack (6 pieces this week, one of each), 🧠 Spells and 💪 Moves (always in: they are your build),
     🏝️ Island, 📖 Collection (folded, only drawn when opened).
   Rarities are Fortnite-style since 2.157: Common, Uncommon, Rare, Epic, Legendary (ccard.js CC_RAR).
   Pack opening (2.160): tear the pack, it charges and bursts, then flip the cards; epic and legendary pulls
   get a charge-up, sparks and a banner, and a summary crowns the best pull. See shopReveal.
   Everything is DOM and CSS. "Reduce card effects" (or Low graphics) goes straight to the summary. */

// the sections, top to bottom (ids kept from the old tabs, so shopOpen('spell') etc. still jump there)
const SHOP_TABS = [['deals', '🔥', 'Best deals'], ['packs', '📦', 'Packs'], ['looks', '⭐', 'Looks'], ['gear', '🛡️', 'Gear'], ['spell', '🧠', 'Spells'], ['move', '💪', 'Moves'], ['island', '🏝️', 'Island'], ['book', '📖', 'Collection']];
// odds per card: std for the everyday packs, plus for Champion, legend for Legend (no commons)
const SHOP_ODDS = {
  std: [['common', .45], ['uncommon', .30], ['rare', .17], ['epic', .065], ['legendary', .015]],
  plus: [['common', .20], ['uncommon', .35], ['rare', .28], ['epic', .13], ['legendary', .04]],
  legend: [['common', 0], ['uncommon', .30], ['rare', .40], ['epic', .23], ['legendary', .07]],
};
/* packs: slots are the cards in order, [kind, lowest rarity]; kind is look, gear, spell, move or skill
   (a spell or a move). pay is a list of prices, any one of which opens it. week: only in the Shop on
   even (0) or odd (1) weeks. Prices: about 1 Lumen per study minute and 1 Ember per workout minute, so
   a Scout pack is under two hours of either and a Legend pack is a couple of weeks of both. */
const SHOP_PACKS = {
  scout: { e: '🎒', n: 'Scout pack', d: '2 random looks. The cheapest way to fill your wardrobe.', slots: [['look'], ['look']], odds: 'std', pay: [{ l: 100 }, { e: 100 }], col: '#868e96' },
  look: { e: '🪞', n: 'Look pack', d: '3 random looks: hats, hair, kits, extras, pets and more. The last card is always rare or better.', slots: [['look'], ['look'], ['look', 'rare']], odds: 'std', pay: [{ l: 200 }, { e: 200 }], col: '#20c997' },
  gear: { e: '🛡️', n: 'Gear pack', d: '2 random gear pieces. Still only one legendary a term.', slots: [['gear'], ['gear']], odds: 'std', pay: [{ l: 150, e: 150 }], col: '#94d82d' },
  mind: { e: '🧠', n: 'Mind pack', d: '2 looks and a spell you don\'t have yet, uncommon or better (only ones your level has unlocked).', slots: [['look'], ['look'], ['spell', 'uncommon']], odds: 'std', pay: [{ l: 350 }], col: '#748ffc' },
  body: { e: '💪', n: 'Body pack', d: '2 looks and a move you don\'t have yet, uncommon or better (only ones your level has unlocked).', slots: [['look'], ['look'], ['move', 'uncommon']], odds: 'std', pay: [{ e: 350 }], col: '#ff922b' },
  // 2.158: themed packs. A slot can carry a third item: for a look the categories it must come from, for gear the slots.
  scene: { e: '🏞️', n: 'Scene pack', d: '2 backdrops and a pet, for dressing up your portrait on the cheap.', slots: [['look', 'common', ['bg']], ['look', 'common', ['bg']], ['look', 'common', ['pet']]], odds: 'std', pay: [{ l: 120 }, { e: 120 }], col: '#38d9a9', th: 1 },
  head: { e: '🎩', n: 'Headwear pack', d: 'A hat, a hairstyle and eyes. The last card is rare or better.', slots: [['look', 'common', ['hat']], ['look', 'common', ['hair']], ['look', 'rare', ['hat', 'hair', 'eyes', 'face']]], odds: 'std', pay: [{ l: 220 }, { e: 220 }], col: '#e599f7', th: 1 },
  pet: { e: '🐾', n: 'Pet pack', d: '3 pets to follow you around. The last one is rare or better.', slots: [['look', 'common', ['pet']], ['look', 'common', ['pet']], ['look', 'rare', ['pet']]], odds: 'std', pay: [{ l: 220 }, { e: 220 }], col: '#ffa8a8', th: 1 },
  outfit: { e: '🥋', n: 'Outfit pack', d: 'A kit, a pair of shoes and an extra. The last card is rare or better.', slots: [['look', 'common', ['kit']], ['look', 'common', ['shoes']], ['look', 'rare', ['extra', 'kit', 'shoes']]], odds: 'std', pay: [{ l: 260 }, { e: 260 }], col: '#4dabf7', th: 1 },
  armour: { e: '🦺', n: 'Armour pack', d: 'A head, a chest and a legs piece of gear. Pick your build with the Gear rack, or take a chance here.', slots: [['gear', 'common', ['head']], ['gear', 'common', ['chest']], ['gear', 'common', ['legs']]], odds: 'std', pay: [{ l: 250, e: 250 }], col: '#a9e34b', th: 1 },
  charm: { e: '🔮', n: 'Charm pack', d: '2 charms and a pair of boots or gloves. The last card is rare or better.', slots: [['gear', 'common', ['charm']], ['gear', 'common', ['charm']], ['gear', 'rare', ['feet', 'hand']]], odds: 'std', pay: [{ l: 200, e: 200 }], col: '#da77f2', th: 1 },
  spells: { e: '📖', n: 'Spell pack', d: '2 spells you don\'t have yet, uncommon or better (only ones your level has unlocked). All Lumen.', slots: [['spell', 'uncommon'], ['spell', 'uncommon']], odds: 'std', pay: [{ l: 500 }], col: '#5c7cfa', th: 1 },
  moves: { e: '🥊', n: 'Move pack', d: '2 moves you don\'t have yet, uncommon or better (only ones your level has unlocked). All Ember.', slots: [['move', 'uncommon'], ['move', 'uncommon']], odds: 'std', pay: [{ e: 500 }], col: '#f76707', th: 1 },
  mystery: { e: '🎁', n: 'Mystery pack', d: '3 cards of anything: looks, gear, spells or moves. Better odds than everyday packs, and the last one is rare or better.', slots: [['any'], ['any'], ['any', 'rare']], odds: 'plus', pay: [{ l: 600 }, { e: 600 }], col: '#f06595', th: 1 },
  winter: { e: '❄️', n: 'Winter pack', d: 'Limited time, until 6 January. 3 looks and a gear piece at better odds, the last look epic or better.', slots: [['look'], ['look'], ['gear'], ['look', 'epic']], odds: 'plus', pay: [{ l: 400, e: 400 }], col: '#74c0fc', th: 1, from: '12-01', to: '01-06' },
  champion: { e: '⚔️', n: 'Champion pack', d: 'A look, a gear piece, a spell or move, and a last look that is rare or better. Better odds than the everyday packs.', slots: [['look'], ['gear'], ['skill'], ['look', 'rare']], odds: 'plus', pay: [{ l: 450, e: 450 }], col: '#1c7ed6', week: 0 },
  legend: { e: '👑', n: 'Legend pack', d: '5 cards at the best odds, no commons: 2 looks, a spell or move, and 2 gear pieces, the last one epic or better.', slots: [['look'], ['look'], ['skill'], ['gear'], ['gear', 'epic']], odds: 'legend', pay: [{ l: 1000, e: 1000 }], col: '#f59f00', week: 1 },
};
const SHOP_DUP = .4; // a look, spell or move you already have gives this share of its price back
const SHOP_PACK_OFF = .75, SHOP_GEAR_OFF = .7; // the daily pack and gear deals
const SHOP_GEAR_COST = { common: 150, uncommon: 250, rare: 400, epic: 1000, legendary: 2500 }; // this much Lumen AND this much Ember
const SHOP_RACK_W = [['common', 3], ['uncommon', 3], ['rare', 2.2], ['epic', 1.2], ['legendary', .5]];

const shopSt = () => { const c = cdState(); c.packs = c.packs || { n: 0 }; return c.packs; };
const shopWeekN = (wk = mondayOf(today())) => Math.round(parseYmd(wk).getTime() / 6048e5);
const shopSeason = (P, md = today().slice(5)) => { if (!P.from) return true; return P.from <= P.to ? md >= P.from && md <= P.to : md >= P.from || md <= P.to; };
const shopPackIn = id => SHOP_PACKS[id] && shopSeason(SHOP_PACKS[id]) && (SHOP_PACKS[id].week === undefined || shopWeekN() % 2 === SHOP_PACKS[id].week);
const shopPick = (rnd, list, w) => { const tot = list.reduce((a, x) => a + w(x), 0); let r = rnd() * tot, i = 0; for (; i < list.length - 1; i++) { r -= w(list[i]); if (r < 0) break; } return list[i]; };
// today's deals (the same for everyone): which everyday pack is 25% off, and one gear piece at 30% off
function shopDay(day = today()) {
  const rnd = cosRnd('solis-deal-' + day), packs = Object.keys(SHOP_PACKS).filter(id => SHOP_PACKS[id].week === undefined && !SHOP_PACKS[id].from);
  const pack = packs[Math.floor(rnd() * packs.length)], slot = FT_GEAR_SLOTS[Math.floor(rnd() * FT_GEAR_SLOTS.length)][0];
  return { pack, gear: { slot, ti: Math.floor(rnd() * 3), r: shopPick(rnd, SHOP_RACK_W.slice(1, 4), x => x[1])[0] } };
}
// what's left of today's deals for you (each can be used once)
const shopDealUsed = k => { const s = shopSt(); return s.dd?.day === today() && !!s.dd[k]; };
function shopUseDeal(k) { const s = shopSt(); if (s.dd?.day !== today()) s.dd = { day: today() }; s.dd[k] = 1; }
// a pack's prices right now (25% off once a day if it's the pack of the day)
function shopPackPay(id) {
  const P = SHOP_PACKS[id], deal = shopDay().pack === id && !shopDealUsed('pack'), k = deal ? SHOP_PACK_OFF : 1;
  return { deal, pay: P.pay.map(p => ({ l: Math.round((p.l || 0) * k / 5) * 5, e: Math.round((p.e || 0) * k / 5) * 5 })) };
}
// this week's gear rack: 6 pieces, one of each, the same for everyone
function shopRack(wk = mondayOf(today())) {
  const rnd = cosRnd('solis-rack-' + wk), out = [], seen = new Set();
  for (let n = 0; out.length < 6 && n < 40; n++) {
    const slot = FT_GEAR_SLOTS[Math.floor(rnd() * FT_GEAR_SLOTS.length)][0], ti = Math.floor(rnd() * 3), r = shopPick(rnd, SHOP_RACK_W, x => x[1])[0];
    if (seen.has(slot + ti)) continue; seen.add(slot + ti); out.push({ slot, ti, r });
  }
  return out.sort((a, b) => CC_RAR_ORDER.indexOf(a.r) - CC_RAR_ORDER.indexOf(b.r));
}
const shopRackSold = i => { const s = shopSt(); return s.rack?.wk === mondayOf(today()) && (s.rack.b || []).includes(i); };

function shopOpen(tab) {
  if (typeof shellRing === 'function') shellRing(false);
  Object.assign(ui, { bw: null, isPanel: null, hxSel: null });
  const same = view === 'shop'; view = 'shop'; ui.shopTab = tab && SHOP_TABS.some(t => t[0] === tab) ? tab : null;
  if (!same) window.scrollTo(0, 0);
  render(); if (ui.shopTab) shopJump(ui.shopTab, !same);
  if (!same && typeof sfx === 'function') try { sfx('open'); } catch (e) { }
}
function shopJump(id, instant) {
  setTimeout(() => { const el = document.getElementById('shop-' + id), b = document.querySelector('.shop-b'); if (el && b) b.scrollTo({ top: el.offsetTop - b.offsetTop - 8, behavior: instant || document.body.classList.contains('cc-calm') ? 'auto' : 'smooth' }); }, 0);
}
const shopLeft = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const mins = Math.max(1, Math.round((m - n) / 6e4)); return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`; };

// ---------- the page ----------
function viewShop() {
  const w = cdWallet(), days = 7 - ((new Date(today() + 'T12:00').getDay() + 6) % 7);
  const secs = { deals: shopDeals, packs: shopPacks, looks: shopLooks, gear: shopGear, spell: () => `${shopHead('🧠 Spells', `Bought with ${LUMEN} Lumen · used with your Mind stats · always in stock`)}${ftShopHtml('spell')}`,
    move: () => `${shopHead('💪 Moves', `Bought with ${EMBER} Ember · used with your Body stats · always in stock`)}${ftShopHtml('move')}${shopBuildBtn()}`, island: shopIsland, book: shopBookSec };
  const body = SHOP_TABS.map(([id]) => { let h = ''; try { h = secs[id](); } catch (e) { console.error(e); if (typeof lpReportError === 'function') lpReportError('shop ' + id + ': ' + (e && e.message), e); h = '<p class="hnote">This part of the shop hit a problem. The rest still works.</p>'; } return `<section class="shop-sec" id="shop-${id}">${h}</section>`; }).join('');
  return `<div class="hall room room-shop shop" style="--rmc:#51cf66">
    <header class="hall-top">
      <div class="rm-tt"><span class="rm-ic">🛒</span><div><b>Shop</b><small>New deals and looks every day · ${days === 1 ? 'new week tomorrow' : `new week in ${days} days`}</small></div></div>
      <span class="hsp"></span>
      <span class="ychip big cd-l" title="Lumen, from study">${LUMEN} <b>${w.lumen.toLocaleString()}</b></span><span class="ychip big cd-e" title="Ember, from training">${EMBER} <b>${w.ember.toLocaleString()}</b></span>
      <button type="button" class="ychip big" data-act="goto" data-v="settings" title="Settings">⚙</button><button type="button" class="ychip big hall-x" data-shell="home" title="Back to your island (Esc)" aria-label="Close">✕</button>
    </header>
    <nav class="shop-tabs shop-jump" aria-label="Jump to">${SHOP_TABS.map(([id, e, n]) => `<button type="button" data-shop="jump" data-v="${id}"><i>${e}</i>${n}</button>`).join('')}</nav>
    <div class="shop-b" data-ks="shop">${body}</div>
  </div>`;
}
const shopHead = (t, sub) => `<div class="shop-h"><h3>${t}</h3>${sub ? `<span class="hnote">${sub}</span>` : ''}</div>`;
const shopBuildBtn = () => `<p class="hnote">Spells and moves are your fighting build, so they are always in the Shop, and Mind, Body, Champion and Legend packs can give them too. New ones go straight into an empty slot. <button type="button" class="ylink" data-shop="hall" data-v="skills">Change your build in the Hall ›</button></p>`;
const shopRarRow = odds => `<span class="shop-odds">${SHOP_ODDS[odds].filter(x => x[1]).map(([r, x]) => `<span style="--rc:${CC_RAR[r][1]}"><i></i>${CC_RAR[r][0]} ${Math.round(x * 1000) / 10}%</span>`).join('')}</span>`;
// a look as a shop card (k = price multiplier, for the deal tag)
function shopLookCard(c, tag) {
  const w = cdWallet(), av = myAv(), has = ownsCos(c.id), on = av[c.cat] === c.id, p = cosCost(c), can = p && p.l <= w.lumen && p.e <= w.ember, full = c.price.l || c.price.e, now = p.l || p.e;
  const foot = has ? (on ? '<span class="cc-got">✓ Wearing</span>' : `<button class="btn small" data-act="wearCos" data-id="${c.id}">Wear</button>`)
    : `<span class="cc-price ${can ? '' : 'short'}">${now < full ? `<s>${full.toLocaleString()}</s>` : ''}${ccPrice(p, can)}</span><button class="btn small ${can ? 'primary' : ''}" data-act="buyCos" data-id="${c.id}" ${can ? '' : 'disabled title="Not enough yet"'}>Buy</button>`;
  return ccLook(c, { own: has, foot, tag: on ? 'Wearing' : has ? 'Owned' : tag || '', artAttrs: `data-shop="try" data-id="${c.id}" title="Try it on in the Hall" role="button" tabindex="0"`, cls: 'pick' });
}
function shopGearCard({ slot, ti, r }, { price, foot: f, tag, attrs = '' }) {
  const tpl = FT_GEAR[slot][ti], R = ftRar(r), [, sn, se] = FT_GEAR_SLOTS.find(s => s[0] === slot), w = cdWallet(), can = w.lumen >= price && w.ember >= price;
  const lv = solisLevel(w).n, need = FT_GEAR_LV[r], legGone = r === 'legendary' && ftState().leg[cdTerm()];
  const foot = f || (legGone ? `<span class="cc-how" title="One legendary per term">Taken this term</span>` : lv < need ? `<span class="cc-how">🔒 Level ${need}</span>`
    : `${ccPrice({ l: price, e: price }, can)}<button class="btn small ${can ? 'primary' : ''}" ${attrs} ${can ? '' : 'disabled title="Not enough yet"'}>Buy</button>`);
  return ccCard({ e: tpl[1], n: `${r === 'common' ? '' : R[1] + ' '}${tpl[0]}`, r, kind: `${se} ${sn}`, kc: '#94d82d', tag,
    stats: tpl[2].map((k, i) => [(CC_BUFF[k] || ['⭐'])[0], FT_BUFF[k][2](k === 'hp' || k === 'rg' ? Math.max(1, Math.round(FT_BUFF[k][0] * R[2] * (i ? .5 : 1))) : Math.round(FT_BUFF[k][0] * R[2] * (i ? .5 : 1) * 100) / 100), FT_BUFF[k][1]]), foot });
}

// 🔥 today's best deals
function shopDeals() {
  const d = shopDay(), look = cosDayDeal(), g = d.gear, gp = Math.round(SHOP_GEAR_COST[g.r] * SHOP_GEAR_OFF / 5) * 5, gUsed = shopDealUsed('gear');
  return `${shopHead('🔥 Best deals', `Today only · new deals in ${shopLeft()}`)}
    <div class="shop-deals">
      ${shopPackCard(d.pack, { big: true })}
      ${look ? `<div class="shop-deal"><em class="shop-off">-${Math.round((1 - COS_DAY_OFF) * 100)}%</em>${shopLookCard(look, 'Look of the day')}</div>` : ''}
      <div class="shop-deal"><em class="shop-off">-${Math.round((1 - SHOP_GEAR_OFF) * 100)}%</em>${shopGearCard(g, { price: gp, tag: gUsed ? 'Sold out' : 'Gear of the day', attrs: 'data-shop="dgear"', foot: gUsed ? '<span class="cc-how">Sold out · back tomorrow</span>' : '' })}</div>
    </div>`;
}
// 📦 packs
function shopPacks() {
  const ids = Object.keys(SHOP_PACKS).filter(shopPackIn), wk = ids.filter(id => SHOP_PACKS[id].week !== undefined), days = 7 - ((new Date(today() + 'T12:00').getDay() + 6) % 7);
  return `${shopHead('📦 Packs', 'Open a pack and flip the cards one at a time. Packs are the cheapest way to collect, and can give anything.')}
    ${wk.length ? `<div class="shop-packs shop-feat">${wk.map(id => shopPackCard(id, { big: true, note: `This week only · back in ${days + 7} days` })).join('')}</div>` : ''}
    <div class="shop-packs">${ids.filter(id => !wk.includes(id) && !SHOP_PACKS[id].th).map(id => shopPackCard(id)).join('')}</div>
    ${shopHead('🎯 Themed packs', 'Aim for what you want: each one draws from one kind of thing')}
    <div class="shop-packs">${ids.filter(id => !wk.includes(id) && SHOP_PACKS[id].th).map(id => shopPackCard(id, SHOP_PACKS[id].to ? { note: 'Limited time only' } : {})).join('')}</div>
    <p class="hnote">A look, spell or move you already have gives ${Math.round(SHOP_DUP * 100)}% of its price back. You've opened ${shopSt().n || 0} pack${shopSt().n === 1 ? '' : 's'} so far. Champion and Legend packs take turns, a week each.</p>`;
}
function shopPackCard(id, { big, note } = {}) {
  const P = SHOP_PACKS[id], w = cdWallet(), { deal, pay } = shopPackPay(id);
  const btns = pay.map((p, i) => { const can = w.lumen >= p.l && w.ember >= p.e; return `<button type="button" class="btn ${can ? 'primary' : ''}" data-shop="open" data-v="${id}" data-i="${i}" ${can ? '' : 'disabled title="Not enough yet"'}>Open · ${deal ? `<s>${(P.pay[i].l || P.pay[i].e).toLocaleString()}</s>` : ''}${ccPrice(p, can)}</button>`; }).join('');
  const extra = P.slots.some(s => s[0] === 'gear' || s[0] === 'any') ? (() => { const g = ftState().gear.length; return g >= 36 ? `<small class="shop-warn">Your bag has ${g} of 40. When it's full, the oldest piece you aren't wearing makes room.</small>` : ''; })() : '';
  return `<div class="shop-pack ${big ? 'big' : ''} ${deal ? 'deal' : ''} pt-${P.odds}" style="--pc:${P.col}">${deal ? `<em class="shop-off">-${Math.round((1 - SHOP_PACK_OFF) * 100)}% today</em>` : ''}<div class="shop-pk-art"><span class="shop-pk"><i>${P.e}</i><b>${P.slots.length}</b></span></div>
    <div class="shop-pk-i"><b>${P.n}</b>${note ? `<small class="shop-wk">⏳ ${note}</small>` : ''}<span class="hnote">${P.d}</span>${shopRarRow(P.odds)}${extra}<div class="shop-pk-btns">${btns}</div></div></div>`;
}
// ⭐ looks: the weekly deals and today's looks
function shopLooks() {
  const wk = cosShop(), day = cosDaily(), days = 7 - ((new Date(today() + 'T12:00').getDay() + 6) % 7);
  return `${shopHead('⭐ Featured looks', `30% off all week · new ones ${days === 1 ? 'tomorrow' : `in ${days} days`}`)}
    <div class="ccgrid ccshop">${wk.map(c => shopLookCard(c, '-30%')).join('')}</div>
    ${shopHead('🕐 Today\'s looks', `New ones in ${shopLeft()}`)}
    <div class="ccgrid ccshop">${day.map(c => shopLookCard(c, '')).join('')}</div>
    <p class="hnote">Only these looks (and the Look of the day) can be bought right now, so check back tomorrow, or open a pack: packs can give any look. Click a card's picture to try it on your knight in the Hall first. <button type="button" class="ylink" data-shop="hall" data-v="looks">Open your wardrobe ›</button></p>`;
}
// 🛡️ gear: the weekly rack, the gear pack and the forge
function shopGear() {
  const st = ftState(), worn = Object.keys(st.wear).length, days = 7 - ((new Date(today() + 'T12:00').getDay() + 6) % 7);
  const cards = shopRack().map((g, i) => shopRackSold(i) ? shopGearCard(g, { price: SHOP_GEAR_COST[g.r], tag: 'Sold out', foot: '<span class="cc-how">Sold out · new rack Monday</span>' })
    : shopGearCard(g, { price: SHOP_GEAR_COST[g.r], attrs: `data-shop="gear" data-i="${i}"` })).join('');
  return `${shopHead('🛡️ Gear rack', `6 pieces this week, one of each · new rack ${days === 1 ? 'tomorrow' : `in ${days} days`}`)}
    <div class="ccgrid ccshop">${cards}</div>
    <p class="hnote">Picking costs more than a pack, but there's no luck. Buffs can land up to 15% either side. Gear also drops from boss fights, spars, duels and raids.</p>
    <div class="shop-row"><div><b>🔨 Forge</b><span class="hnote">Make a piece up to +10 stronger, 10% a step. You have ${st.gear.length} piece${st.gear.length === 1 ? '' : 's'} and wear ${worn}.</span></div><button type="button" class="btn" data-shop="hall" data-v="gear">Forge and wear gear ›</button></div>`;
}
function shopBuyGear(g, c, done) {
  const st = ftState(), w = cdWallet(), tpl = FT_GEAR[g.slot]?.[g.ti];
  if (!tpl || w.lumen < c || w.ember < c || solisLevel(w).n < FT_GEAR_LV[g.r] || (g.r === 'legendary' && st.leg[cdTerm()])) return;
  const n = `${g.r === 'common' ? '' : ftRar(g.r)[1] + ' '}${tpl[0]}`;
  if (!confirm(`Buy ${n} for ${c} Lumen and ${c} Ember?${st.gear.length >= 40 ? ' Your bag is full, so the oldest piece you aren\'t wearing makes room.' : ''}`)) return;
  ftTake(c, c); const p = ftMakeGear(g.slot, g.ti, CC_RAR_ORDER.indexOf(g.r)); if (typeof ccNoteGear === 'function') ccNoteGear(p);
  done(); save(); render(); if (typeof sfx === 'function') try { sfx('coin'); } catch (e) { }
  toast(`${p.e} ${p.n} is yours`, `${ftBuffText(p.b)}. Wear it from the Hall, or the Wear button in your bag.`);
}
// 📖 the collection book is big, so it's only drawn once you open it
const shopBookSec = () => `<details class="shop-book" ${ui.shopBook ? 'open' : ''}><summary>${shopHead('📖 Collection', 'Everything you can collect, and how much of it you have')}</summary>${ui.shopBook ? ccBook() : ''}</details>`;

function shopIsland() {
  const st = hxState(), own = st.themes || [], cur = HX_THEMES[st.theme] ? st.theme : 'natural';
  const looks = Object.entries(HX_THEMES).filter(([id]) => id !== 'natural').map(([id, t]) => {
    const has = own.includes(id), on = id === cur, can = hxCan(t.l, t.x);
    const foot = on ? '<span class="cc-got">✓ In use</span>' : has ? `<button class="btn small" data-sky="theme" data-v="${id}">Use</button>`
      : `${ccPrice({ l: t.l, e: t.x }, can)}<button class="btn small ${can ? 'primary' : ''}" data-sky="theme" data-v="${id}" ${can ? '' : 'disabled title="Not enough yet"'}>Buy</button>`;
    return ccCard({ e: t.e, n: t.n, r: t.l + t.x >= 1500 ? 'epic' : t.l + t.x >= 700 ? 'rare' : t.l + t.x >= 400 ? 'uncommon' : 'common', own: has, kind: '🏝️ Island look', kc: '#51cf66', foot, tag: on ? 'In use' : '' });
  }).join('');
  return `${shopHead('🏝️ Island', 'Buildings, decorations and looks for your island')}
    <div class="shop-row"><div><b>🏗️ Buildings</b><span class="hnote">Farms, mines, defences and perk buildings, placed on your island.</span></div><button type="button" class="btn primary" data-shop="isle" data-v="build">Build on your island ›</button></div>
    <div class="shop-row"><div><b>🌱 Decorations</b><span class="hnote">Plants, fences, statues and more. Preview them on your island for free and only pay when you keep them.</span></div><button type="button" class="btn" data-shop="isle" data-v="deco">Preview decorations ›</button></div>
    ${shopHead('🎨 Island looks', 'Recolour the grass and trees. Switching back is free.')}
    <div class="ccgrid ccshop">${looks}</div>
    <p class="hnote"><button type="button" class="ylink" data-shop="isle" data-v="looks">Preview a look on your island first ›</button></p>`;
}

// ---------- packs ----------
function shopRollR(odds = 'std', min = 'common') {
  const O = SHOP_ODDS[odds] || SHOP_ODDS.std, x = Math.random(); let acc = 0, i = 0;
  for (; i < O.length - 1; i++) { acc += O[i][1]; if (x < acc) break; }
  return CC_RAR_ORDER[Math.max(CC_RAR_ORDER.indexOf(O[i][0]), CC_RAR_ORDER.indexOf(min))];
}
// search order for a rarity: itself, then lower ones, then higher ones
const shopNear = r => { const i = CC_RAR_ORDER.indexOf(r); return [...CC_RAR_ORDER.slice(0, i + 1).reverse(), ...CC_RAR_ORDER.slice(i + 1)]; };
// one look of about rarity r: new looks first, a duplicate (with some back) only when that rarity is all yours
function shopRollLook(r, took, cats) {
  const gone = typeof heroGone === 'function' ? heroGone : () => false;
  const pool = COSMETICS.filter(c => c.price && c.cat !== 'skin' && (!cats || cats.includes(c.cat)) && !gone(c.id) && !took.has(c.id));
  for (const rr of shopNear(r)) {
    const list = pool.filter(c => ccRar(c.rar) === rr); if (!list.length) continue;
    const fresh = list.filter(c => !ownsCos(c.id)), from = fresh.length ? fresh : list, c = from[Math.floor(Math.random() * from.length)];
    took.add(c.id); return c;
  }
  return null;
}
// kept for tests and older callers: n looks at the everyday odds, the last rare or better
function shopRollLooks(n, odds = 'std') { const took = new Set(), out = []; for (let i = 0; i < n; i++) { const c = shopRollLook(shopRollR(odds, i === n - 1 ? 'rare' : 'common'), took); if (c) out.push(c); } return out; }
// a spell or move: one you don't own and your level has unlocked, near rarity r. null when you have them all.
function shopRollSkill(k, r, took) {
  const st = ftState(), lv = solisLevel().n, legGone = !!st.leg[cdTerm()];
  const pool = FT_SKILLS.filter(s => s.k === k && s.c > 0 && !st.own.includes(s.id) && !took.has(s.id) && ftSkillLv(s) <= lv && !(s.r === 'legendary' && legGone));
  for (const rr of shopNear(r)) { const list = pool.filter(s => ccRar(s.r) === rr); if (list.length) { const s = list[Math.floor(Math.random() * list.length)]; took.add(s.id); return s; } }
  return null;
}
function shopBuyPack(id, i) {
  const P = SHOP_PACKS[id]; if (!P || !shopPackIn(id)) return;
  const { deal, pay } = shopPackPay(id), p = pay[+i || 0]; if (!p) return;
  const w = cdWallet(), l = p.l, e = p.e;
  if (w.lumen < l || w.ember < e) { toast('Not enough yet', `A ${P.n} costs ${hxCost(l, e)}.`); return; }
  if (!confirm(`Open a ${P.n} for ${[l && l + ' Lumen', e && e + ' Ember'].filter(Boolean).join(' and ')}?`)) return;
  ftTake(l, e); if (deal) shopUseDeal('pack');
  const cards = [], took = new Set(), st = ftState();
  const owned = D.arena.owned = { ...(D.arena.owned || {}) };
  for (const [kind, min, only] of P.slots) {
    const r = shopRollR(P.odds, min || 'common');
    let k = kind === 'skill' ? (Math.random() < .5 ? 'spell' : 'move') : kind === 'any' ? ['look', 'look', 'gear', 'spell', 'move'][Math.floor(Math.random() * 5)] : kind;
    if (k === 'look') {
      const c = shopRollLook(r, took, only); if (!c) continue;
      const dup = ownsCos(c.id), back = dup ? Math.round((c.price.l || c.price.e) * SHOP_DUP / 5) * 5 : 0;
      if (dup) ftAddCurrency(c.price.l ? back : 0, c.price.l ? 0 : back); else owned[c.id] = new Date().toISOString();
      cards.push({ r: ccRar(c.rar), nu: !dup, bl: dup && c.price.l ? back : 0, be: dup && !c.price.l ? back : 0, html: ccLook(c, { own: true, tag: dup ? 'Duplicate' : 'New!', foot: dup ? `<span class="cc-how">+${c.price.l ? LUMEN : EMBER} ${back} back</span>` : `<button class="btn small" data-act="wearCos" data-id="${c.id}">Wear</button>` }) });
    } else if (k === 'gear') {
      let ri = CC_RAR_ORDER.indexOf(r); if (CC_RAR_ORDER[ri] === 'legendary' && st.leg[cdTerm()]) ri--;
      const g = ftMakeGear(only ? only[Math.floor(Math.random() * only.length)] : FT_GEAR_SLOTS[Math.floor(Math.random() * FT_GEAR_SLOTS.length)][0], Math.floor(Math.random() * 3), ri), R = ftRar(g.r);
      if (typeof ccNoteGear === 'function') ccNoteGear(g);
      cards.push({ r: g.r, nu: 1, html: ccCard({ e: g.e, n: g.n, r: g.r, own: true, kind: `${(FT_GEAR_SLOTS.find(s => s[0] === g.slot) || [])[2] || '🛡️'} ${(FT_GEAR_SLOTS.find(s => s[0] === g.slot) || [])[1] || ''}`, kc: '#94d82d', tag: 'New!',
        stats: Object.entries(g.b).map(([k2, v]) => [(CC_BUFF[k2] || ['⭐'])[0], FT_BUFF[k2] ? FT_BUFF[k2][2](v) : v, FT_BUFF[k2]?.[1] || k2]),
        foot: solisLevel().n < ftGearLv(g) ? `<span class="cc-how">🔒 Wear at Lv ${ftGearLv(g)}</span>` : `<button class="btn small" data-ft="wear" data-id="${g.id}">Wear</button>`, attrs: `title="${esc(R[1])}"` }) });
    } else {
      let s = shopRollSkill(k, r, took);
      if (!s && (kind === 'skill' || kind === 'any')) { k = k === 'spell' ? 'move' : 'spell'; s = shopRollSkill(k, r, took); }
      if (s) {
        st.own.push(s.id); if (s.r === 'legendary') st.leg[cdTerm()] = s.n;
        const slot = st.eq[s.k].length < (s.k === 'spell' ? FT_SPELLS : FT_MOVES); if (slot) st.eq[s.k].push(s.id);
        cards.push({ r: ccRar(s.r), nu: 1, html: ccSkill(s, { own: true, tag: 'New!', foot: `<span class="cc-got">${slot ? '✓ In your build' : 'Owned · swap it in at the Hall'}</span>` }) });
      } else {
        // you have every one your level allows: a duplicate of one you own, with some back
        const have = FT_SKILLS.filter(x => x.k === k && x.c > 0 && st.own.includes(x.id) && x.r !== 'legendary'), d = have.length ? have[Math.floor(Math.random() * have.length)] : FT_SKILLS.find(x => x.k === k && x.c > 0);
        const back = Math.round(d.c * SHOP_DUP / 5) * 5; ftAddCurrency(k === 'spell' ? back : 0, k === 'move' ? back : 0);
        cards.push({ r: ccRar(d.r), bl: k === 'spell' ? back : 0, be: k === 'move' ? back : 0, html: ccSkill(d, { own: true, tag: 'Duplicate', foot: `<span class="cc-how">+${k === 'spell' ? LUMEN : EMBER} ${back} back</span>` }) });
      }
    }
  }
  const s = shopSt(); s.n = (s.n || 0) + 1; s[id] = (s[id] || 0) + 1;
  save(); render();
  shopReveal(id, cards);
}
/* the opening (2.160, Eli: "more dopamine, more engaging, cooler"):
   1. the pack drops in and waits. Click it (or Space) to tear it open.
   2. it charges up: shakes harder, light leaks through the seams and, for a rare or better best card, beams
      in that card's colour start to spin behind it (the hint). Longer and louder the better the best card.
   3. it tears: the top flies off, a flash, the screen shakes, sparks burst, and the cards deal out face down.
   4. click a card (or Space for the next one) to flip it. Rare and up glow through the back. An epic or
      legendary card charges up before it flips, then bursts with sparks, beams and a big banner.
      "Flip all" saves the best card for last.
   5. once every card is up: a summary (cards, how many are new, refunds) and the best pull is crowned.
   Skip (top right, or Esc twice) jumps straight to the summary at any point.
   tier is the best card (0 common to 4 legendary). Everything is DOM and CSS. "Reduce card effects"
   (or Low graphics, or reduced motion) skips straight to the summary with no effects. */
const shopRi = c => Math.max(0, CC_RAR_ORDER.indexOf(c?.r));
const shopCalm = () => document.body.classList.contains('cc-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
function shopReveal(id, cards) {
  shopPkClose();
  const P = SHOP_PACKS[id], tier = Math.max(0, ...cards.map(shopRi)), calm = shopCalm();
  const best = cards.reduce((b, c, i) => shopRi(c) > shopRi(cards[b]) ? i : b, 0), nNew = cards.filter(c => c.nu).length;
  const bl = cards.reduce((a, c) => a + (c.bl || 0), 0), be = cards.reduce((a, c) => a + (c.be || 0), 0), mid = (cards.length - 1) / 2;
  const ov = document.createElement('div'); ov.id = 'packov'; ov.className = `packov t${tier} ${calm ? 'open all calm' : 'ready'}`; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', P.n);
  ov.style.setProperty('--tc', CC_RAR[CC_RAR_ORDER[tier]][1]); ov.style.setProperty('--pc', P.col);
  const again = shopPackIn(id) ? shopPackPay(id).pay : [], B = CC_RAR[CC_RAR_ORDER[tier]];
  ov.innerHTML = `<div class="pk-fx" aria-hidden="true"><div class="pk-rays"></div><div class="pk-flash"></div></div>
    <button type="button" class="pk-skip" data-pk="skip" title="Skip to the summary (Esc)">Skip ⏭</button>
    <div class="pk-stage">
      <div class="pk-pack" data-pk="tear" role="button" tabindex="0" aria-label="Tear open the ${esc(P.n)}"><div class="pk-top"></div><div class="pk-seam"></div><i>${P.e}</i><b>${P.n}</b><em class="pk-cnt">${cards.length}</em></div>
      <p class="pk-hint0">Click the pack to tear it open</p>
      <div class="pk-sum"><b>${P.e} ${P.n}</b><span>${cards.length} card${cards.length === 1 ? '' : 's'}</span>${nNew ? `<span class="pk-sum-new">✨ ${nNew} new</span>` : ''}<span style="--rc:${B[1]}" class="pk-sum-best">Best pull: <i>${B[0]}</i></span>${bl || be ? `<span>${[bl && `${LUMEN} +${bl}`, be && `${EMBER} +${be}`].filter(Boolean).join(' ')} back from duplicates</span>` : ''}</div>
      <div class="pk-cards">${cards.map((c, i) => `<div class="pk-c ${calm ? 'up' : ''} ${i === best ? 'best' : ''} r-${c.r}" data-pk="flip" data-i="${i}" data-r="${shopRi(c)}" style="--rc:${CC_RAR[c.r][1]};--d:${i * 110}ms;--fx:${Math.round((mid - i) * 186)}px;--fr:${Math.round((mid - i) * -14)}deg" role="button" tabindex="0" aria-label="Flip card ${i + 1}"><span class="pk-crown">👑 Best pull</span><div class="pk-in"><div class="pk-back"><span>☀️</span></div><div class="pk-front">${c.html}${c.nu ? '<em class="pk-new">NEW!</em>' : ''}</div></div></div>`).join('')}</div>
      <div class="pk-acts"><span class="hnote pk-hint">Click a card to flip it · Space flips the next</span><button type="button" class="btn" data-pk="all">Flip all</button><button type="button" class="btn primary" data-pk="done">Done</button>${again.map((p, i) => `<button type="button" class="btn pk-again" data-shop="open" data-v="${id}" data-i="${i}">Open another · ${ccPrice(p)}</button>`).join('')}</div>
    </div>`;
  ov._pk = { tier, calm, t: [] };
  document.body.appendChild(ov);
  if (!calm) { shopPkLater(ov, () => ov.querySelector('.pk-pack')?.focus({ preventScroll: true }), 50); if (typeof sfx === 'function') try { sfx('open'); } catch (e) { } }
}
// timers die with the overlay, so closing mid-opening never fires effects on a dead page
function shopPkLater(ov, fn, ms) { const t = setTimeout(() => { if (ov.isConnected) fn(); }, ms); ov._pk?.t.push(t); return t; }
function shopPkTear(ov) {
  if (!ov || !ov.classList.contains('ready')) return;
  const { tier } = ov._pk, secs = .8 + tier * .35;
  ov.classList.remove('ready'); ov.classList.add('shake'); ov.style.setProperty('--shk', secs + 's');
  if (typeof boxBuildSfx === 'function') boxBuildSfx(Math.max(0, tier - 1), secs);
  shopPkLater(ov, () => {
    ov.classList.remove('shake'); ov.classList.add('torn', 'open');
    shopPkBoom(ov, ov.querySelector('.pk-pack'), tier, 14 + tier * 10);
    if (typeof pkTearSfx === 'function') pkTearSfx(tier); else if (typeof boxBurstSfx === 'function') boxBurstSfx(Math.max(0, tier - 1));
    shopPkLater(ov, () => ov.classList.add('dealt'), 600 + ov.querySelectorAll('.pk-c').length * 110);
  }, secs * 1000);
}
// the "haptic" part: a flash, a screen shake and a burst of sparks from an element, scaled by rarity
function shopPkBoom(ov, el, r, n, col) {
  if (!ov || !el) return; col = col || CC_RAR[CC_RAR_ORDER[r]][1];
  ov.style.setProperty('--fc', col); ov.style.setProperty('--qk', 3 + r * 3);
  ov.classList.remove('flash', 'quake'); void ov.offsetWidth; ov.classList.add('flash', 'quake');
  shopPkLater(ov, () => ov.classList.remove('flash', 'quake'), 700);
  const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, box = document.createElement('div'); box.className = 'pk-parts'; box.style.cssText = `left:${x}px;top:${y}px`;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * (140 + r * 60), s = document.createElement('i');
    s.style.cssText = `--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--s:${(4 + Math.random() * (5 + r * 2)).toFixed(1)}px;--dl:${Math.round(Math.random() * 120)}ms;--pcl:${Math.random() < .3 ? '#fff' : col}`;
    box.appendChild(s);
  }
  ov.appendChild(box); shopPkLater(ov, () => box.remove(), 1700);
}
// flip one card. Returns how long it takes, so Flip all can wait for an epic or legendary to charge first.
function shopPkFlip(c, quiet) {
  const ov = c?.closest('#packov'); if (!ov || !ov.classList.contains('open') || c.classList.contains('up') || c.classList.contains('chg')) return 0;
  const r = +c.dataset.r || 0, calm = quiet || ov._pk?.calm, wait = !calm && r >= 3 ? (r === 4 ? 1300 : 800) : 0;
  const go = () => {
    c.classList.remove('chg'); c.classList.add('up');
    if (!calm) {
      if (typeof pkFlipSfx === 'function') pkFlipSfx(r); else if (typeof sfx === 'function') try { sfx('select'); } catch (e) { }
      if (r >= 2) shopPkBoom(ov, c, r, r === 2 ? 12 : r * 9);
      if (r >= 3) shopPkBanner(ov, CC_RAR[CC_RAR_ORDER[r]]);
    }
    shopPkDone(ov);
  };
  if (wait) { c.classList.add('chg'); c.style.setProperty('--chg', wait + 'ms'); if (typeof pkChargeSfx === 'function') pkChargeSfx(r, wait / 1000); shopPkLater(ov, go, wait); } else go();
  return wait;
}
function shopPkBanner(ov, [name, col]) {
  ov.querySelector('.pk-banner')?.remove();
  const b = document.createElement('div'); b.className = 'pk-banner'; b.style.setProperty('--bc', col); b.textContent = name + '!';
  ov.appendChild(b); shopPkLater(ov, () => b.remove(), 1600);
}
// Flip all: the rest in order of rarity, so the best card is always the last, dramatic one
function shopPkAll(ov) {
  if (!ov || ov._pk.all) return; ov._pk.all = 1;
  const left = [...ov.querySelectorAll('.pk-c:not(.up):not(.chg)')].sort((a, b) => (+a.dataset.r) - (+b.dataset.r) || a.classList.contains('best') - b.classList.contains('best'));
  const step = i => { if (i >= left.length) return; const w = shopPkFlip(left[i]); shopPkLater(ov, () => step(i + 1), w + (w ? 650 : 280)); };
  step(0);
}
function shopPkNext(ov) { const c = ov.querySelector('.pk-c:not(.up):not(.chg)'); if (c) shopPkFlip(c); }
// straight to the summary, no effects
function shopPkSkip(ov) {
  if (!ov) return; (ov._pk?.t || []).forEach(clearTimeout); ov._pk.t = [];
  ov.classList.remove('ready', 'shake', 'flash', 'quake'); ov.classList.add('open', 'torn', 'dealt', 'skipped');
  ov.querySelectorAll('.pk-banner,.pk-parts').forEach(x => x.remove());
  ov.querySelectorAll('.pk-c').forEach(c => { c.classList.remove('chg'); c.classList.add('up'); });
  shopPkDone(ov);
}
function shopPkDone(ov) {
  if (!ov || ov.classList.contains('all') || [...ov.querySelectorAll('.pk-c')].some(c => !c.classList.contains('up'))) return;
  ov.classList.add('all');
  if (!ov._pk?.calm && !ov.classList.contains('skipped')) shopPkLater(ov, () => { if (typeof sfx === 'function') try { sfx('coin'); } catch (e) { } }, 500);
  shopPkLater(ov, () => ov.querySelector('[data-pk=done]')?.focus({ preventScroll: true }), 100);
}
function shopPkClose() { const ov = document.getElementById('packov'); if (ov) { (ov._pk?.t || []).forEach(clearTimeout); ov.remove(); } }

// ---------- clicks ----------
document.addEventListener('click', e => {
  const pk = e.target.closest('[data-pk]');
  if (pk) {
    const ov = pk.closest('#packov'), a = pk.dataset.pk;
    if (a === 'flip') shopPkFlip(pk);
    else if (a === 'tear') shopPkTear(ov);
    else if (a === 'all') shopPkAll(ov);
    else if (a === 'skip') shopPkSkip(ov);
    else if (a === 'done') shopPkClose();
    return;
  }
  const el = e.target.closest('[data-shop]'); if (!el) return;
  const v = el.dataset.v; e.preventDefault();
  switch (el.dataset.shop) {
    case 'tab': case 'jump': shopOpen(v); break;
    case 'gear': { const i = +el.dataset.i, g = shopRack()[i]; if (g && !shopRackSold(i)) shopBuyGear(g, SHOP_GEAR_COST[g.r], () => { const s = shopSt(), wk = mondayOf(today()); if (s.rack?.wk !== wk) s.rack = { wk, b: [] }; s.rack.b.push(i); }); break; }
    case 'dgear': { const g = shopDay().gear; if (!shopDealUsed('gear')) shopBuyGear(g, Math.round(SHOP_GEAR_COST[g.r] * SHOP_GEAR_OFF / 5) * 5, () => shopUseDeal('gear')); break; }
    case 'open': if (el.closest('#packov')) shopPkClose(); shopBuyPack(v, el.dataset.i); break;
    case 'try': { const c = cos(el.dataset.id); if (!c) return; if (ownsCos(c.id)) { wearCos(c.id); return; } ui.pfCat = c.cat; ui.pfTry = c.id; hallGo('looks'); break; }
    case 'book': break;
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
  // Esc skips to the summary first, then closes; Space or Enter tears the pack, then flips the card in focus or the next one
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (ov.classList.contains('all')) shopPkClose(); else shopPkSkip(ov); }
  else if ((e.key === 'Enter' || e.key === ' ') && !(e.target.closest?.('button') && !e.target.closest('[data-pk=tear]'))) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (ov.classList.contains('ready')) shopPkTear(ov);
    else if (e.target.closest?.('.pk-c:not(.up)')) shopPkFlip(e.target.closest('.pk-c'));
    else if (ov.classList.contains('open')) shopPkNext(ov);
  }
}, true);
// 2.157: the Collection is drawn only once it's opened (it's the biggest part of the page)
document.addEventListener('toggle', e => { if (view === 'shop' && e.target.matches?.('.shop-book')) { const o = e.target.open; if (!!ui.shopBook !== o) { ui.shopBook = o; render(); } } }, true);

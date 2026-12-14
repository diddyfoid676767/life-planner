// 2.148: the Hall's spells, moves and gear slots made hands-on. Every skill and piece is a card with a hover panel,
// you can drag them into slots (or click a slot, then what goes in it), test-cast a skill, and a slot flashes when
// something new goes in. All CSS animation and one shared hover panel, so it stays light on school PCs.
const HFX = { tip: null, tipFor: null, drag: null };
const HFX_FX = { heal: ['💚', 'Heals'], shield: ['🛡️', 'Shield'], reveal: ['🔍', 'Reveals the weak spot'], buff: ['⏫', 'Powers up your next hit'], rally: ['📯', 'Boosts you for 3 rounds'] };
const HFX_TAG = { light: ['☀️', 'Light'], arcane: ['🔮', 'Arcane'], strike: ['👊', 'Strike'], swift: ['💨', 'Swift'], cleave: ['🪓', 'Cleave'] };

// a slot flashes once after something goes in (ui.ftPop is set by ftEquipAt / ftWearPiece)
function hfxPop(key) { if (ui.ftPop !== key) return ''; setTimeout(() => { if (ui.ftPop === key) ui.ftPop = null; }, 60); return 'pop'; }
// roughly how hard it hits with your stats and buffs (the same formula as fights, without crits or weak spots)
function hfxHit(s) {
  if (!s.pw || s.fx === 'heal' || s.fx === 'shield') return 0; // heals and shields don't hit
  const ch = cdChar(), g = ftGearBuffs(), stat = ch.all[s.st] ?? 5, cls = cdClass();
  const m = 1 + (s.k === 'spell' ? (g.sp || 0) + (cls === 'sage' ? .15 : 0) : (g.mv || 0) + (cls === 'striker' ? .15 : 0));
  return Math.round(s.pw * (s.hits || 1) * (.5 + stat / 80) * m);
}
const hfxMaxHit = () => Math.max(1, ...FT_SKILLS.map(s => s.pw * (s.hits || 1))) * (.5 + 100 / 80);
function hfxTags(s) {
  const t = [];
  if (s.t && HFX_TAG[s.t]) t.push(HFX_TAG[s.t].join(' '));
  if (s.fx && HFX_FX[s.fx]) t.push(HFX_FX[s.fx].join(' '));
  if (s.hits) t.push(`✖️ ${s.hits} hits`);
  if (s.dot) t.push('🔥 Burns 3 rounds');
  if (s.stun) t.push(`💫 ${Math.round(s.stun * 100)}% stun`);
  if (s.heal) t.push(`💚 Heals ${s.heal}%`);
  return t;
}
const hfxRarKey = s => s.r || 'common';
const hfxCd = n => n ? `<span class="sk-cd" title="Cooldown: ${n} round${n === 1 ? '' : 's'} between uses">${'<i></i>'.repeat(Math.min(4, n))}</span>` : '<span class="sk-cd free" title="No cooldown: use it every round">∞</span>';

// one skill card: an equipped slot (slot = {k, i}), a class skill (cls) or a card in your collection
function hfxSkillCard(s, { slot, cls, mini, sel, inb } = {}) {
  const R = ftRar(s.r), hit = hfxHit(s), w = Math.round(hit / hfxMaxHit() * 100);
  const key = slot ? `sk-${slot.k}-${slot.i}` : '', pop = slot ? hfxPop(key) : '';
  const drag = cls ? '' : `draggable="true" data-hdrag="sk" data-id="${s.id}" data-k="${s.k}"${slot ? ` data-i="${slot.i}"` : ''}`;
  const drop = slot ? `data-hdrop="sk" data-k="${slot.k}" data-i="${slot.i}"` : '';
  const act = cls ? '' : slot ? `data-hfx="slot" data-k="${slot.k}" data-i="${slot.i}"` : `data-hfx="pick" data-id="${s.id}"`;
  return `<div class="sk ${s.k} r-${hfxRarKey(s)} ${cls ? 'cl' : ''} ${mini ? 'mini' : ''} ${sel ? 'sel' : ''} ${inb ? 'inb' : ''} ${pop}" style="--rc:${R[3]}" data-tip="sk" data-tid="${s.id}" ${drag} ${drop} ${act} tabindex="0">
    <span class="sk-e">${s.e}</span><b>${esc(s.n)}</b><small>${CD_STAT[s.st]?.[1] || ''}${inb ? ' · in build' : ''}</small>
    ${mini ? '' : `<div class="sk-pw" title="Hit strength with your stats: ${hit}"><i style="width:${Math.max(hit ? 4 : 0, w)}%"></i></div>
    <div class="sk-ft">${hfxCd(s.cd)}<span class="sk-n">${hit ? `💥 ${hit}` : HFX_FX[s.fx]?.[0] || ''}</span></div>`}
    ${slot ? `<button type="button" class="sk-x" data-ft="unequip" data-k="${slot.k}" data-i="${slot.i}" title="Take off">✕</button>` : ''}
    ${mini ? '' : `<button type="button" class="sk-cast" data-hfx="cast" data-id="${s.id}" title="Test it">▶</button>`}</div>`;
}
function hfxEmptySlot(k, i, sel) {
  return `<div class="sk empty ${k} ${sel ? 'sel' : ''}" data-hdrop="sk" data-k="${k}" data-i="${i}" data-hfx="slot" tabindex="0" title="Empty: drag a ${k} here, or click then pick one">
    <span class="sk-e">+</span><small>Empty ${k} slot</small></div>`;
}

// the hover panel for a skill or a piece of gear
function hfxSkillTip(s) {
  const R = ftRar(s.r), ch = cdChar(), hit = hfxHit(s), stat = ch.all[s.st] ?? 5;
  return `<div class="hfxt-h" style="--rc:${R[3]}"><span>${s.e}</span><div><b>${esc(s.n)}</b><small>${s.k === 'spell' ? '🧠 Mind spell' : '💪 Body move'}${s.r ? ` · <em>${R[1]}</em>` : ''}</small></div></div>
    <p>${esc(s.d)}</p>
    <div class="hfxt-g"><span>Scales with</span><b>${CD_STAT[s.st]?.[1]} (yours: ${stat})</b>
      ${s.pw ? `<span>Power</span><b>${s.pw}${s.hits ? ' × ' + s.hits : ''}</b>` : ''}${hit ? `<span>Hits for about</span><b class="hfxt-hit">${hit}</b>` : ''}
      ${s.fx === 'heal' || s.fx === 'shield' ? `<span>${s.fx === 'heal' ? 'Heals about' : 'Shield of about'}</span><b class="hfxt-hit">${Math.round(ftMe().max * (s.fx === 'heal' ? s.pw / 100 : .3))}</b>` : ''}
      <span>Cooldown</span><b>${s.cd ? `${s.cd} round${s.cd === 1 ? '' : 's'}` : 'none, every round'}</b></div>
    ${hfxTags(s).length ? `<div class="hfxt-tags">${hfxTags(s).map(t => `<span>${t}</span>`).join('')}</div>` : ''}`;
}
function hfxGearTip(p) {
  const st = ftState(), R = ftRar(p.r), on = st.wear[p.slot] === p.id, S = ftSetOf(p), worn = st.gear.find(x => x.id === st.wear[p.slot]);
  const b = ftForged(p), slotN = FT_GEAR_SLOTS.find(s => s[0] === p.slot)[1];
  if (!on && solisLevel().n < ftGearLv(p)) return `<div class="hfxt-h" style="--rc:${R[3]}"><span>🔒</span><div><b>${R[1]} ${slotN.toLowerCase()} piece</b><small>Wear it from level ${ftGearLv(p)}</small></div></div><p>Its buffs stay hidden until then.</p>`;
  const cmp = !on && worn ? hfxCompare(p, worn) : '';
  const more = st.gear.filter(x => x.slot === p.slot && x.id !== p.id).length;
  return `<div class="hfxt-h" style="--rc:${R[3]}"><span>${p.e}</span><div><b>${esc(p.n)}${p.f ? ` <em class="ftplus">+${p.f}</em>` : ''}</b><small><em>${R[1]}</em> · ${slotN}${on ? ' · wearing' : ''}</small></div></div>
    <div class="hfxt-buffs">${Object.entries(b).map(([k, v]) => `<span>${esc(ftBuffText({ [k]: v }))}</span>`).join('')}</div>
    ${S ? `<p class="hfxt-set">${S.e} Part of the <b>${S.n}</b> set: wear 3 for ${esc(ftBuffText(S.b3))}</p>` : ''}
    ${cmp ? `<div class="hfxt-cmp"><small>Compared with your ${esc(worn.n)}</small>${cmp}</div>` : ''}
    ${on && more ? `<p class="hfxt-more">${more} more ${slotN.toLowerCase()} piece${more === 1 ? '' : 's'} in your bag</p>` : ''}`;
}
// green and red chips: what changes if you swap the worn piece for this one
function hfxCompare(p, worn) {
  const a = ftForged(p), b = worn ? ftForged(worn) : {};
  return Object.keys({ ...a, ...b }).map(k => { const d = (a[k] || 0) - (b[k] || 0); if (Math.abs(d) < .001) return ''; const good = d > 0, t = ftBuffText({ [k]: Math.abs(d) }).replace(/[+−]/, (k === 'dr') === good ? '−' : '+'); return `<span class="hcmp ${good ? 'up' : 'down'}">${good ? '▲' : '▼'} ${esc(t)}</span>`; }).join('');
}

// ---------- the gear doll ----------
function hfxGearSlot(k) {
  const st = ftState(), [, n, e] = FT_GEAR_SLOTS.find(s => s[0] === k), w = youWear(), p = st.gear.find(x => x.id === w[k]), tr = ui.gearTry && p?.id === ui.gearTry, S = p && ftSetOf(p);
  const have = st.gear.filter(x => x.slot === k).length, R = p ? ftRar(p.r) : null;
  return `<div class="gs ${p ? 'on r-' + p.r : ''} ${tr ? 'trying' : ''} ${ui.gearSlot === k ? 'open' : ''} ${hfxPop('g-' + k)}" data-pf="slot" data-v="${k}" data-hdrop="g" data-k="${k}" ${p ? `style="--rc:${R[3]}" data-tip="g" data-tid="${p.id}" draggable="true" data-hdrag="worn" data-id="${p.id}"` : ''} tabindex="0" role="button" title="${p ? '' : `No ${n.toLowerCase()} gear on${have ? `: ${have} in your bag` : ''}`}">
    <span class="gs-e">${p ? p.e : e}</span><span class="gs-t"><small>${n}${tr ? ' · preview' : ''}</small><b>${p ? esc(p.n) : 'Empty'}</b>${p ? `<em>${R[1]}${p.f ? ` · <span class="ftplus">+${p.f}</span>` : ''}${S ? ` · ${S.e}` : ''}</em>` : have ? `<em>${have} in bag</em>` : ''}</span>
    ${p && !tr ? `<button type="button" class="sk-x" data-ft="unwear" data-k="${k}" title="Take off">✕</button>` : ''}</div>`;
}
// a simple knight outline; each part lights up in the colour of what you wear there
function hfxDoll() {
  const st = ftState(), w = youWear(), col = k => { const p = st.gear.find(x => x.id === w[k]); return p ? ftRar(p.r)[3] : ''; };
  const z = (k, d) => `<g class="dz dz-${k} ${col(k) ? 'on' : ''} ${hfxPop('g-' + k) ? 'pop' : ''}" style="${col(k) ? `--zc:${col(k)}` : ''}">${d}</g>`;
  return `<svg class="hdoll-fig" viewBox="0 0 120 200" aria-hidden="true">
    ${z('head', '<path d="M60 8c13 0 21 9 21 21s-8 22-21 22-21-10-21-22 8-21 21-21z"/>')}
    ${z('charm', '<path d="M60 58l7 8-7 8-7-8z"/>')}
    ${z('chest', '<path d="M38 56h44l6 10-4 44H36l-4-44z"/>')}
    ${z('hand', '<path d="M30 64l-12 34 8 28 9-2-4-24 8-22zM90 64l12 34-8 28-9-2 4-24-8-22z"/>')}
    ${z('legs', '<path d="M37 114h46l-3 52H66l-6-34-6 34H40z"/>')}
    ${z('feet', '<path d="M38 170h16v12l-22 4v-6zM66 170h16l6 10v6l-22-4z"/>')}
  </svg>`;
}
function hfxGearTotals() {
  const st = ftState(), w = youWear(), tot = {};
  for (const id of Object.values(w)) { const p = st.gear.find(x => x.id === id); if (p) for (const [k, v] of Object.entries(ftForged(p))) tot[k] = (tot[k] || 0) + v; }
  const ks = Object.keys(tot);
  return ks.length ? `<div class="hdoll-tot"><small>Your gear gives</small>${ks.map(k => `<span>${esc(ftBuffText({ [k]: Math.round(tot[k] * 1000) / 1000 }))}</span>`).join('')}</div>`
    : '<div class="hdoll-tot"><small>Nothing worn yet: drag a piece from your bag onto a slot</small></div>';
}

// ---------- hover panel ----------
function hfxTipShow(el) {
  const t = el.dataset.tip, id = el.dataset.tid;
  const html = t === 'sk' ? (ftSkill(id) ? hfxSkillTip(ftSkill(id)) : '') : (() => { const p = ftState().gear.find(x => x.id === id); return p ? hfxGearTip(p) : ''; })();
  if (!html) return hfxTipHide();
  if (!HFX.tip) { HFX.tip = document.createElement('div'); HFX.tip.id = 'hfxtip'; document.body.appendChild(HFX.tip); }
  const T = HFX.tip; T.innerHTML = html; T.className = 'show'; HFX.tipFor = el;
  const r = el.getBoundingClientRect(), tw = T.offsetWidth, th = T.offsetHeight;
  let x = r.right + 10, y = r.top + r.height / 2 - th / 2;
  if (x + tw > innerWidth - 8) x = r.left - tw - 10;
  if (x < 8) { x = Math.min(innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2)); y = r.bottom + 8; if (y + th > innerHeight - 8) y = r.top - th - 8; }
  T.style.left = Math.round(x) + 'px'; T.style.top = Math.round(Math.max(8, Math.min(innerHeight - th - 8, y))) + 'px';
}
function hfxTipHide() { if (HFX.tip) HFX.tip.className = ''; HFX.tipFor = null; }
document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch' || HFX.drag) return;
  const el = e.target.closest?.('.hall [data-tip]');
  if (!el) { if (HFX.tipFor) hfxTipHide(); return; }
  if (el !== HFX.tipFor) hfxTipShow(el);
});
document.addEventListener('scroll', () => HFX.tipFor && hfxTipHide(), true);

// ---------- test cast: the icon flies off and a number pops ----------
function hfxCast(el, s) {
  const card = el.closest('.sk'); if (!card || card.querySelector('.skfly')) return;
  const hit = hfxHit(s), me = typeof ftMe === 'function' ? ftMe() : null;
  const num = s.fx === 'heal' ? `+${Math.round((me?.max || 150) * s.pw / 100)}` : s.fx === 'shield' ? `🛡️ ${Math.round((me?.max || 150) * .3)}` : hit ? `−${hit}${s.hits ? ` ×${s.hits}` : ''}` : HFX_FX[s.fx]?.[1] || '';
  const fly = document.createElement('span'); fly.className = `skfly ${s.k} ${s.fx === 'heal' || s.fx === 'shield' ? 'self' : ''}`; fly.textContent = s.e;
  const n = document.createElement('span'); n.className = `sknum ${s.fx === 'heal' ? 'heal' : s.fx === 'shield' ? 'shield' : ''}`; n.textContent = num;
  card.append(fly, n); card.classList.add('casting');
  if (typeof sfx === 'function') sfx(s.k === 'spell' ? 'spark' : 'whoosh');
  setTimeout(() => { fly.remove(); n.remove(); card.classList.remove('casting'); }, 1100);
}

// ---------- clicks: pick a slot, then what goes in it (or the other way round) ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-hfx]'); if (!el || e.target.closest('[data-ft]')) return;
  const v = el.dataset, st = ftState();
  if (v.hfx === 'cast') { e.stopPropagation(); const s = ftSkill(v.id); if (s) hfxCast(el, s); return; }
  if (v.hfx === 'slot') {
    const pick = ui.skPick && ftSkill(ui.skPick);
    if (pick && pick.k === v.k) { ui.skPick = null; ui.skSel = null; ftEquipAt(v.k, +v.i, pick.id); return; }
    const key = v.k + '-' + v.i; ui.skPick = null; ui.skSel = ui.skSel === key ? null : key; render(); return;
  }
  if (v.hfx === 'pick') {
    const s = ftSkill(v.id); if (!s) return;
    const [k, i] = (ui.skSel || '').split('-');
    if (k === s.k) { ui.skSel = null; ftEquipAt(k, +i, s.id); return; }
    if (st.eq[s.k].includes(s.id)) { ui.skPick = null; ui.skSel = `${s.k}-${st.eq[s.k].indexOf(s.id)}`; render(); return; }
    const max = s.k === 'spell' ? FT_SPELLS : FT_MOVES;
    if (st.eq[s.k].length < max) { ui.skSel = null; ftEquipAt(s.k, st.eq[s.k].length, s.id); return; }
    ui.skSel = null; ui.skPick = ui.skPick === s.id ? null : s.id; render(); return;
  }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.hall .sk[data-hfx], .hall .gs')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && (ui.skSel || ui.skPick) && view === 'profile') { ui.skSel = ui.skPick = null; render(); e.stopPropagation(); }
}, true);

// ---------- drag and drop ----------
const hfxOk = (d, t) => !!d && !!t && (t.dataset.hdrop === 'sk' ? d.t === 'sk' && d.k === t.dataset.k : t.dataset.hdrop === 'g' ? d.t === 'gear' && d.slot === t.dataset.k : t.dataset.hdrop === 'tray' ? d.t === 'sk' && d.i != null : t.dataset.hdrop === 'bag' ? d.t === 'worn' : false);
document.addEventListener('dragstart', e => {
  const el = e.target.closest?.('.hall [data-hdrag]'); if (!el) return;
  const v = el.dataset, st = ftState();
  if (v.hdrag === 'sk') HFX.drag = { t: 'sk', id: v.id, k: v.k, i: v.i != null ? +v.i : null };
  else { const p = st.gear.find(x => x.id === v.id); if (!p) return; HFX.drag = { t: v.hdrag === 'worn' ? 'worn' : 'gear', id: p.id, slot: p.slot }; }
  hfxTipHide();
  try { e.dataTransfer.setData('text/plain', v.id); e.dataTransfer.effectAllowed = 'move'; } catch { }
  const d = HFX.drag; document.body.classList.add('hfx-drag', `hfx-d-${d.t}`, `hfx-d-${d.k || d.slot}`);
  if (d.t === 'sk' && d.i != null) document.body.classList.add('hfx-d-slot');
  el.classList.add('dragging');
});
document.addEventListener('dragover', e => {
  if (!HFX.drag) return; const t = e.target.closest?.('[data-hdrop]');
  document.querySelectorAll('.hall .over').forEach(x => x !== t && x.classList.remove('over'));
  if (!hfxOk(HFX.drag, t)) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'move'; t.classList.add('over');
});
document.addEventListener('drop', e => {
  const d = HFX.drag, t = e.target.closest?.('[data-hdrop]'); if (!d) return;
  e.preventDefault(); hfxDragEnd();
  if (!hfxOk(d, t)) return;
  const v = t.dataset; ui.skSel = ui.skPick = null;
  if (v.hdrop === 'sk') ftEquipAt(v.k, +v.i, d.id);
  else if (v.hdrop === 'tray') ftUnequip(d.k, d.i);
  else if (v.hdrop === 'g') ftWearPiece(d.id);
  else if (v.hdrop === 'bag') { delete ftState().wear[d.slot]; save(); render(); }
});
function hfxDragEnd() {
  HFX.drag = null; document.body.className = document.body.className.replace(/\bhfx-[\w-]+/g, '').replace(/\s+/g, ' ').trim();
  document.querySelectorAll('.hall .over, .hall .dragging').forEach(x => x.classList.remove('over', 'dragging'));
}
document.addEventListener('dragend', () => HFX.drag && hfxDragEnd());

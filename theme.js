// ---------- colour themes ----------
// A theme sets the accent colours and tints the page; the mode picks light,
// dark or whatever Windows uses. Applied as CSS variables on <html>.

const THEMES = [
  { id: 'classic', name: 'Classic', a: '#5b5bf0', b: '#8b5cf6' },
  { id: 'ocean', name: 'Ocean', a: '#0ea5e9', b: '#2563eb' },
  { id: 'forest', name: 'Forest', a: '#2f9e44', b: '#0ca678' },
  { id: 'sunset', name: 'Sunset', a: '#f76707', b: '#e64980' },
  { id: 'berry', name: 'Berry', a: '#c2255c', b: '#7048e8' },
  { id: 'mint', name: 'Mint', a: '#12b886', b: '#15aabf' },
  { id: 'candy', name: 'Candy', a: '#f06595', b: '#845ef7' },
  { id: 'gold', name: 'Gold', a: '#e8a200', b: '#e8590c' },
  { id: 'lavender', name: 'Lavender', a: '#9775fa', b: '#da77f2' },
  { id: 'peach', name: 'Peach', a: '#ff8787', b: '#ffa94d' },
  { id: 'sky', name: 'Sky', a: '#339af0', b: '#66d9e8' },
  { id: 'lime', name: 'Lime', a: '#74b816', b: '#20c997' },
  { id: 'cherry', name: 'Cherry blossom', a: '#e64980', b: '#f783ac' },
  { id: 'coffee', name: 'Coffee', a: '#a0663a', b: '#d9a066' },
  { id: 'tropical', name: 'Tropical', a: '#0ca678', b: '#fab005' },
  { id: 'ruby', name: 'Ruby', a: '#e03131', b: '#ae3ec9' },
  { id: 'galaxy', name: 'Galaxy', a: '#7c3aed', b: '#22d3ee', dark: true },
  { id: 'neon', name: 'Neon', a: '#f0f', b: '#0ff', dark: true },
  { id: 'midnight', name: 'Midnight', a: '#4c6ef5', b: '#15aabf', dark: true },
  { id: 'aurora', name: 'Aurora', a: '#20c997', b: '#9775fa', dark: true },
  { id: 'volcano', name: 'Volcano', a: '#fa5252', b: '#fd7e14', dark: true },
  { id: 'mono', name: 'Mono', a: '#495057', b: '#868e96' },
];
// what's behind the cards
const THEME_BGS = [
  ['plain', 'Plain'], ['soft', 'Soft glow'], ['gradient', 'Gradient'], ['mesh', 'Mesh'], ['aurora', 'Moving aurora'], ['stars', 'Starry night'],
];
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;

function themeIsDark() {
  const th = THEMES.find(t => t.id === D?.settings?.theme) || THEMES[0];
  const mode = D?.settings?.themeMode || 'auto';
  return th.dark || mode === 'dark' || (mode === 'auto' && !!darkMQ?.matches);
}

function applyTheme() {
  const th = THEMES.find(t => t.id === D?.settings?.theme) || THEMES[0];
  const dark = themeIsDark(), r = document.documentElement.style;
  const mix = (c, pct, base) => `color-mix(in srgb, ${c} ${pct}%, ${base})`;
  const a = dark && th.id === 'mono' ? '#adb5bd' : th.a;
  const v = dark ? {
    '--bg': mix(th.a, th.dark ? 10 : 5, '#0d0f16'), '--panel': mix(th.a, 5, '#171a24'), '--panel2': mix(th.a, 9, '#1f2331'),
    '--border': mix(th.a, 12, '#2a2f40'), '--text': '#e8eaf2', '--muted': '#9aa0b6',
    '--accent': mix(a, 85, '#ffffff'), '--accent2': mix(th.b, 85, '#ffffff'),
    '--danger': '#ef6464', '--warn': '#f0a63a', '--ok': '#49c27c', '--shadow': '0 1px 3px rgba(0,0,0,.4)',
  } : {
    '--bg': mix(th.a, 6, '#f6f7fb'), '--panel': '#ffffff', '--panel2': mix(th.a, 6, '#f2f3f8'),
    '--border': mix(th.a, 10, '#e2e5ee'), '--text': '#1b2033', '--muted': '#6a7189',
    '--accent': a, '--accent2': th.b,
    '--danger': '#d64545', '--warn': '#d98a12', '--ok': '#2f9e5b', '--shadow': '0 1px 3px rgba(20,30,60,.08), 0 4px 14px rgba(20,30,60,.05)',
  };
  // gradient stops for the background styles
  const base = dark ? '#0d0f16' : '#f6f7fb', k = dark ? 1 : .8;
  Object.assign(v, {
    '--g1': mix(th.a, Math.round(34 * k), base), '--g2': mix(th.b, Math.round(30 * k), base), '--g3': mix(th.a, Math.round(14 * k), mix(th.b, 40, base)),
    '--ga': mix(th.a, 70, 'transparent'), '--gb': mix(th.b, 70, 'transparent'),
  });
  for (const [k2, x] of Object.entries(v)) r.setProperty(k2, x);
  if (D?.settings?.menu?.accent) r.setProperty('--accent', D.settings.menu.accent);
  const bg = D?.settings?.themeBg || 'soft', el = document.documentElement;
  el.dataset.bg = bg;
  el.toggleAttribute('data-glass', !!D?.settings?.themeGlass);
  r.colorScheme = dark ? 'dark' : 'light';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = th.a;
}
darkMQ?.addEventListener?.('change', () => D && applyTheme());

function themeCard() {
  const cur = D.settings.theme || 'classic', mode = D.settings.themeMode || 'auto';
  const sw = THEMES.map(t => `<button class="themesw ${cur === t.id ? 'on' : ''}" data-act="setTheme" data-v="${t.id}" title="${t.name}" style="--ta:${t.a};--tb:${t.b}">
    <i></i><span>${t.name}${t.dark ? ' 🌙' : ''}</span></button>`).join('');
  const m = (v, label) => `<button class="${mode === v ? 'on' : ''}" data-act="setThemeMode" data-v="${v}">${label}</button>`;
  return `<div class="card" data-sec="theme"><div class="card-head"><h2>Theme</h2><div class="seg">${m('auto', 'Auto')}${m('light', '☀️ Light')}${m('dark', '🌙 Dark')}</div></div>
    <div class="themes">${sw}</div>
    <h3 style="margin:16px 0 8px">Background</h3>
    <div class="bgsw-row">${THEME_BGS.map(([v, l]) => `<button class="bgsw ${(D.settings.themeBg || 'soft') === v ? 'on' : ''}" data-act="setThemeBg" data-v="${v}"><i class="bgprev bg-${v}"></i><span>${l}</span></button>`).join('')}</div>
    <label class="row" style="margin-top:12px;gap:8px"><input type="checkbox" data-change="themeGlass" ${D.settings.themeGlass ? 'checked' : ''} style="width:auto"> Glass cards (see the background through them)</label></div>`;
}

// ---------- look, graphics and the start page ----------
// (from menu.js before 2.132; the sidebar it also customised is gone.) Saved in D.settings.menu
// (accent colour, compact spacing, hidden Today cards, start page) and D.settings.lowQuality / gfxMed.
const MENU_CARDS = [['week', 'Week strip'], ['next', 'Next SAC, deadline and race'], ['rivals', 'Friends race bar'], ['house', 'Warband strip']];
const menuCfg = () => { const m = D.settings.menu = D.settings.menu || {}; m.cards = m.cards || {}; return m; };
let menuSig = '';
function applyMenu() {
  if (typeof D !== 'object' || !D || !D.settings) return;
  const m = menuCfg(), sig = JSON.stringify([m.cards, m.dense, m.accent, D.settings.lowQuality, D.settings.gfxMed, D.settings.ccCalm]);
  if (sig === menuSig) return; menuSig = sig;
  const cl = document.body.classList;
  for (const [k] of MENU_CARDS) cl.toggle('mh-' + k, m.cards[k] === false);
  cl.toggle('dens-compact', !!m.dense);
  if (m.accent) document.documentElement.style.setProperty('--accent', m.accent);
  else applyTheme();
  if (typeof applyQuality === 'function') applyQuality();
  if (typeof ccApplyCalm === 'function') ccApplyCalm();
}
// open the start page once, when Solis opens (2.78: by default the island with nothing open)
let menuStarted = false;
function menuStart() {
  if (menuStarted || typeof D !== 'object' || !D) return; menuStarted = true;
  const s = menuCfg().start, page = { study: 'study', fitness: 'training', friends: 'friends', you: 'profile' }[s];
  if (s === 'today' || s === 'card') { view = 'todaycard'; render(); }
  else if (page) { view = page; render(); }
  else { view = 'islands'; render(); }
}
// 2.85: three graphics levels (High: the real sun with shadows and reflections; Medium: simpler; Low: none)
function gfxPick() {
  const v = D.settings.lowQuality ? 'low' : D.settings.gfxMed ? 'medium' : 'high';
  return `<label class="row">Graphics <select data-mn="gfx">${[['high', 'High: real sun, shadows and reflections'], ['medium', 'Medium: simpler sun and water'], ['low', 'Low: no shadows, sun or weather']].map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="row">Boss fights <select data-mn="fightq">${[['auto', 'Auto: smooths itself on slow computers'], ['full', 'Full quality'], ['fast', 'Fast: for school computers']].map(([k, t]) => `<option value="${k}" ${(D.settings.fightQ || 'auto') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${typeof ccCalmPick === 'function' ? ccCalmPick() : ''}`;
}
// 2.103: which key rolls (roll.js has the list)
function rollPick() {
  const v = rollKey();
  return `<label class="row">Roll <select data-mn="rollkey">${ROLL_KEYS.map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
}
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset?.mn || !D) return;
  const k = el.dataset.mn;
  if (k === 'gfx') { D.settings.lowQuality = el.value === 'low'; D.settings.gfxMed = el.value === 'medium'; if (typeof applyQuality === 'function') applyQuality(); }
  else if (k === 'fightq') { if (el.value === 'auto') delete D.settings.fightQ; else D.settings.fightQ = el.value; delete D.settings.fightAuto; }
  else if (k === 'map2d') D.settings.map2d = el.checked;
  else if (k === 'rollkey') { if (el.value === 'tap') delete D.settings.rollKey; else D.settings.rollKey = el.value; }
  else return;
  save(); applyMenu(); render();
});

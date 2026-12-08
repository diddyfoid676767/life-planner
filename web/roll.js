'use strict';
/* The roll key and sprint rules for the Souls boss fights (souls.js). Split out of the old walk mode (removed in 2.126). */
const wkTyping = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
// ---------- the roll key (2.103), used by the Souls fights ----------
// Default: tap Shift to roll, hold Shift to sprint (like most Souls games). Settings can pick a key instead,
// and a mouse side button always rolls. ROLL_FROM skips the clip's slow crouch so the roll starts at once.
const ROLL_KEYS = [['tap', 'Tap Shift (hold Shift to sprint)'], ['c', 'C'], ['q', 'Q'], ['e', 'E'], ['x', 'X'], ['control', 'Ctrl']];
const ROLL_FROM = .06, ROLL_SHIFT = { at: 0, down: false, tap: .22 }; // tap: the longest press (s) that still counts as a tap
const rollKey = () => { const k = typeof D === 'object' && D && D.settings ? D.settings.rollKey : ''; return ROLL_KEYS.some(r => r[0] === k) ? k : 'tap'; };
const rollKbd = () => rollKey() === 'tap' ? 'tap <kbd>Shift</kbd>' : `<kbd>${ROLL_KEYS.find(r => r[0] === rollKey())[1]}</kbd>`;
// Shift sprints once it's held a moment (a quick tap is a roll); with another roll key it sprints at once
const sprintHeld = down => !!down && (rollKey() !== 'tap' || performance.now() - ROLL_SHIFT.at > ROLL_SHIFT.tap * 1000);
// the roll's speed over its length (0..1): full straight away, easing off into the get-up
const rollEase = p => p < .4 ? 1 : p > .85 ? 0 : 1 - (u => u * u * (3 - 2 * u))((p - .4) / .45);
const rollClipSpeed = time => (HERO.gltf?.animations.find(c => c.name === 'Roll')?.duration || 1.47) * (1 - ROLL_FROM) / time;
function rollNow() {
  if (typeof SO !== 'undefined' && SO && typeof soLive === 'function' && soLive()) { if (!SO.paused && !SO.cine) soAct('roll'); return true; }
  return false;
}
// the key's own times (when it was really pressed), so a slow frame between them can't turn a tap into a hold
addEventListener('keydown', e => { if (e.key === 'Shift' && !e.repeat) { ROLL_SHIFT.at = e.timeStamp || performance.now(); ROLL_SHIFT.down = true; } }, true);
addEventListener('keyup', e => {
  if (e.key !== 'Shift') return;
  const tap = ROLL_SHIFT.down && (e.timeStamp || performance.now()) - ROLL_SHIFT.at < ROLL_SHIFT.tap * 1000; ROLL_SHIFT.down = false;
  if (tap && rollKey() === 'tap') rollNow();
}, true);
addEventListener('keydown', e => {
  const rk = rollKey(); if (rk === 'tap' || e.repeat || e.metaKey || e.altKey || wkTyping(e.target) || e.key.toLowerCase() !== rk || (e.ctrlKey && rk !== 'control')) return;
  if (rollNow()) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener('mousedown', e => { if ((e.button === 3 || e.button === 4) && rollNow()) e.preventDefault(); }, true); // mouse side buttons
addEventListener('mouseup', e => { if (e.button === 3 || e.button === 4) e.preventDefault(); }, true); // and don't go back a page


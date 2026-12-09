'use strict';
/* Friends & Leaderboard page: your weekly card, who's leading each category,
   the leaderboards, races against the people just ahead of you, and your
   friends (found by username, or added with friend codes). */

function friendsCount() { return allFriendRows().length; }

function myWeekCard() {
  const r = myBoardRow(), lv = typeof solisLevel === 'function' ? solisLevel() : { n: 1 };
  const stat = (icon, v, label) => `<div class="fwstat"><span>${icon}</span><b>${v}</b><small>${label}</small></div>`;
  return `<div class="card fme"><div class="fme-top">${safeBadge(r.av, 96)}<div class="fme-name">
      <h2>${esc(D.settings.name || 'You')}${badgeTags(myBadges)}</h2>
      <div class="muted">${acct.signedIn ? `${atU(acct.username)}` : acct.configured && !ONLINE ? '<a href="#" data-act="friendsLogin">Log in to race friends</a>' : 'Just you for now'} · Level ${lv.n}</div></div></div>
    <div class="fwstats">${stat('📚', fmtMins(r.study.mins) || '0m', 'studied')}${stat('🏃', fmtMins(r.work.mins) || '0m', 'trained')}${stat('🔥', r.study.streak, 'day streak')}${stat('✦', r.study.trees, 'focus sessions')}</div></div>`;
}

function thisWeekRows() {
  const wk = mondayOf(today());
  return [myBoardRow(), ...allFriendRows().filter(f => f.week === wk)];
}
function friendCards() {
  const list = allFriendRows();
  if (!list.length) return '';
  const wk = mondayOf(today());
  return `<div class="fcards">${list.map(f => {
    const stale = f.week && f.week !== wk;
    return `<div class="fcard"><div class="fcard-av">${safeBadge(f.av, 64)}</div><div class="main"><b>${esc(f.name)}</b>${badgeTags(f.badges, true)}<div class="muted small-text">${f.user ? '@' + esc(f.user) : 'friend code'}</div>${f.user ? statusLine(f) : ''}
      <div class="fcard-stats"><span>📚 ${fmtMins(stale ? 0 : f.study?.mins) || '0m'}</span><span>🏃 ${fmtMins(stale ? 0 : f.work?.mins) || '0m'}</span><span>🔥 ${f.study?.streak || 0}</span></div></div>
      <div class="fcard-btns"><button class="btn small primary" data-act="friendCompare" data-id="${esc(f.id)}">Compare</button>${f.user ? `<button class="btn small" data-s2="friendView" data-id="${esc(f.id)}" title="See their study">✦</button>` : ''}${f.user && acct.signedIn ? `<button class="btn small" data-chat="dm" data-u="${esc(f.user)}" title="Message">💬</button>` : ''}${f.user ? `<button class="iconbtn" data-acct="unfriend" data-u="${esc(f.user)}" title="Remove">✕</button>` : `<button class="iconbtn" data-fact="remove" data-id="${esc(f.id)}" title="Remove">✕</button>`}</div></div>`;
  }).join('')}</div>`;
}
function compareFriend(id) {
  const f = allFriendRows().find(x => x.id === id); if (!f) return;
  const me = myBoardRow(), stale = f.week && f.week !== mondayOf(today());
  const rows = [
    ['📚 Study this week', r => r.study?.mins || 0, v => fmtMins(v) || '0m', true],
    ['🏃 Training this week', r => r.work?.mins || 0, v => fmtMins(v) || '0m', true],
    ['🔥 Study streak', r => r.study?.streak || 0, v => `${v}`],
    ['✦ Focus sessions', r => r.study?.trees || 0, v => `${v}`],
  ];
  let mine = 0, theirs = 0;
  const body = rows.map(([label, get, fmt, weekly]) => {
    const a = get(me), b = weekly && stale ? 0 : get(f), t = Math.max(1, a + b);
    if (a > b) mine++; else if (b > a) theirs++;
    return `<div class="cmp-row"><span class="cmp-v ${a > b ? 'win' : ''}">${fmt(a)}</span><div class="cmp-mid"><small>${label}</small><div class="cmp-bar"><i class="l" style="width:${(a / t * 100).toFixed(0)}%"></i><i class="r" style="width:${(b / t * 100).toFixed(0)}%"></i></div></div><span class="cmp-v r ${b > a ? 'win' : ''}">${fmt(b)}</span></div>`;
  }).join('');
  mform.innerHTML = `<h2>You vs ${esc(f.name)}</h2>
    <div class="cmp-head"><div>${safeBadge(me.av, 80)}<b>You</b><span class="cmp-score ${mine > theirs ? 'win' : ''}">${mine}</span></div><div class="cmp-vs">VS</div><div>${safeBadge(f.av, 80)}<b>${esc(f.name)}</b><span class="cmp-score ${theirs > mine ? 'win' : ''}">${theirs}</span></div></div>
    <div class="cmp">${body}</div>${friendBestsHtml(f)}
    <p class="muted small-text">${mine > theirs ? `You're winning ${mine} of ${rows.length} categories. Keep it up!` : mine < theirs ? `${esc(f.name)} leads ${theirs} categories. Time to catch up!` : 'Dead even. Next session decides it.'}${stale ? ' Their weekly numbers are from last week.' : ''}</p>
    <div class="modal-actions"><button type="button" class="btn primary" data-mact="cancel">Close</button></div>`;
  modal.showModal();
}

// fastest / strongest among your friends for one event
function athleticsBoardCard() {
  const rows = [{ me: true, name: 'You', av: avatarSpec(), b: myBests() }, ...allFriendRows().map(f => ({ name: f.name, av: f.av, b: f.raw?.fit?.b || {} }))];
  const evs = TESTS.filter(T => rows.some(r => r.b[T.id] != null));
  if (!evs.length) return `<div class="card"><div class="card-head"><h2>🏅 Athletics</h2></div><p class="muted small-text">Log results on Training, Athletics and they race your friends' here.</p></div>`;
  const T = evs.find(x => x.id === ui.lbEvent) || evs[0];
  const list = rows.filter(r => r.b[T.id] != null).sort((a, b) => T.lower ? a.b[T.id] - b.b[T.id] : b.b[T.id] - a.b[T.id]);
  return `<div class="card"><div class="card-head"><h2>🏅 Athletics</h2><select data-change="lbEvent">${evs.map(x => `<option value="${x.id}" ${x === T ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
    <ol class="lbath">${list.map((r, i) => { const rk = rankOf(testLevel(T, r.b[T.id]) ?? 0); return `<li class="${r.me ? 'me' : ''}"><span class="lbpos">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${safeBadge(r.av, 32)}<b>${esc(r.name)}</b><span style="flex:1"></span>${rankTag(rk)}<b class="lbv">${fmtTest(T, r.b[T.id])}</b></li>`; }).join('')}</ol></div>`;
}


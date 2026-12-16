import { parseQuestions, merge, toRow, normalise, COLUMNS, TRACKS, TRACK_BLURB } from './content.js';
import { levelNums, levelName, levelLabel, levelDays, PHASE_FOR_SKILL } from './tracks.js';
import * as E from './engine.js';
import * as S from './store.js';
import { toCSV, parseCSV } from './csv.js';
import { runCode } from './runner.js';
import * as C from './cloud.js';
import { codeforcesLevel, leetcodeLevel, leetcodeAvailable } from './external.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = () => $('#view');
const AVATARS = { 'purple-pebble': 'Purple Pebble', 'orange-capsule': 'Orange Capsule', 'blue-gem': 'Blue Gem', 'pink-capsule': 'Pink Capsule', 'green-orb': 'Green Orb', 'teal-arch': 'Teal Arch' };
const avatar = () => { const a = S.load('da.avatar', 'purple-pebble'); return AVATARS[a] ? a : 'purple-pebble'; };
const shellIcon = '<img src="assets/rewards/shell.svg" alt="" width="26" height="26">';
// The first line of a question is prose; anything after it is code or a
// sample pattern, shown in a code block.
const questionHtml = text => {
  const i = text.indexOf('\n');
  return i < 0 ? `<p class="question">${esc(text)}</p>` : `<p class="question">${esc(text.slice(0, i))}</p><pre class="snippet">${esc(text.slice(i + 1))}</pre>`;
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const state = { questions: [], progress: S.loadProgress(), user: null, admin: false, current: null };

// ---------- content ----------
const CLOUD_CACHE = 'da.cloudQuestions.v1';

async function loadContent() {
  const text = await (await fetch('content/questions.csv')).text();
  const bundled = parseQuestions(text).questions;
  const cached = S.load(CLOUD_CACHE, { at: 0, rows: [] });
  const fromRows = rows => rows.map(normalise).filter(q => typeof q !== 'string');
  state.questions = merge(bundled, fromRows(cached.rows));
  if (C.cloudEnabled() && Date.now() - cached.at > 6 * 3600 * 1000) {
    C.fetchCloudQuestions().then(rows => {
      const good = fromRows(rows);
      if (rows.length && !good.length) return; // a bad upload never blanks the app
      S.save(CLOUD_CACHE, { at: Date.now(), rows });
      state.questions = merge(bundled, good);
    }).catch(() => {});
  }
}

function persist() { S.saveProgress(state.progress); }

// ---------- router ----------
const routes = {
  '': home, 'q': continueScreen, 'path': pathScreen, 'lesson': lessonScreen, 'progress': progressScreen, 'groups': groupsScreen,
  'teacher': teacherScreen, 'admin': adminScreen, 'settings': settingsScreen,
};

function route() {
  const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  (routes[name] || home)(...args.map(decodeURIComponent));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#/${name}` || (name === '' && a.getAttribute('href') === '#/')));
}

// ---------- home ----------
function home() {
  const p = state.progress;
  const today = E.todayStats(p);
  const st = E.streak(p);
  const cards = Object.keys(TRACKS).map(track => {
    const lvl = E.unlockedLevel(state.questions, p, track);
    const path = E.lessonPath(state.questions, p, track);
    const lessonsDone = path.filter(l => l.state === 'done').length;
    const cur = E.currentLesson(state.questions, p, track);
    return `
      <a class="card track" href="#/path/${track}" aria-label="${TRACKS[track]}: open the path">
        <div class="track-head"><h2>${TRACKS[track]}</h2><span class="pill">${esc(levelLabel(track, lvl))}</span></div>
        <p class="muted">${TRACK_BLURB[track]}</p>
        <div class="bar"><span style="width:${path.length ? 100 * lessonsDone / path.length : 0}%"></span></div>
        <div class="track-foot"><span class="muted">${lessonsDone} of ${path.length} lessons done${cur ? ` · next: lesson ${cur.number}` : ''}</span><span class="chev" aria-hidden="true">›</span></div>
      </a>`;
  }).join('');
  view().innerHTML = `
    <section class="hero">
      <div class="streak ${today.streakSafe ? 'safe' : ''}">
        <span class="big">${st}</span><span>day streak</span>
      </div>
      <div style="flex:1">
        <p class="goal">${today.solved >= today.goal ? `${today.solved} solved today · goal met` : `${today.solved} of ${today.goal} solved today`}</p>
        <p class="muted">${today.streakSafe ? 'Streak kept for today. Keep going if you like.' : 'Solve one question to keep your streak.'}</p>
        <span class="shells" title="Shells">${shellIcon}${E.shells(state.questions, p)}</span>
      </div>
      <a href="#/settings" aria-label="Change avatar"><img class="avatar" src="assets/avatars/${avatar()}.svg" alt="${AVATARS[avatar()]}"></a>
    </section>
    <div class="week card">${E.week(p).map(d => `<div class="day ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}"><span class="day-dot">${d.done ? '✓' : ''}</span><span>${d.label}</span></div>`).join('')}</div>
    ${cards}`;
}

// ---------- path ----------
const LOCK = '<svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><rect x="2" y="9" width="16" height="12" rx="3" fill="#b9b4cf"/><path d="M6 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="#b9b4cf" stroke-width="3"/></svg>';
const STAR = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#fff"/></svg>';
const topicsOf = l => [...new Set(l.questions.map(q => q.topic))].slice(0, 2).join(' · ');

function pathScreen(track) {
  if (!TRACKS[track]) return home();
  const nodes = E.lessonPath(state.questions, state.progress, track);
  const max = E.unlockedLevel(state.questions, state.progress, track);
  const status = E.levelStatus(state.questions, state.progress, track);
  const done = nodes.filter(n => n.state === 'done').length;
  let html = '', i = 0;
  for (const level of levelNums(track)) {
    const items = nodes.filter(n => n.level === level);
    if (!items.length) continue;
    const locked = level > max;
    html += `<div class="stage ${locked ? 'locked' : ''} ${status[level].done ? 'cleared' : ''}">
      <div class="stage-head">${track === 'aptitude' ? `<img class="stage-badge" src="assets/badges/level-${level}.webp" alt="Level ${level} badge">` : `<span class="stage-num">${level}</span>`}<div><b>${esc(levelName(track, level))}</b>${levelDays(track, level) ? ` <span class="days">${levelDays(track, level)}</span>` : ''}<br><span class="muted">${locked ? `Finish ${esc(levelName(track, level - 1))} to unlock` : `${items.filter(n => n.state === 'done').length} of ${items.length} lessons done${status[level].done ? ' · cleared' : ''}`}</span></div></div>
      <ol class="trail">${items.map(n => {
        const offset = [0, 1, 2, 1, 0, -1, -2, -1][i++ % 8];
        const label = n.state === 'done' ? STAR : n.state === 'locked' ? LOCK : String(n.number);
        const sub = n.state === 'current' ? `<span class="node-count">${n.solved} of ${n.questions.length}</span>` : '';
        const inner = `<span class="dot" style="--p:${n.solved / n.questions.length}">${label}</span><span class="node-topic">Lesson ${n.number}<br>${esc(topicsOf(n))}</span>${sub}`;
        return `<li class="node ${n.state}" style="--x:${offset}">${n.state === 'locked' ? `<span class="node-btn" aria-label="Lesson ${n.number}, locked">${inner}</span>` : `<a class="node-btn" href="#/lesson/${track}/${n.key}" aria-label="Lesson ${n.number}${n.state === 'done' ? ', done, practise again' : ''}">${inner}</a>`}</li>`;
      }).join('')}</ol>
    </div>`;
  }
  const cur = E.currentLesson(state.questions, state.progress, track);
  view().innerHTML = `
    <div class="q-head"><a href="#/" class="back">← Home</a><span class="pill">${done} of ${nodes.length} lessons</span></div>
    <h1>${TRACKS[track]}</h1>
    <p class="muted">${TRACK_BLURB[track]}</p>
    <div class="path">${html}</div>
    ${cur ? `<div class="sticky-cta"><a class="button primary block" href="#/lesson/${track}/${cur.key}">${cur.solved ? 'Continue' : 'Start'} lesson ${cur.number}</a></div>` : ''}`;
  const node = view().querySelector('.node.current');
  if (node) node.scrollIntoView({ block: 'center' });
}

// "Continue" from home: open the current lesson.
function continueScreen(track) {
  const cur = TRACKS[track] && E.currentLesson(state.questions, state.progress, track);
  location.replace(cur ? `#/lesson/${track}/${cur.key}` : `#/path/${track}`);
}

// ---------- lesson ----------
// A lesson plays its questions one after another. A wrong answer sends the
// question to the back of the lesson, so the lesson ends only when every
// question has been answered correctly. Done lessons can be replayed.
function lessonScreen(track, key) {
  const node = TRACKS[track] && E.lessonPath(state.questions, state.progress, track).find(l => l.key === key);
  if (!node || node.state === 'locked') { location.replace(`#/path/${track || ''}`); return; }
  const s = state.session;
  if (!s || s.track !== track || s.key !== key || !s.queue.length) {
    const review = node.state === 'done';
    const queue = node.questions.filter(q => review || !state.progress.solved[q.id]).map(q => q.id);
    state.session = { track, key, number: node.number, level: node.level, review, queue, total: queue.length, results: [], levelUp: null };
  }
  renderStep();
}

function lessonHead() {
  const s = state.session;
  const doneCount = s.total - s.queue.length;
  return `
    <div class="q-head">
      <a href="#/path/${s.track}" class="back">← Path</a>
      <span class="pill">Lesson ${s.number} · ${esc(levelName(s.track, s.level))}${s.review ? ' · practice' : ''}</span>
    </div>
    <div class="q-progress"><span>${TRACKS[s.track]}</span><span>${doneCount} of ${s.total}</span></div>
    <div class="bar lesson"><span style="width:${s.total ? 100 * doneCount / s.total : 0}%"></span></div>`;
}

function renderStep() {
  const s = state.session;
  if (!s.queue.length) return lessonComplete();
  const q = state.questions.find(x => x.id === s.queue[0]);
  if (!q) { s.queue.shift(); return renderStep(); }
  state.current = { q, openedAt: Date.now(), tries: 0, done: false };
  const again = s.results.some(r => r.qid === q.id);
  const head = lessonHead() + (again ? '<p class="muted">Back again: you missed this one earlier in the lesson.</p>' : '');
  if (q.type === 'mcq') {
    view().innerHTML = `${head}
      <article class="card">
        ${questionHtml(q.question)}
        <div class="options">${q.options.map((o, i) => `<button class="option" data-letter="${String.fromCharCode(65 + i)}"><b>${String.fromCharCode(65 + i)}</b> ${esc(o)}</button>`).join('')}</div>
        <div id="feedback"></div>
      </article>`;
    view().querySelectorAll('.option').forEach(b => b.addEventListener('click', () => answerMcq(b)));
  } else {
    view().innerHTML = `${head}
      <article class="card">
        ${questionHtml(q.question)}
        <p class="muted">Write JavaScript. Your function is checked against ${q.tests.length} test cases on your device.</p>
        <textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(S.load('da.draft.' + q.id, q.starterCode))}</textarea>
        <div class="row"><button id="run" class="primary">Run tests</button><button id="hint" class="ghost">Hint</button><button id="skip" class="ghost">Skip for now</button></div>
        <div id="feedback"></div>
      </article>`;
    const ta = $('#code');
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab') { e.preventDefault(); const st = ta.selectionStart; ta.setRangeText('  ', st, ta.selectionEnd, 'end'); }
    });
    ta.addEventListener('input', () => S.save('da.draft.' + q.id, ta.value));
    $('#run').addEventListener('click', answerCode);
    $('#hint').addEventListener('click', () => { $('#feedback').innerHTML = `<p class="hint">${esc(q.explanation)}</p>`; });
    $('#skip').addEventListener('click', () => {
      if (s.queue.length > 1) s.queue.push(s.queue.shift());
      else { location.hash = `#/path/${s.track}`; return; }
      renderStep();
    });
  }
  window.scrollTo(0, 0);
}

function finish(correct) {
  const cur = state.current;
  const s = state.session;
  const before = E.unlockedLevel(state.questions, state.progress, cur.q.track);
  const { progress, attempt } = E.recordAttempt(state.questions, state.progress, cur.q, {
    correct, timeMs: Date.now() - cur.openedAt, tries: cur.tries,
  });
  state.progress = progress;
  persist();
  C.shareAttempt(attempt);
  s.results.push(attempt);
  const after = E.unlockedLevel(state.questions, state.progress, cur.q.track);
  if (after > before) s.levelUp = after;
  // Correct: the question leaves the lesson. Wrong: it goes to the back.
  const id = s.queue.shift();
  if (!correct) s.queue.push(id);
}

function continueButton(label = 'Continue') {
  return `<div class="row"><button class="primary block" id="continue">${label}</button></div>`;
}

function bindContinue() {
  const b = $('#continue');
  if (b) { b.addEventListener('click', renderStep); b.focus({ preventScroll: true }); }
}

function answerMcq(btn) {
  const cur = state.current;
  if (cur.done) return;
  cur.tries++;
  cur.done = true;
  const correct = E.checkMcq(cur.q, btn.dataset.letter);
  view().querySelectorAll('.option').forEach(b => {
    b.disabled = true;
    if (b.dataset.letter === cur.q.answer) b.classList.add('right');
  });
  if (!correct) btn.classList.add('wrong');
  finish(correct);
  $('#feedback').innerHTML = `
    <p class="${correct ? 'ok' : 'bad'}">${correct ? 'Correct.' : `Not quite. The answer is ${cur.q.answer}. This one comes back later in the lesson.`}</p>
    <p class="explain">${esc(cur.q.explanation)}</p>
    ${continueButton()}`;
  bindContinue();
}

async function answerCode() {
  const cur = state.current;
  const btn = $('#run');
  btn.disabled = true; btn.textContent = 'Running…';
  cur.tries++;
  const res = await runCode($('#code').value, cur.q.functionName, cur.q.tests);
  btn.disabled = false; btn.textContent = 'Run tests';
  const passed = res.results.filter(r => r.pass).length;
  const all = !res.error && passed === cur.q.tests.length;
  let html = res.error ? `<p class="bad">${esc(res.error)}</p>` :
    `<p class="${all ? 'ok' : 'bad'}">${passed} of ${cur.q.tests.length} tests passed.</p>
     <ul class="tests">${res.results.map(r => `<li class="${r.pass ? 'ok' : 'bad'}">${r.pass ? 'Pass' : 'Fail'}: ${esc(cur.q.functionName)}(${esc(r.args.map(a => JSON.stringify(a)).join(', '))})
       ${r.pass ? '' : r.error ? `<br><span class="muted">error: ${esc(r.error)}</span>` : 'output' in r
         ? `<div class="cmp"><div><span class="muted">expected</span><pre>${esc(r.output)}</pre></div><div><span class="muted">you printed</span><pre>${esc(r.printed || '(nothing)')}</pre></div></div>`
         : `<br><span class="muted">expected ${esc(JSON.stringify(r.expected))}, got ${esc(JSON.stringify(r.got))}</span>`}</li>`).join('')}</ul>`;
  if (res.logs?.length) html += `<pre class="logs">${esc(res.logs.join('\n'))}</pre>`;
  if (all && !cur.done) {
    cur.done = true;
    finish(true);
    ['run', 'skip', 'hint'].forEach(id => $('#' + id)?.remove());
    html += continueButton();
  }
  $('#feedback').innerHTML = html;
  bindContinue();
}

function lessonComplete() {
  const s = state.session;
  const sum = E.summary(s.results);
  const today = E.todayStats(state.progress);
  const st = E.streak(state.progress);
  const next = E.currentLesson(state.questions, state.progress, s.track);
  const earned = s.results.filter(r => r.correct).length && !s.review ? new Set(s.results.filter(r => r.correct).map(r => r.qid)).size * E.SHELLS_PER_SOLVE + E.SHELLS_PER_LESSON : 0;
  const badge = E.unseenStreakBadge(state.progress);
  if (badge) { state.progress.badgesSeen = [...(state.progress.badgesSeen || []), `streak-${badge}`]; persist(); }
  state.session = null;
  view().innerHTML = `
    <section class="complete">
      <div class="chest" id="chest"><img class="closed" src="assets/rewards/chest-daily-closed.svg" alt=""><img class="open" src="assets/rewards/chest-daily-open.svg" alt=""></div>
      <h1>${s.review ? 'Practice done' : 'Lesson complete'}</h1>
      <p class="muted">${TRACKS[s.track]} · Lesson ${s.number} · ${esc(levelLabel(s.track, s.level))}</p>
      ${earned ? `<p class="reward">+${earned} <img src="assets/rewards/shell.svg" alt="shells"> shells</p>` : ''}
      ${badge ? `<div class="new-badge"><img src="assets/badges/streak-${badge}.webp" alt=""><h3>New badge: ${badge}-day streak</h3><p class="muted">${badge} days in a row. Keep it glowing.</p></div>` : ''}
      ${s.levelUp ? `${s.track === 'aptitude' ? `<img class="stage-badge" style="width:96px;height:96px" src="assets/badges/level-${s.levelUp}.webp" alt="">` : ''}<p class="levelup">${esc(levelName(s.track, s.levelUp - 1))} cleared. ${esc(levelLabel(s.track, s.levelUp))} unlocked.</p>` : ''}
      <div class="stats card">
        <div><b>${sum.accuracy}%</b><span>first-try accuracy</span></div>
        <div><b>${sum.avgTimeSec}s</b><span>average time</span></div>
        <div><b>${st}</b><span>day streak</span></div>
      </div>
      <p class="muted">${today.solved} solved today${today.streakSafe ? ' · streak kept' : ''}</p>
      ${next ? `<a class="button primary block" href="#/lesson/${s.track}/${next.key}">Next: lesson ${next.number}</a>` : `<p class="ok">You've finished every lesson here. New ones appear as questions are added.</p>`}
      <a class="button ghost block" href="#/path/${s.track}">Back to the path</a>
    </section>`;
  setTimeout(() => $('#chest')?.classList.add('opened'), 900);
}

// ---------- progress ----------
function progressScreen() {
  const p = state.progress;
  const sections = Object.keys(TRACKS).map(track => {
    const status = E.levelStatus(state.questions, p, track);
    const max = E.unlockedLevel(state.questions, p, track);
    const s = E.summary(p.attempts.filter(a => a.track === track));
    const topics = {};
    for (const a of p.attempts.filter(a => a.track === track)) {
      topics[a.topic] ??= { n: 0, ok: 0 };
      topics[a.topic].n++; if (a.correct) topics[a.topic].ok++;
    }
    return `
      <article class="card">
        <h2>${TRACKS[track]}</h2>
        <div class="stats">
          <div><b>${s.solved}</b><span>solved</span></div>
          <div><b>${s.accuracy}%</b><span>first-try accuracy</span></div>
          <div><b>${s.avgTimeSec}s</b><span>average time</span></div>
        </div>
        ${levelNums(track).map(l => `
          <div class="level-row ${l > max ? 'locked' : ''}">
            <span>${esc(levelLabel(track, l))}</span>
            <span>${l > max ? 'Locked' : `${status[l].solved}/${status[l].total}${status[l].done ? ' · done' : ''}`}</span>
          </div>`).join('')}
        ${Object.keys(topics).length ? `<h3>By topic</h3>${Object.entries(topics).map(([t, v]) => `<div class="level-row"><span>${esc(t)}</span><span>${v.ok}/${v.n} correct</span></div>`).join('')}` : ''}
      </article>`;
  }).join('');
  view().innerHTML = `
    <section class="hero">
      <div class="streak safe"><span class="big">${E.streak(p)}</span><span>day streak</span></div>
      <div><p class="goal">Best streak: ${plural(E.bestStreak(p), 'day')}</p><p class="muted">${plural(E.correctDays(p).size, 'day')} with at least one solve</p></div>
    </section>
    <article class="card">
      <h2>Streak badges</h2>
      <div class="badge-shelf">${E.STREAK_BADGES.map(d => `<div class="${E.earnedStreakBadges(p).includes(d) ? '' : 'locked'}"><img src="assets/badges/streak-${d}.webp" alt="${d}-day streak badge${E.earnedStreakBadges(p).includes(d) ? '' : ', not earned yet'}" loading="lazy"><br>${d} days</div>`).join('')}</div>
    </article>
    ${sections}`;
}

// ---------- groups (learner + teacher) ----------
async function groupsScreen() {
  if (!C.cloudEnabled()) {
    view().innerHTML = `<article class="card"><h2>Groups</h2><p class="muted">Groups need the cloud setup (Firebase) described in docs/SETUP.md. Everything else works without it.</p></article>`;
    return;
  }
  const user = state.user;
  if (!user) {
    view().innerHTML = `<article class="card"><h2>Groups</h2>
      <p>Join your teacher's group so they can see your progress, or create a group if you teach.</p>
      <p class="muted">You only need to sign in for groups. Your practice works without an account.</p>
      <button class="primary" id="signin">Sign in with Google</button></article>`;
    $('#signin').addEventListener('click', () => C.signIn().catch(e => alert(e.message)));
    return;
  }
  view().innerHTML = `<p class="muted">Loading…</p>`;
  const mine = await C.teacherGroups().catch(() => []);
  const joined = C.joinedGroups();
  view().innerHTML = `
    <article class="card">
      <h2>Join a group</h2>
      <form id="join" class="row"><input name="code" placeholder="Group code, e.g. K7Q2MX" maxlength="6" required><button class="primary">Join</button></form>
      ${joined.length ? `<h3>Your groups</h3>${joined.map(g => `<div class="level-row"><span>${esc(g.name)}</span><button class="ghost small" data-leave="${g.id}">Leave</button></div>`).join('')}` : ''}
      <p class="muted">Your teacher sees which questions you solve, how long you take and your streak. Nothing else.</p>
    </article>
    <article class="card">
      <h2>Teach a group</h2>
      <form id="create" class="row"><input name="name" placeholder="Group name, e.g. Batch 12 Dharamshala" required><button class="primary">Create</button></form>
      ${mine.map(g => `<a class="level-row link" href="#/teacher/${g.id}"><span>${esc(g.name)}</span><span>Code <b>${esc(g.code)}</b> →</span></a>`).join('')}
    </article>
    ${state.admin ? `<a class="card link" href="#/admin">Admin: questions and data →</a>` : ''}
    <p class="muted center">Signed in as ${esc(user.email)} · <a href="#" id="signout">Sign out</a></p>`;
  $('#join').addEventListener('submit', async e => {
    e.preventDefault();
    try { const g = await C.joinGroup(e.target.code.value); await C.flushAttempts(); alert(`Joined ${g.name}.`); groupsScreen(); }
    catch (err) { alert(err.message); }
  });
  $('#create').addEventListener('submit', async e => {
    e.preventDefault();
    try { const g = await C.createGroup(e.target.name.value.trim()); location.hash = `#/teacher/${g.id}`; }
    catch (err) { alert(err.message); }
  });
  view().querySelectorAll('[data-leave]').forEach(b => b.addEventListener('click', async () => { await C.leaveGroup(b.dataset.leave); groupsScreen(); }));
  $('#signout').addEventListener('click', e => { e.preventDefault(); C.signOut(); });
}

let chartLib = null;
async function charts() {
  chartLib ??= import('https://cdn.jsdelivr.net/npm/chart.js@4.4.1/auto/+esm').then(m => m.default);
  return chartLib;
}

async function teacherScreen(gid) {
  view().innerHTML = `<p class="muted">Loading group…</p>`;
  let data, group;
  try {
    group = (await C.teacherGroups()).find(g => g.id === gid);
    if (!group) throw new Error('Only the teacher of this group can see it.');
    data = await C.groupData(gid);
  } catch (e) { view().innerHTML = `<article class="card"><p class="bad">${esc(e.message)}</p></article>`; return; }
  const { members, attempts } = data;
  const byUser = new Map(members.map(m => [m.uid, { ...m, attempts: [] }]));
  for (const a of attempts) { if (!byUser.has(a.uid)) byUser.set(a.uid, { uid: a.uid, name: a.name, attempts: [] }); byUser.get(a.uid).attempts.push(a); }
  const rows = [...byUser.values()].map(m => {
    const days = new Set(m.attempts.filter(a => a.correct).map(a => a.day));
    const prog = { attempts: m.attempts.map(a => ({ ...a })) };
    const s = E.summary([...m.attempts].sort((a, b) => a.ts - b.ts));
    const lastTs = Math.max(0, ...m.attempts.map(a => a.ts));
    const lvl = t => Math.max(0, ...m.attempts.filter(a => (a.track === t || (t === 'code' && a.type === 'code')) && a.correct).map(a => a.level));
    return { ...m, ...s, streak: E.streak(prog), activeDays: days.size, last: lastTs ? new Date(lastTs).toLocaleDateString() : '—', aptLevel: lvl('aptitude'), dsaLevel: lvl('dsa'), codeLevel: lvl('code') };
  }).sort((a, b) => b.solved - a.solved);

  // Solves per day for the last 14 days.
  const labels = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); labels.push(E.dayKey(d)); }
  const perDay = labels.map(k => attempts.filter(a => a.day === k && a.correct).length);
  const activePerDay = labels.map(k => new Set(attempts.filter(a => a.day === k).map(a => a.uid)).size);
  const topics = {};
  for (const a of attempts) { topics[a.topic] ??= { n: 0, ok: 0, t: 0 }; topics[a.topic].n++; if (a.correct) { topics[a.topic].ok++; topics[a.topic].t += a.timeMs; } }
  const topicNames = Object.keys(topics).sort();

  view().innerHTML = `
    <div class="q-head"><a href="#/groups" class="back">← Groups</a><span class="pill">Code ${esc(group.code)}</span></div>
    <h1>${esc(group.name)}</h1>
    <div class="stats card">
      <div><b>${members.length}</b><span>learners</span></div>
      <div><b>${attempts.filter(a => a.correct).length}</b><span>solves</span></div>
      <div><b>${new Set(attempts.filter(a => a.day === E.dayKey()).map(a => a.uid)).size}</b><span>active today</span></div>
    </div>
    <article class="card"><h2>Last 14 days</h2><canvas id="c-days" height="180"></canvas></article>
    <article class="card"><h2>Accuracy by topic</h2><canvas id="c-topics" height="${Math.max(160, topicNames.length * 26)}"></canvas></article>
    <article class="card">
      <div class="track-head"><h2>Learners</h2><button class="ghost small" id="export">Export CSV</button></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Name</th><th>Solved</th><th>Accuracy</th><th>Avg time</th><th>Streak</th><th>Aptitude</th><th>Concepts</th><th>Coding</th><th>Last active</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td>${r.solved}</td><td>${r.accuracy}%</td><td>${r.avgTimeSec}s</td><td>${r.streak}</td><td>${r.aptLevel || '—'}</td><td>${r.dsaLevel || '—'}</td><td>${r.codeLevel || '—'}</td><td>${r.last}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">No learners yet. Share the code above.</td></tr>'}</tbody>
      </table></div>
    </article>`;
  $('#export').addEventListener('click', () => {
    const cols = ['name', 'uid', 'qid', 'track', 'level', 'topic', 'type', 'correct', 'timeMs', 'tries', 'day', 'ts'];
    S.download(new Blob([toCSV(attempts, cols)], { type: 'text/csv' }), `${group.name.replace(/[^\w -]/g, '')} attempts.csv`);
  });
  try {
    const Chart = await charts();
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--accent').trim(), accent2 = css.getPropertyValue('--accent-2').trim();
    new Chart($('#c-days'), {
      data: { labels: labels.map(l => l.slice(5)), datasets: [
        { type: 'bar', label: 'Questions solved', data: perDay, backgroundColor: accent },
        { type: 'line', label: 'Learners active', data: activePerDay, borderColor: accent2, backgroundColor: accent2, yAxisID: 'y1' },
      ] },
      options: { responsive: true, scales: { y: { beginAtZero: true }, y1: { beginAtZero: true, position: 'right', grid: { display: false }, ticks: { precision: 0 } } } },
    });
    new Chart($('#c-topics'), {
      type: 'bar',
      data: { labels: topicNames, datasets: [{ label: '% correct', data: topicNames.map(t => Math.round(100 * topics[t].ok / topics[t].n)), backgroundColor: accent }] },
      options: { indexAxis: 'y', responsive: true, scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false },
        tooltip: { callbacks: { afterLabel: c => { const t = topics[topicNames[c.dataIndex]]; return `${t.n} attempts, avg ${t.ok ? Math.round(t.t / t.ok / 1000) : 0}s when correct`; } } } } },
    });
  } catch { /* charts need the network the first time */ }
}

// ---------- admin ----------
async function adminScreen() {
  if (!state.admin) {
    view().innerHTML = `<article class="card"><h2>Admin</h2><p class="muted">Only admins can open this page. An admin is added in the Firebase console (see docs/SETUP.md).</p></article>`;
    return;
  }
  const counts = Object.keys(TRACKS).map(t => `${TRACKS[t]}: ${levelNums(t).map(l => `${l}: ${state.questions.filter(q => q.track === t && q.level === l).length}`).join(', ')}`).join('<br>');
  view().innerHTML = `
    <article class="card">
      <h2>Questions</h2>
      <p class="muted">${counts}</p>
      <div class="row"><button class="ghost" id="export-q">Export all questions (CSV)</button><button class="ghost" id="template">Download template</button></div>
    </article>
    <article class="card">
      <h2>Bulk upload</h2>
      <p>Upload a CSV with the columns: <code>${COLUMNS.join(', ')}</code>. A row with an existing id replaces that question. Keep ids stable: progress is saved against them.</p>
      <p class="muted">Tip: keep questions in a Google Sheet and use File → Download → CSV.</p>
      <input type="file" id="file" accept=".csv,text/csv">
      <div id="preview"></div>
    </article>`;
  $('#export-q').addEventListener('click', () => S.download(new Blob([toCSV(state.questions.map(toRow), COLUMNS)], { type: 'text/csv' }), 'questions.csv'));
  $('#template').addEventListener('click', () => S.download(new Blob([toCSV([
    { id: 1001, track: 'aptitude', topic: 'Percentages', level: 1, type: 'mcq', question: 'What is 10% of 50?', options: '5|10|15|20', answer: 'A', explanation: '50 ÷ 10 = 5.' },
    { id: 1002, track: 'dsa', topic: 'Arrays', level: 1, type: 'code', question: 'Return the largest number in nums.', explanation: 'Track the biggest so far.', function_name: 'maxOf', starter_code: 'function maxOf(nums) {\n}', tests: '[{"args":[[1,5,3]],"expected":5}]' },
  ], COLUMNS)], { type: 'text/csv' }), 'questions-template.csv'));
  $('#file').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    const { questions, errors } = parseQuestions(await file.text());
    const existing = new Set(state.questions.map(q => q.id));
    const updates = questions.filter(q => existing.has(q.id)).length;
    $('#preview').innerHTML = `
      <p>${questions.length} valid rows: ${questions.length - updates} new, ${updates} replacing existing.</p>
      ${errors.length ? `<p class="bad">${errors.length} rows have problems and will be skipped:</p><ul class="errors">${errors.slice(0, 30).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${questions.length ? '<button class="primary" id="confirm">Upload</button>' : ''}`;
    const confirm = $('#confirm');
    if (confirm) confirm.addEventListener('click', async () => {
      confirm.disabled = true; confirm.textContent = 'Uploading…';
      try {
        await C.uploadQuestions(questions.map(toRow));
        S.save(CLOUD_CACHE, { at: 0, rows: [] });
        await loadContent();
        const rows = await C.fetchCloudQuestions();
        S.save(CLOUD_CACHE, { at: Date.now(), rows });
        state.questions = merge(state.questions, rows.map(normalise).filter(q => typeof q !== 'string'));
        $('#preview').innerHTML = `<p class="ok">Uploaded ${questions.length} questions. Learners get them the next time they open the app.</p>`;
      } catch (err) { $('#preview').innerHTML = `<p class="bad">${esc(err.message)}</p>`; }
    });
  });
}

// ---------- settings ----------
function settingsScreen() {
  const p = state.progress;
  view().innerHTML = `
    <article class="card">
      <h2>Your avatar</h2>
      <div class="avatar-pick">${Object.entries(AVATARS).map(([k, n]) => `<button data-avatar="${k}" class="${avatar() === k ? 'chosen' : ''}"><img src="assets/avatars/${k}.svg" alt="">${n}</button>`).join('')}</div>
    </article>
    <article class="card">
      <h2>Start at your level</h2>
      <p class="muted">Already practise on a coding site? We can unlock DSA levels in both DSA sections from your profile. It never moves you down.</p>
      <form id="cf" class="row"><input name="h" placeholder="Codeforces handle" required><button class="primary">Check</button></form>
      ${leetcodeAvailable() ? `<form id="lc" class="row"><input name="h" placeholder="LeetCode username" required><button class="primary">Check</button></form>` : ''}
      <p id="ext-result"></p>
      <h3>Or skip ahead yourself</h3>
      ${Object.keys(TRACKS).map(t => { const cur = E.unlockedLevel(state.questions, p, t); return `<div class="level-row"><span>${TRACKS[t]}</span><select data-track="${t}">${levelNums(t).map(l => `<option value="${l}" ${cur === l ? 'selected' : ''} ${l < cur ? 'disabled' : ''}>${esc(levelLabel(t, l))}</option>`).join('')}</select></div>`; }).join('')}
    </article>
    <article class="card">
      <h2>Back up your progress</h2>
      <p class="muted">Your progress lives in this browser. Save a file to move it to another device.</p>
      <div class="row"><button class="ghost" id="backup">Save backup file</button><label class="button ghost">Restore from file<input type="file" id="restore" accept=".json" hidden></label></div>
    </article>
    <p class="muted center">Free, no ads, works offline. <a href="privacy.html">Privacy</a></p>`;
  const setStart = (track, level, detail) => {
    const cur = E.unlockedLevel(state.questions, state.progress, track);
    const phase = PHASE_FOR_SKILL[level] || 1;
    for (const t of ['dsa', 'code']) if (phase > E.unlockedLevel(state.questions, state.progress, t)) state.progress.startLevel[t] = phase;
    persist();
    const now = E.unlockedLevel(state.questions, state.progress, 'dsa');
    $('#ext-result').innerHTML = `<span class="ok">${esc(detail)} → both DSA sections open from ${esc(levelLabel('dsa', now))}.</span>`;
  };
  $('#cf').addEventListener('submit', async e => {
    e.preventDefault(); $('#ext-result').textContent = 'Checking…';
    try { const r = await codeforcesLevel(e.target.h.value.trim()); setStart('dsa', r.level, `Codeforces ${r.detail}`); }
    catch (err) { $('#ext-result').innerHTML = `<span class="bad">${esc(err.message)}</span>`; }
  });
  $('#lc')?.addEventListener('submit', async e => {
    e.preventDefault(); $('#ext-result').textContent = 'Checking…';
    try { const r = await leetcodeLevel(e.target.h.value.trim()); setStart('dsa', r.level, `LeetCode ${r.detail}`); }
    catch (err) { $('#ext-result').innerHTML = `<span class="bad">${esc(err.message)}</span>`; }
  });
  view().querySelectorAll('select[data-track]').forEach(s => s.addEventListener('change', () => {
    state.progress.startLevel[s.dataset.track] = Math.max(Number(s.value), state.progress.startLevel[s.dataset.track] || 1);
    persist();
    settingsScreen();
  }));
  view().querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => { S.save('da.avatar', b.dataset.avatar); settingsScreen(); }));
  $('#backup').addEventListener('click', () => S.exportProgressFile(state.progress));
  $('#restore').addEventListener('change', async e => {
    try { state.progress = await S.importProgressFile(e.target.files[0]); persist(); alert('Progress restored.'); location.hash = '#/'; }
    catch (err) { alert(err.message); }
  });
}

// ---------- start ----------
async function start() {
  await loadContent();
  window.addEventListener('hashchange', route);
  route();
  C.onUser(async user => {
    state.user = user;
    state.admin = user ? await C.isAdmin() : false;
    if (user) C.flushAttempts();
    const name = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (['groups', 'admin', 'teacher'].includes(name)) route();
  });
  window.addEventListener('online', () => C.flushAttempts());
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

start();

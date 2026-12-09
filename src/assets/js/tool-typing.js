// The typing test page: timed tests, practice lessons, a Lok Sewa exam mode and your own text,
// in English, Nepali Unicode Traditional, Preeti, or with your own Nepali keyboard.
// All counting is done by lib/typing.js; this file is the screen and the keyboard handling.
import { ROWS, charForKeyEvent } from './lib/keyboard.js';
import { LAYOUTS, keysFor, outputFor, keyFace, keyInfo, score, marksFor, firstWords, buildLessons } from './lib/typing.js';
import { PASSAGES_NE, PASSAGES_EN, WORDS_NE, WORDS_EN, PSC_EXAMS } from './lib/typing-data.js';
import { store as text } from './site.js';

// The site's store keeps plain text; settings and results are kept as JSON in it.
const store = {
  get(key) { try { return JSON.parse(text.get(key)); } catch { return null; } },
  set(key, value) { text.set(key, JSON.stringify(value)); },
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const root = $('tt');
const input = $('tt-input');
const textEl = $('tt-text');
const touch = matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------------------
// Settings (remembered in this browser)

const saved = store.get('hp-tt') || {};
const set = {
  layout: LAYOUTS[saved.layout] ? saved.layout : touch ? 'own' : 'traditional',
  mode: ['test', 'lessons', 'exam', 'custom'].includes(saved.mode) ? saved.mode : 'test',
  minutes: [1, 2, 5, 10].includes(saved.minutes) ? saved.minutes : 1,
  passage: saved.passage || 'random',
  exam: PSC_EXAMS.some((e) => e.id === saved.exam) ? saved.exam : PSC_EXAMS[0].id,
  lesson: saved.lesson || {},          // layout -> lesson number being worked on
  done: saved.done || {},              // layout -> { lessonId: best accuracy }
  keyboard: saved.keyboard !== false,
  custom: typeof saved.custom === 'string' ? saved.custom : '',
  customMinutes: [0, 1, 2, 5, 10].includes(saved.customMinutes) ? saved.customMinutes : 0,
};
const save = () => store.set('hp-tt', set);

const lang = () => LAYOUTS[set.layout].lang;
const passages = () => (lang() === 'ne' ? PASSAGES_NE : PASSAGES_EN);
const lessonsFor = (() => {
  const cache = {};
  return (layout) => (cache[layout] ||= buildLessons(layout === 'own' ? 'traditional' : layout, LAYOUTS[layout].lang === 'ne' ? WORDS_NE : WORDS_EN));
})();

// ---------------------------------------------------------------------------
// The run in progress

const history = () => { const h = store.get('hp-tt-history'); return Array.isArray(h) ? h : []; };

let run = null;   // { words, at, raw, typed, done[], keystrokes, wrong, missed, started, limitMs, timer, ended, label, exam }
let lastPassage = '';

function pickPassage() {
  const list = passages();
  if (set.passage !== 'random') {
    const p = list.find((x) => x.id === set.passage);
    if (p) return p;
  }
  const others = list.filter((p) => p.id !== lastPassage);
  const p = others[Math.floor(Math.random() * others.length)];
  lastPassage = p.id;
  return p;
}

/** The words for the chosen mode, and how the run ends. */
function prepare() {
  const L = LAYOUTS[set.layout];
  if (set.mode === 'lessons') {
    const lessons = lessonsFor(set.layout);
    const number = Math.min(Math.max(1, set.lesson[set.layout] || 1), lessons.length);
    const lesson = lessons[number - 1];
    return { words: lesson.drills.flat(), limitMs: 0, label: `Lesson ${lesson.number}: ${lesson.name}`, lesson };
  }
  if (set.mode === 'exam') {
    const exam = PSC_EXAMS.find((e) => e.id === set.exam);
    const part = exam[L.lang];
    const p = pickPassage();
    return { words: firstWords(p.text, part.words), limitMs: exam.minutes * 60000, label: `${exam.post}: ${L.lang === 'ne' ? 'Devanagari' : 'English'} typing`, exam, part };
  }
  if (set.mode === 'custom') {
    let words = set.custom.trim().split(/\s+/).filter(Boolean).slice(0, 2000);
    const cannot = L.mapped ? [...new Set(words.filter((w) => keysFor(w, set.layout) === null))] : [];
    if (cannot.length) words = words.filter((w) => !cannot.includes(w));
    return { words, limitMs: set.customMinutes * 60000, label: 'Your text', cannot };
  }
  // Timed test: enough text that nobody runs out, starting from the chosen passage.
  const first = pickPassage();
  const rest = passages().filter((p) => p.id !== first.id).sort(() => Math.random() - 0.5);
  const words = [first, ...rest, first, ...rest].flatMap((p) => p.text.trim().split(/\s+/)).slice(0, set.minutes * 150);
  return { words, limitMs: set.minutes * 60000, label: `${set.minutes}-minute test: ${first.title}` };
}

function start() {
  if (run && run.timer) clearInterval(run.timer);
  const plan = prepare();
  run = { ...plan, at: 0, raw: '', typed: '', done: [], keystrokes: 0, wrong: 0, missed: new Map(), started: 0, timer: 0, ended: false };
  $('tt-result').hidden = true;
  $('tt-label').textContent = plan.label;
  root.classList.remove('is-over');
  input.value = '';
  input.disabled = !run.words.length;
  input.setAttribute('lang', lang());
  textEl.setAttribute('lang', lang());
  renderText();
  renderStats();
  renderHint();
  const note = $('tt-note');
  note.hidden = true;
  if (plan.cannot && plan.cannot.length) {
    note.textContent = `${plan.cannot.length} word${plan.cannot.length === 1 ? '' : 's'} left out because this layout's ordinary keys cannot type ${plan.cannot.length === 1 ? 'it' : 'them'}: ${plan.cannot.slice(0, 12).join(' ')}${plan.cannot.length > 12 ? ' …' : ''}`;
    note.hidden = false;
  } else if (!run.words.length && set.mode === 'custom') {
    note.textContent = 'Paste or type some text in the box above, then press Use this text.';
    note.hidden = false;
  }
}

// ---------------------------------------------------------------------------
// Drawing

function renderText() {
  textEl.innerHTML = run.words.map((w, i) => `<span class="tt-w" data-i="${i}">${esc(w)}</span>`).join(' ');
  markCurrent();
  textEl.scrollTop = 0;
}

function markCurrent() {
  const old = textEl.querySelector('.is-now');
  if (old) old.classList.remove('is-now', 'is-off');
  const now = textEl.children[run.at];
  if (!now) return;
  now.classList.add('is-now');
  now.classList.toggle('is-off', !onTrack());
  // Keep the line being typed near the top of the box.
  const top = now.offsetTop - textEl.offsetTop;
  if (top - textEl.scrollTop > now.offsetHeight * 1.6 || top < textEl.scrollTop) textEl.scrollTop = Math.max(0, top - now.offsetHeight * 0.6);
}

const elapsed = () => (run.started ? (run.ended || performance.now()) - run.started : 0);
const clock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function renderStats() {
  const ms = elapsed();
  const r = score(run.done, run.keystrokes, run.wrong, ms || 1);
  $('tt-time').textContent = run.limitMs ? clock(run.limitMs - ms) : clock(ms);
  $('tt-time-label').textContent = run.limitMs ? 'Time left' : 'Time';
  $('tt-wpm').textContent = run.started && ms > 2000 ? String(Math.round(r.wpm)) : '0';
  $('tt-acc').textContent = `${Math.round(r.accuracy)}%`;
  $('tt-words').textContent = `${r.words} / ${run.words.length}`;
  $('tt-wrong').textContent = String(r.wrongWords);
}

/** Is what has been typed so far the beginning of the word? (Other ways to type the same letters count too.) */
function onTrack() {
  const target = run.words[run.at];
  if (target === undefined) return true;
  if (target.startsWith(run.typed)) return true;
  if (!LAYOUTS[set.layout].mapped) return false;
  const keys = keysFor(target, set.layout);
  return keys !== null && keys.startsWith(run.raw); // e.g. Preeti types ि before its letter
}

function nextKey() {
  const L = LAYOUTS[set.layout];
  if (set.layout === 'own' || !run || run.at >= run.words.length) return null;
  const target = run.words[run.at];
  const keys = L.mapped ? keysFor(target, set.layout) : target;
  if (keys === null) return null;
  const typed = L.mapped ? run.raw : run.typed;
  if (!keys.startsWith(typed)) return 'back';
  if (typed.length === keys.length) return ' ';
  return keys[typed.length];
}

function renderKeyboard() {
  const kb = $('tt-kb');
  const show = set.keyboard && set.layout !== 'own';
  kb.hidden = !show;
  if (!show) return;
  kb.innerHTML = `${ROWS.map((row, r) => `<div class="tt-row tt-row-${r}">${row.map(([code, normal, shifted]) => {
    const a = keyFace(normal, set.layout);
    const b = keyFace(shifted, set.layout);
    const ne = set.layout !== 'english';
    return `<span class="tt-key" data-code="${code}" data-f="${keyInfo(normal).finger}"><i${ne ? ' lang="ne"' : ''}>${esc(b === a.toUpperCase() && !ne ? '' : b)}</i><b${ne ? ' lang="ne"' : ''}>${esc(a)}</b>${ne ? `<u>${esc(normal)}</u>` : ''}</span>`;
  }).join('')}</div>`).join('')}<div class="tt-row tt-row-4"><span class="tt-key tt-shift" data-code="ShiftLeft">Shift</span><span class="tt-key tt-space" data-code="Space">Space</span><span class="tt-key tt-shift" data-code="ShiftRight">Shift</span><span class="tt-key tt-back" data-code="Backspace">⌫</span></div>`;
}

function renderHint() {
  const hint = $('tt-hint');
  const kb = $('tt-kb');
  for (const k of kb.querySelectorAll('.is-next')) k.classList.remove('is-next');
  if (!run || run.ended || !run.words.length) { hint.textContent = ''; return; }
  const key = nextKey();
  if (key === null) { hint.textContent = set.layout === 'own' ? 'Type with your own Nepali keyboard. A space moves to the next word.' : ''; return; }
  const light = (code) => { const k = kb.querySelector(`[data-code="${code}"]`); if (k) k.classList.add('is-next'); };
  if (key === 'back') { light('Backspace'); hint.textContent = 'That is not right: press Backspace and type it again, or press Space to move on.'; return; }
  const info = keyInfo(key);
  if (!info) { hint.textContent = ''; return; }
  light(info.code);
  if (info.shift) light(info.shiftSide === 'left' ? 'ShiftLeft' : 'ShiftRight');
  const face = key === ' ' ? 'Space' : set.layout === 'english' ? key : `${keyFace(key, set.layout)} (the ${info.base.toUpperCase()} key)`;
  hint.textContent = key === ' '
    ? 'Next: Space, with a thumb.'
    : `Next: ${face}${info.shift ? `, holding the ${info.shiftSide} Shift` : ''}, with your ${info.name}.`;
}

// ---------------------------------------------------------------------------
// Typing

function begin() {
  if (run.started) return;
  run.started = performance.now();
  run.timer = setInterval(() => {
    if (run.limitMs && elapsed() >= run.limitMs) finish(run.limitMs);
    else renderStats();
  }, 200);
}

/** One key press: `good` says whether it kept the word on track. */
function count(good, expected) {
  run.keystrokes++;
  if (!good) {
    run.wrong++;
    if (expected) run.missed.set(expected, (run.missed.get(expected) || 0) + 1);
  }
}

function wordDone() {
  if (!run.typed) return;
  const target = run.words[run.at];
  const el = textEl.children[run.at];
  const ok = run.typed === target;
  run.done.push({ target, typed: run.typed });
  el.classList.remove('is-now', 'is-off');
  el.classList.add(ok ? 'is-ok' : 'is-bad');
  if (!ok) el.title = `You typed: ${run.typed}`;
  count(true); // the space
  run.at++;
  run.raw = '';
  run.typed = '';
  input.value = '';
  if (run.at >= run.words.length) { finish(); return; }
  markCurrent();
  renderStats();
  renderHint();
}

function afterKey(expected) {
  count(onTrack(), expected);
  markCurrent();
  renderHint();
  // The last word needs no space: finish as soon as it is right.
  if (run.at === run.words.length - 1 && run.typed === run.words[run.at]) wordDone();
}

input.addEventListener('keydown', (e) => {
  if (!run || run.ended || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (e.key === 'Enter' || (e.code === 'Space' && LAYOUTS[set.layout].mapped)) {
    e.preventDefault();
    if (run.typed) { begin(); wordDone(); }
    return;
  }
  if (!LAYOUTS[set.layout].mapped) return; // English and "own keyboard": the input event below
  if (e.key === 'Backspace') {
    e.preventDefault();
    run.raw = run.raw.slice(0, -1);
    run.typed = outputFor(run.raw, set.layout);
    input.value = run.typed;
    markCurrent();
    renderHint();
    return;
  }
  const ch = charForKeyEvent(e.code, e.key, e.shiftKey);
  if (ch === null) return;
  e.preventDefault();
  begin();
  const expected = nextKey();
  run.raw += ch;
  run.typed = outputFor(run.raw, set.layout);
  input.value = run.typed;
  afterKey(expected && expected !== 'back' ? expected : null);
});

input.addEventListener('input', (e) => {
  if (!run || run.ended) return;
  const L = LAYOUTS[set.layout];
  if (L.mapped) {
    // A phone keyboard gives no physical key: treat the letters it typed as the keys pressed.
    const shown = outputFor(run.raw, set.layout);
    const extra = input.value.startsWith(shown) ? input.value.slice(shown.length) : '';
    for (const ch of extra) {
      if (ch === ' ') { begin(); wordDone(); if (run.ended) return; continue; }
      begin();
      const expected = nextKey();
      run.raw += ch;
      run.typed = outputFor(run.raw, set.layout);
      afterKey(expected && expected !== 'back' ? expected : null);
      if (run.ended) return;
    }
    if (!extra && input.value.length < shown.length) { run.raw = run.raw.slice(0, -1); run.typed = outputFor(run.raw, set.layout); }
    input.value = run.typed;
    return;
  }
  let value = input.value;
  const space = /\s/.test(value);
  if (space) value = value.replace(/\s+/g, '');
  const grew = value.length > run.typed.length;
  const expected = run.words[run.at] ? run.words[run.at][[...run.typed].length] : null;
  run.typed = value;
  if (value) begin();
  if (grew && e.inputType !== 'deleteContentBackward') afterKey(expected || null);
  else { markCurrent(); renderHint(); }
  if (run.ended) return;
  if (space) { input.value = value; wordDone(); }
});

input.addEventListener('paste', (e) => e.preventDefault());
textEl.addEventListener('click', () => input.focus());

// ---------------------------------------------------------------------------
// The result

function finish(atMs) {
  if (run.ended) return;
  clearInterval(run.timer);
  run.timer = 0;
  run.ended = run.started + (atMs || elapsed());
  const ms = Math.max(atMs || elapsed(), 1);
  input.disabled = true;
  root.classList.add('is-over');
  renderHint();
  const r = score(run.done, run.keystrokes, run.wrong, ms);
  // An exam is marked over its full time, as on the day, even if the text was finished early.
  const examMinutes = run.exam ? run.exam.minutes : 0;
  const cwpm = run.exam ? Math.round(((r.words - r.wrongWords) / examMinutes) * 10) / 10 : r.cwpm;
  const marks = run.exam ? marksFor(run.part.slabs, cwpm) : null;
  $('tt-time').textContent = run.limitMs ? clock(run.limitMs - ms) : clock(ms);

  const missed = [...run.missed.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const face = (k) => (k === ' ' ? 'Space' : set.layout === 'english' || set.layout === 'own' ? k : `${keyFace(k, set.layout)} (${k})`);
  const stat = (value, label, note = '') => `<div class="tt-stat"><b>${esc(value)}</b><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
  let html = `<h2>${run.exam ? 'Your exam result' : run.lesson ? 'Lesson result' : 'Your result'}</h2><div class="tt-stats-big">`;
  if (run.exam) {
    html += stat(`${marks} / ${run.part.marks}`, 'marks', 'by the syllabus table')
      + stat(cwpm, 'correct words a minute', `(${r.words} − ${r.wrongWords}) ÷ ${examMinutes}`)
      + stat(`${r.accuracy}%`, 'key accuracy') + stat(`${r.words} of ${run.words.length}`, 'words typed', `${r.wrongWords} wrong`);
  } else {
    html += stat(Math.round(r.wpm), 'words a minute (WPM)', 'correct words only')
      + stat(`${r.accuracy}%`, 'key accuracy', `${r.wrongKeystrokes} wrong of ${r.keystrokes} keys`)
      + stat(r.cwpm, 'correct whole words a minute', `${r.correctWords} right, ${r.wrongWords} wrong`)
      + stat(clock(ms), 'time');
  }
  html += '</div>';
  if (run.exam) {
    const rows = run.part.slabs.map(([from, m], i, all) => {
      const to = all[i + 1] ? all[i + 1][0] : null;
      const here = cwpm >= from && (to === null || cwpm < to);
      return `<tr${here ? ' class="is-here"' : ''}><td>${i === 0 ? `less than ${to}` : to === null ? `${from} or more` : `${from} to under ${to}`}</td><td>${m}</td></tr>`;
    }).join('');
    const next = run.part.slabs.find(([from]) => from > cwpm);
    html += `<p>${next ? `For the next half step you need ${next[0]} correct words a minute: ${Math.ceil(next[0] * examMinutes)} right words in ${examMinutes} minutes.` : 'That is full marks for this part.'}</p>
<div class="table-wrap"><table class="tt-slabs"><thead><tr><th>Correct words a minute</th><th>Marks</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  if (run.lesson) {
    const passed = r.accuracy >= 90 && r.wrongWords <= Math.max(1, Math.floor(r.words * 0.1));
    const best = Math.max(set.done[set.layout]?.[run.lesson.id] || 0, passed ? r.accuracy : 0);
    if (passed) { set.done[set.layout] = { ...(set.done[set.layout] || {}), [run.lesson.id]: best }; save(); renderOptions(); }
    html += `<p>${passed ? '<strong>Lesson passed.</strong> Accuracy of 90% or more means these keys are settling in.' : '<strong>Repeat this lesson.</strong> Aim for 90% accuracy before moving on: slow down until the keys come right, and speed follows.'}</p>`;
  }
  if (missed.length) html += `<p class="tt-missed"><strong>Keys to practise:</strong> ${missed.map(([k, n]) => `<span${set.layout === 'english' ? '' : ' lang="ne"'}>${esc(face(k))}</span> ×${n}`).join(', ')}</p>`;
  const lessons = lessonsFor(set.layout);
  const hasNext = run.lesson && run.lesson.number < lessons.length;
  html += `<div class="tt-actions"><button type="button" class="btn" data-again="same">Try again</button>${run.lesson ? (hasNext ? '<button type="button" class="btn-ghost" data-again="next">Next lesson</button>' : '') : '<button type="button" class="btn-ghost" data-again="new">New text</button>'}</div>`;
  const box = $('tt-result');
  box.innerHTML = html;
  box.hidden = false;
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  if (run.started && r.words >= 3) {
    const list = history();
    list.unshift({ t: Date.now(), layout: set.layout, mode: set.mode, label: run.label, wpm: r.wpm, acc: r.accuracy, cwpm, marks: run.exam ? `${marks}/${run.part.marks}` : '' });
    store.set('hp-tt-history', list.slice(0, 60));
    renderHistory();
  }
}

$('tt-result').addEventListener('click', (e) => {
  const b = e.target.closest('[data-again]');
  if (!b) return;
  if (b.dataset.again === 'next') { set.lesson[set.layout] = run.lesson.number + 1; save(); renderOptions(); start(); }
  else if (b.dataset.again === 'same' && !run.lesson && set.mode !== 'custom') {
    // The same words again.
    const words = run.words;
    start();
    run.words = words;
    renderText();
    renderStats();
    renderHint();
  } else start();
  input.focus();
});

function renderHistory() {
  const all = history();
  const mine = all.filter((h) => h.layout === set.layout);
  const box = $('tt-history');
  box.hidden = !mine.length;
  if (!mine.length) return;
  const best = Math.max(...mine.filter((h) => h.mode !== 'lessons').map((h) => h.wpm), 0);
  const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  $('tt-history-body').innerHTML = `<p>${esc(LAYOUTS[set.layout].name)}${best ? `: best ${Math.round(best)} WPM` : ''}, from the last ${mine.length} run${mine.length === 1 ? '' : 's'} saved in this browser.</p>
<div class="table-wrap"><table><thead><tr><th>Date</th><th>What</th><th>WPM</th><th>Accuracy</th><th>Correct words a minute</th><th>Marks</th></tr></thead><tbody>${mine.slice(0, 10).map((h) => `<tr><td>${day(h.t)}</td><td>${esc(h.label)}</td><td>${Math.round(h.wpm)}</td><td>${h.acc}%</td><td>${h.cwpm}</td><td>${esc(h.marks || '')}</td></tr>`).join('')}</tbody></table></div>
<button type="button" class="btn-ghost" id="tt-clear-history">Clear my results</button>`;
  $('tt-clear-history').addEventListener('click', () => { store.set('hp-tt-history', all.filter((h) => h.layout !== set.layout)); renderHistory(); });
}

// ---------------------------------------------------------------------------
// Controls

function renderOptions() {
  const box = $('tt-options');
  const option = (value, label, chosen) => `<option value="${esc(value)}"${String(chosen) === String(value) ? ' selected' : ''}>${esc(label)}</option>`;
  const passageSelect = `<label>Text<select id="tt-passage">${option('random', 'A different text each time', set.passage)}${passages().map((p) => option(p.id, p.title, set.passage)).join('')}</select></label>`;
  if (set.mode === 'test') {
    box.innerHTML = `<div class="seg" role="radiogroup" aria-label="Length of the test">${[1, 2, 5, 10].map((m) => `<button type="button" role="radio" aria-checked="${set.minutes === m}" data-minutes="${m}">${m} min</button>`).join('')}</div>${passageSelect}`;
  } else if (set.mode === 'lessons') {
    const lessons = lessonsFor(set.layout);
    const done = set.done[set.layout] || {};
    const number = Math.min(Math.max(1, set.lesson[set.layout] || 1), lessons.length);
    box.innerHTML = `<label>Lesson<select id="tt-lesson">${lessons.map((l) => option(l.number, `${l.number}. ${l.name}${done[l.id] ? ' ✓' : ''}`, number)).join('')}</select></label><span class="tt-progress">${Object.keys(done).length} of ${lessons.length} lessons passed</span>`;
  } else if (set.mode === 'exam') {
    const exam = PSC_EXAMS.find((e) => e.id === set.exam);
    const part = exam[lang()];
    box.innerHTML = `<label>Post<select id="tt-exam">${PSC_EXAMS.map((e) => option(e.id, e.post, set.exam)).join('')}</select></label>
<p class="tt-exam-note"><strong>${lang() === 'ne' ? 'Devanagari' : 'English'} typing:</strong> a text of ${part.words} words, ${exam.minutes} minutes, ${part.marks} marks. Choose English or a Nepali keyboard above to change the language. <a href="${exam.source}" target="_blank" rel="noopener">Syllabus (PDF, psc.gov.np)</a></p>`;
  } else {
    box.innerHTML = `<label class="tt-custom">Your text<textarea id="tt-custom" rows="3" spellcheck="false" placeholder="Paste the text you want to practise…">${esc(set.custom)}</textarea></label>
<label>Time limit<select id="tt-custom-minutes">${[[0, 'No limit'], [1, '1 minute'], [2, '2 minutes'], [5, '5 minutes'], [10, '10 minutes']].map(([v, l]) => option(v, l, set.customMinutes)).join('')}</select></label><button type="button" class="btn-ghost" id="tt-use">Use this text</button>`;
  }
  for (const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-selected', String(b.dataset.mode === set.mode));
}

$('tt-options').addEventListener('click', (e) => {
  const m = e.target.closest('[data-minutes]');
  if (m) { set.minutes = Number(m.dataset.minutes); save(); renderOptions(); start(); input.focus(); }
  if (e.target.id === 'tt-use') { set.custom = $('tt-custom').value; set.customMinutes = Number($('tt-custom-minutes').value); save(); start(); input.focus(); }
});
$('tt-options').addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'tt-passage') set.passage = t.value;
  else if (t.id === 'tt-lesson') set.lesson[set.layout] = Number(t.value);
  else if (t.id === 'tt-exam') set.exam = t.value;
  else return;
  save();
  renderOptions();
  start();
});
root.querySelector('.tt-modes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]');
  if (!b) return;
  set.mode = b.dataset.mode;
  save();
  renderOptions();
  start();
});
$('tt-layout').value = set.layout;
$('tt-layout').addEventListener('change', (e) => {
  set.layout = e.target.value;
  if (!passages().some((p) => p.id === set.passage)) set.passage = 'random';
  save();
  renderOptions();
  renderKeyboard();
  renderHistory();
  start();
  $('tt-own-note').hidden = set.layout !== 'own';
});
$('tt-restart').addEventListener('click', () => { start(); input.focus(); });
$('tt-show-kb').checked = set.keyboard;
$('tt-show-kb').addEventListener('change', (e) => { set.keyboard = e.target.checked; save(); renderKeyboard(); renderHint(); });

$('tt-own-note').hidden = set.layout !== 'own';
renderOptions();
renderKeyboard();
renderHistory();
start();

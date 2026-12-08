// The Python and Java compiler pages. The editor, the file tabs and the output panel live
// here; the program itself runs in a Web Worker (compiler/py-worker.js or java-worker.js),
// so nothing you type is sent to a server and Stop can always end a running program.
import { LANGS, MAX_FILES, MAX_FILE_CHARS, nameProblem, freshName, encodeProject, decodeProject, javaFileName, javaMainClass, javaMissingImports, addJavaImports } from './compiler/project.js';
import { EXAMPLES } from './compiler/examples.js';
import { createTerminal } from './compiler/terminal.js';
import { createTurtleCanvas } from './compiler/turtle-canvas.js';
import { javaCompletions } from './compiler/java-complete.js';

const root = document.getElementById('cx');
const lang = root.dataset.lang; // 'python' or 'java'
const L = LANGS[lang];
const $ = (id) => document.getElementById(id);
const VERSION = new URL(import.meta.url).search; // "?v=…", so workers and the editor update with the page
const JAVA_VERSIONS = [21, 25, 17, 11];
const KEY = `hp-cx-${lang}`;

// ---------------------------------------------------------------------------
// Saved state

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full: keep working unsaved */ } },
};
// On a phone, long lines wrap unless the reader chooses otherwise: sideways scrolling is awkward there.
const settings = { font: 15, wrap: matchMedia('(max-width: 600px)').matches, autoImport: true, keep: false, ...(store.get('hp-cx-settings') || {}) };
const saveSettings = () => store.set('hp-cx-settings', settings);

const fromExample = (ex, javaNow = JAVA_VERSIONS[0]) => ({ files: ex.files.map((f) => ({ ...f })), active: 0, stdin: '', java: Math.max(javaNow, ex.minJava || 0) });
function cleanProject(p) {
  if (!p || !Array.isArray(p.files) || !p.files.length) return null;
  const files = p.files.filter((f) => f && typeof f.name === 'string' && typeof f.content === 'string').slice(0, MAX_FILES);
  if (!files.length) return null;
  return {
    files: files.map((f) => ({ name: f.name, content: f.content.slice(0, MAX_FILE_CHARS) })),
    active: Number.isInteger(p.active) && p.active >= 0 && p.active < files.length ? p.active : 0,
    stdin: typeof p.stdin === 'string' ? p.stdin : '',
    java: JAVA_VERSIONS.includes(p.java) ? p.java : JAVA_VERSIONS[0],
  };
}
let state = cleanProject(store.get(KEY)) || fromExample(EXAMPLES[lang][0]);
let pristine = JSON.stringify(state.files); // the code as it was loaded: replacing changed code asks first
let saveTimer = 0;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => store.set(KEY, state), 300); };
addEventListener('pagehide', () => store.set(KEY, state));

// ---------------------------------------------------------------------------
// Small UI helpers

const statusEl = $('cx-status');
const noticeEl = $('cx-notice');
let noticeTimer = 0;
const status = (text) => { statusEl.textContent = text; };
/** A line above the editor. `action` adds a button: { label, run }. */
function notice(text, action, ms = 7000) {
  clearTimeout(noticeTimer);
  noticeEl.textContent = text;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cx-mini';
    b.textContent = action.label;
    b.addEventListener('click', () => { noticeEl.hidden = true; action.run(); });
    noticeEl.append(' ', b);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cx-notice-x';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close this message');
  close.addEventListener('click', () => { noticeEl.hidden = true; });
  noticeEl.append(close);
  noticeEl.hidden = false;
  if (ms) noticeTimer = setTimeout(() => { noticeEl.hidden = true; }, ms);
}
const seconds = (ms) => (ms < 1000 ? `${(ms / 1000).toFixed(2)} s` : `${(ms / 1000).toFixed(1)} s`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const isCode = (name) => name.endsWith(L.ext);

// ---------------------------------------------------------------------------
// Editor (CodeMirror, loaded after the page; a plain text box if it cannot load)

function plainEditor(parent, o) {
  const area = document.createElement('textarea');
  area.className = 'cx-plain';
  area.spellcheck = false;
  area.autocapitalize = 'off';
  area.setAttribute('aria-label', 'Code editor');
  area.addEventListener('input', () => o.onChange(area.value));
  area.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); area.setRangeText('    ', area.selectionStart, area.selectionEnd, 'end'); o.onChange(area.value); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); o.onRun(); }
  });
  parent.append(area);
  return {
    open(key, text) { area.value = text; },
    forget() {}, rename() {}, setDiagnostics() {}, markLine() {}, complete() {},
    getValue: () => area.value,
    setValue(text) { area.value = text; },
    setWrap(on) { area.wrap = on ? 'soft' : 'off'; },
    focus() { area.focus(); },
  };
}

let editor = null;
let opening = false; // true while a file is being put into the editor, so that is not saved as an edit
const marks = new Map();       // file name → { line, kind } to show when that file is opened
const diagnostics = new Map(); // file name → compiler messages

function onEdit(text) {
  if (opening) return;
  const file = state.files[state.active];
  if (text.length > MAX_FILE_CHARS) notice(`This file is very long: only the first ${MAX_FILE_CHARS.toLocaleString('en')} characters are saved.`);
  file.content = text;
  marks.delete(file.name);
  if (steps) closeSteps('You changed the code. Press Step by step to record it again.');
  save();
}

function showFile(index) {
  state.active = index;
  const file = state.files[index];
  opening = true;
  editor.open(file.name, file.content, isCode(file.name) ? lang : 'text');
  editor.setDiagnostics(diagnostics.get(file.name) || []);
  const mark = marks.get(file.name);
  if (mark) editor.markLine(mark.line, mark.kind);
  opening = false;
  renderTabs();
  save();
}

async function startEditor() {
  const holder = $('cx-editor');
  const o = { parent: holder, wrap: settings.wrap, onChange: onEdit, onRun: () => run() };
  try {
    const cm = await import('/vendor/codemirror/hp-editor.js' + VERSION);
    holder.textContent = '';
    if (lang === 'java') o.javaCompletions = [javaCompletions(cm.snippetCompletion, () => settings.autoImport)];
    editor = cm.createEditor(o);
  } catch (err) {
    console.error(err);
    holder.textContent = '';
    editor = plainEditor(holder, o);
    editor.setWrap(settings.wrap);
  }
  showFile(state.active);
}

// ---------------------------------------------------------------------------
// File tabs

const tabsEl = $('cx-tabs');
function renderTabs() {
  tabsEl.textContent = '';
  state.files.forEach((file, i) => {
    const tab = document.createElement('div');
    tab.className = 'cx-tab';
    tab.setAttribute('role', 'presentation');
    const open = document.createElement('button');
    open.type = 'button';
    open.setAttribute('role', 'tab');
    open.setAttribute('aria-selected', String(i === state.active));
    open.textContent = file.name;
    open.title = i === state.active ? 'Double-click to rename' : file.name;
    if ((diagnostics.get(file.name) || []).some((d) => d.severity === 'error') || (marks.get(file.name) || {}).kind === 'error') tab.classList.add('has-error');
    open.addEventListener('click', () => { if (i !== state.active) showFile(i); });
    open.addEventListener('dblclick', () => renameFile(i));
    tab.append(open);
    if (i === state.active) {
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'cx-tab-x';
      edit.textContent = '✎';
      edit.setAttribute('aria-label', `Rename ${file.name}`);
      edit.title = 'Rename';
      edit.addEventListener('click', () => renameFile(i));
      tab.append(edit);
    }
    if (state.files.length > 1) {
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'cx-tab-x';
      close.textContent = '×';
      close.setAttribute('aria-label', `Delete ${file.name}`);
      close.title = 'Delete this file';
      close.addEventListener('click', () => deleteFile(i));
      tab.append(close);
    }
    tabsEl.append(tab);
  });
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'cx-tab-add';
  add.textContent = '+';
  add.title = 'New file';
  add.setAttribute('aria-label', 'New file');
  add.addEventListener('click', addFile);
  tabsEl.append(add);
}

const names = (except = -1) => state.files.filter((_, i) => i !== except).map((f) => f.name);

function addFile() {
  if (state.files.length >= MAX_FILES) { notice(`A project can have up to ${MAX_FILES} files.`); return; }
  const name = prompt(`Name of the new file (for example ${freshName(lang, names())}, or data.txt):`, freshName(lang, names()));
  if (name === null) return;
  const problem = nameProblem(name.trim(), lang, names());
  if (problem) { alert(problem); return; }
  const base = name.trim().split('/').pop().replace(/\.java$/, '');
  state.files.push({ name: name.trim(), content: lang === 'java' && isCode(name.trim()) ? `public class ${base} {\n    \n}\n` : '' });
  showFile(state.files.length - 1);
  editor.focus();
}

function renameFile(i) {
  const old = state.files[i].name;
  const name = prompt('New name for this file:', old);
  if (name === null || name.trim() === old) return;
  const problem = nameProblem(name.trim(), lang, names(i));
  if (problem) { alert(problem); return; }
  state.files[i].name = name.trim();
  editor.rename(old, name.trim());
  for (const map of [marks, diagnostics]) { if (map.has(old)) { map.set(name.trim(), map.get(old)); map.delete(old); } }
  showFile(state.active); // the language may have changed with the ending
}

function deleteFile(i) {
  const file = state.files[i];
  if (file.content.trim() && !confirm(`Delete ${file.name}? This cannot be undone.`)) return;
  state.files.splice(i, 1);
  editor.forget(file.name);
  marks.delete(file.name);
  diagnostics.delete(file.name);
  showFile(Math.min(i === state.active ? i : state.active > i ? state.active - 1 : state.active, state.files.length - 1));
}

/** Replaces the whole project (an example, a shared link, a restore). */
function loadProject(project, { keepOutput = false } = {}) {
  for (const f of state.files) editor.forget(f.name);
  state = project;
  pristine = JSON.stringify(state.files);
  marks.clear();
  diagnostics.clear();
  closeSteps();
  $('cx-stdin').value = state.stdin;
  if ($('cx-java')) $('cx-java').value = String(state.java);
  if (!keepOutput) { term.clear(); turtle = null; }
  showFile(state.active);
}
const changed = () => JSON.stringify(state.files) !== pristine;

// ---------------------------------------------------------------------------
// Output panel

const term = createTerminal($('cx-term'));
let turtle = null;
let plots = 0;
const views = [...root.querySelectorAll('.cx-view')];
const viewButtons = [...root.querySelectorAll('[data-show]')];
function showView(name) {
  for (const v of views) v.hidden = v.dataset.view !== name;
  for (const b of viewButtons) b.setAttribute('aria-selected', String(b.dataset.show === name));
  if (name !== 'steps' && steps) editor.markLine(null);
  if (name === 'steps' && steps) renderStep();
}
for (const b of viewButtons) b.addEventListener('click', () => showView(b.dataset.show));

$('cx-stdin').value = state.stdin;
$('cx-stdin').addEventListener('input', (e) => { state.stdin = e.target.value; save(); });
$('cx-clear').addEventListener('click', () => { if (!running) { term.clear(); turtle = null; } });
$('cx-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(term.text()); notice('Output copied.', null, 2500); } catch { notice('Could not copy. Select the output and copy it yourself.'); }
});

// ---------------------------------------------------------------------------
// Running

let worker = null;
let workerJava = 0;  // the Java version the worker was started with
let info = null;     // what the worker said when it was ready: { canType, version }
let running = null;  // the current run: { trace, started, queue, main, tabOf, stdout, warnings }
const runBtn = $('cx-run');
const stopBtn = $('cx-stop');
const stepsBtn = $('cx-steps-btn');
const runtimeName = () => (lang === 'python' ? 'Python' : `Java ${state.java}`);

function boot() {
  if (worker && lang === 'java' && workerJava !== state.java && !running) { worker.terminate(); worker = null; }
  if (worker) return;
  info = null;
  workerJava = state.java;
  worker = lang === 'python'
    ? new Worker(new URL(`./compiler/py-worker.js${VERSION}`, import.meta.url), { type: 'module' })
    : new Worker(new URL(`./compiler/java-worker.js${VERSION ? `${VERSION}&` : '?'}java=${state.java}`, import.meta.url));
  const mine = worker;
  worker.onmessage = (e) => { if (worker === mine) onMessage(e.data); };
  worker.onerror = (e) => {
    if (worker !== mine) return;
    e.preventDefault();
    crash(`${runtimeName()} stopped working (${e.message || 'it may have run out of memory or lost the internet connection'}).`);
  };
  if (!running) status(`Starting ${runtimeName()}… the first time it downloads about ${lang === 'python' ? '6' : '15'} MB.`);
}

function crash(text) {
  if (worker) worker.terminate();
  worker = null;
  info = null;
  if (running) finish({ fatal: text, ms: performance.now() - running.started, ok: false });
  else status(`${text} Press Run to try again.`);
}

function setRunning(on) {
  runBtn.hidden = on;
  stopBtn.hidden = !on;
  root.classList.toggle('is-running', on);
  if (stepsBtn) stepsBtn.disabled = on;
  $('cx-examples').disabled = on;
  $('cx-clear').disabled = on;
  if ($('cx-java')) $('cx-java').disabled = on;
}

/** The file to run: the open tab when it is code, otherwise the first code file. */
function mainFile() {
  const active = state.files[state.active];
  return isCode(active.name) ? active : state.files.find((f) => isCode(f.name)) || null;
}

function run({ trace = false } = {}) {
  if (running || !editor) return;
  const main = mainFile();
  if (!main) { notice(`There is no ${L.ext} file to run. Add one with the + button.`); return; }

  let files = state.files.map((f) => ({ name: f.name, content: f.content }));
  let mainName = main.name;
  const tabOf = new Map(); // the name the compiler sees → the tab it came from
  if (lang === 'java') {
    const added = [];
    if (settings.autoImport) {
      state.files.forEach((f, i) => {
        if (!isCode(f.name)) return;
        const missing = javaMissingImports(f.content);
        if (!missing.length) return;
        f.content = addJavaImports(f.content, missing);
        added.push(...missing);
        if (i === state.active) { opening = true; editor.setValue(f.content); opening = false; }
        else editor.forget(f.name);
      });
      if (added.length) { save(); notice(`Auto import added: ${[...new Set(added)].map((i) => `import ${i};`).join(' ')}`, null, 9000); }
    }
    files = [];
    for (const f of state.files.filter((x) => isCode(x.name))) {
      const name = javaFileName(f);
      if (tabOf.has(name)) { notice(`Two files both declare ${name.replace(/\.java$/, '').split('/').pop()}: ${tabOf.get(name)} and ${f.name}. Rename one of the classes.`); return; }
      tabOf.set(name, f.name);
      files.push({ name, content: f.content });
    }
    mainName = javaMainClass(main.content) || '-';
  }

  if (!settings.keep) { term.clear(); turtle = null; }
  else if (term.transcript()) term.write('\n', 'sys');
  plots = 0;
  marks.clear();
  diagnostics.clear();
  editor.setDiagnostics([]);
  editor.markLine(null);
  closeSteps();
  renderTabs();
  showView('term');
  const queue = state.stdin.replace(/\r/g, '').replace(/\n$/, '');
  boot(); // before the run is marked as running, so a changed Java version restarts the worker
  running = { trace, started: performance.now(), queue: queue ? queue.split('\n') : [], tabOf, stdout: '', warnings: 0, endsWithNewline: true };
  setRunning(true);
  status(info ? (lang === 'java' ? 'Compiling…' : 'Running…') : `Starting ${runtimeName()}… the first time it downloads about ${lang === 'python' ? '6' : '15'} MB.`);
  worker.postMessage({ type: 'run', files, main: mainName, stdin: running.queue.slice(), trace });
  if (matchMedia('(max-width: 900px)').matches) $('cx-out').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function stop() {
  if (!running) return;
  if (worker) worker.terminate();
  worker = null;
  info = null;
  term.cancelInput();
  if (turtle) turtle.stop();
  out('\n[Stopped]\n', 'sys');
  running = null;
  setRunning(false);
  status('Stopped.');
  boot(); // ready for the next run
}

function out(text, kind) {
  if (running && (kind === 'out' || kind === 'err' || kind === 'in')) {
    // An error message starts on its own line, even after a prompt such as "Name: " with no line break.
    if (kind === 'err' && running.lastKind !== 'err' && !running.endsWithNewline) text = `\n${text}`;
    running.lastKind = kind;
    running.endsWithNewline = text.endsWith('\n');
    if (kind === 'out') running.stdout += text.replace(/\r/g, '');
  }
  term.write(text, kind);
}

function onMessage(m) {
  switch (m.type) {
    case 'ready':
      info = m;
      if (!running) status(`${lang === 'python' ? `Python ${m.version}` : runtimeName()} is ready. Press Run.`);
      else status(lang === 'java' ? 'Compiling…' : 'Running…');
      $('cx-notype').hidden = m.canType !== false;
      break;
    case 'status':
      if (running) status(m.text || 'Running…');
      break;
    case 'note':
      out(`${m.text}\n`, 'sys');
      break;
    case 'out':
    case 'err':
      if (running) out(m.text, m.type);
      break;
    case 'echo':
      if (running) out(`${m.text}\n`, 'in');
      break;
    case 'input':
      if (!running) break;
      if (running.queue.length) {
        const line = running.queue.shift();
        out(`${line}\n`, 'in');
        worker.postMessage({ type: 'line', text: line });
      } else {
        status('Waiting for your input: type it in the Output panel and press Enter.');
        showView('term');
        const mine = worker;
        term.readLine().then((line) => {
          if (worker !== mine || !running) return;
          if (line !== null) { running.endsWithNewline = true; }
          status('Running…');
          worker.postMessage({ type: 'line', text: line });
        });
      }
      break;
    case 'image':
      term.image(m.bytes, `plot-${++plots}.png`);
      break;
    case 'turtle':
      if (!turtle) { turtle = createTurtleCanvas(); term.block(turtle.el); }
      turtle.push(JSON.parse(m.cmds));
      break;
    case 'diag': {
      const tab = (running && running.tabOf.get(m.file)) || m.file;
      if (!diagnostics.has(tab)) diagnostics.set(tab, []);
      diagnostics.get(tab).push({ line: m.line, col: m.col, severity: m.kind === 'error' ? 'error' : m.kind === 'warning' ? 'warning' : 'info', message: m.message });
      break;
    }
    case 'phase':
      if (!running) break;
      if (m.name === 'compiled') {
        const [result, , warnings] = m.detail.split(' ');
        running.warnings = Number(warnings) || 0;
        if (result === 'ok' && running.warnings) out(`[Compiled with ${plural(running.warnings, 'warning')}: see the yellow marks in the editor]\n`, 'sys');
        applyDiagnostics();
      } else if (m.name === 'run') {
        status(`Running ${m.detail}…`);
      }
      break;
    case 'done':
      finish(m);
      break;
    case 'fatal':
      crash(m.text);
      break;
    default:
      break;
  }
}

function applyDiagnostics() {
  const active = state.files[state.active].name;
  editor.setDiagnostics(diagnostics.get(active) || []);
  // Open the first file that has an error, so the mark is in view.
  const firstBad = state.files.findIndex((f) => (diagnostics.get(f.name) || []).some((d) => d.severity === 'error'));
  if (firstBad >= 0 && !(diagnostics.get(active) || []).some((d) => d.severity === 'error')) showFile(firstBad);
  else renderTabs();
}

function finish(m) {
  const r = running;
  if (!r) return;
  running = null;
  term.cancelInput();
  if (turtle) turtle.done();
  setRunning(false);
  const line = (text) => out(`${r.endsWithNewline ? '' : '\n'}${text}\n`, 'sys');

  if (m.fatal) {
    out(`${r.endsWithNewline ? '' : '\n'}${m.fatal}\n`, 'err');
    status('Something went wrong. Press Run to try again.');
    return;
  }
  if (lang === 'python' && !m.ok && m.line) {
    const tab = m.file || state.files[state.active].name;
    marks.set(tab, { line: m.line, kind: 'error' });
    const index = state.files.findIndex((f) => f.name === tab);
    if (index >= 0 && index !== state.active) showFile(index);
    else if (index >= 0) editor.markLine(m.line, 'error');
    renderTabs();
  }
  if (lang === 'python' && m.error === 'EOFError' && info && info.canType === false) {
    line('[Your program asked for more input than it was given. In this browser, type every input in the Input tab before you press Run: one value per line.]');
  }
  if (lang === 'java') applyDiagnostics();

  const took = seconds(m.ms);
  if (m.ok && !m.exit) line(`[Finished in ${took}]`);
  else if (m.exit) line(`[Exited with code ${m.exit} after ${took}]`);
  else line(`[Stopped by an error after ${took}]`);
  status(m.ok ? `Finished in ${took}.` : 'Finished with an error: see the Output panel.');

  if (r.trace && m.steps) {
    try { openSteps(JSON.parse(m.steps), r.stdout); } catch (err) { console.error(err); }
  }
}

runBtn.addEventListener('click', () => run());
stopBtn.addEventListener('click', stop);
if (stepsBtn) stepsBtn.addEventListener('click', () => run({ trace: true }));
root.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.defaultPrevented) { e.preventDefault(); run(); }
});
// Start downloading the runtime as soon as the reader shows they will use the tool.
root.addEventListener('pointerdown', boot, { once: true });
root.addEventListener('focusin', boot, { once: true });

// ---------------------------------------------------------------------------
// Step by step (Python): the recorded run, one line at a time

let steps = null; // { list, truncated, max, at, stdout }
const stepEls = { box: $('cx-steps'), tab: root.querySelector('[data-show="steps"]'), range: $('cx-step-range'), info: $('cx-step-info'), vars: $('cx-step-vars'), out: $('cx-step-out'), msg: $('cx-step-msg') };

function openSteps(data, stdout) {
  if (!stepEls.box || !data.steps.length) return;
  steps = { list: data.steps, truncated: data.truncated, max: data.max, at: 0, stdout };
  stepEls.tab.hidden = false;
  stepEls.box.classList.remove('is-empty');
  stepEls.range.max = String(steps.list.length - 1);
  stepEls.msg.textContent = data.truncated ? `Only the first ${data.max.toLocaleString('en')} steps were recorded. The program itself ran to the end.` : '';
  showView('steps');
  stepEls.range.focus();
}

function closeSteps(message) {
  if (!stepEls.box) return;
  const had = !!steps;
  steps = null;
  stepEls.box.classList.add('is-empty');
  stepEls.msg.textContent = message || 'Press Step by step to run your program one line at a time and watch the variables change.';
  if (!message) stepEls.tab.hidden = true;
  if (had && editor) editor.markLine(null);
  if (!message && !views.find((v) => v.dataset.view === 'steps').hidden) showView('term');
}

function renderStep() {
  const s = steps.list[steps.at];
  const prev = steps.at > 0 ? steps.list[steps.at - 1] : null;
  stepEls.range.value = String(steps.at);
  const where = `line ${s.line}${state.files.length > 1 ? ` of ${s.file}` : ''}`;
  const top = s.stack[s.stack.length - 1];
  stepEls.info.textContent = `Step ${steps.at + 1} of ${steps.list.length}: ${
    s.event === 'end' ? 'the program has finished.' : s.event === 'return' ? `${top.fn} returns ${s.ret} (${where}).` : `about to run ${where}.`}`;

  stepEls.vars.textContent = '';
  s.stack.forEach((frame, depth) => {
    const before = prev && prev.stack[depth] && prev.stack[depth].fn === frame.fn ? prev.stack[depth].vars : null;
    const table = document.createElement('table');
    const caption = document.createElement('caption');
    caption.textContent = frame.fn;
    table.append(caption);
    const names = Object.keys(frame.vars);
    if (!names.length) {
      const row = table.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 2;
      cell.className = 'cx-muted';
      cell.textContent = 'no variables yet';
    }
    for (const name of names) {
      const row = table.insertRow();
      row.insertCell().textContent = name;
      const value = row.insertCell();
      value.textContent = frame.vars[name];
      if (!before || before[name] !== frame.vars[name]) row.className = 'is-new'; // new or changed in this step
    }
    stepEls.vars.append(table);
  });
  stepEls.out.textContent = steps.stdout.slice(0, s.out) || ' ';

  if (s.event !== 'end') {
    const index = state.files.findIndex((f) => f.name === s.file);
    if (index >= 0 && index !== state.active) showFile(index);
    marks.set(s.file, { line: s.line, kind: 'step' });
    editor.markLine(s.line, 'step');
  } else {
    editor.markLine(null);
  }
  for (const b of stepEls.box.querySelectorAll('[data-step]')) {
    const back = b.dataset.step === 'first' || b.dataset.step === 'prev';
    b.disabled = back ? steps.at === 0 : steps.at === steps.list.length - 1;
  }
}

if (stepEls.box) {
  stepEls.box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (!b || !steps) return;
    const last = steps.list.length - 1;
    steps.at = { first: 0, prev: Math.max(0, steps.at - 1), next: Math.min(last, steps.at + 1), last }[b.dataset.step];
    renderStep();
  });
  stepEls.range.addEventListener('input', () => { if (steps) { steps.at = Number(stepEls.range.value); renderStep(); } });
}

// ---------------------------------------------------------------------------
// Toolbar: examples, Java version, share, download, open, settings, full screen

const examples = $('cx-examples');
examples.addEventListener('change', () => {
  const ex = EXAMPLES[lang].find((x) => x.id === examples.value);
  examples.value = '';
  if (!ex) return;
  if (changed() && !confirm('Replace your code with this example? Your current code will be lost.')) return;
  const had = state.java;
  loadProject(fromExample(ex, state.java));
  if (lang === 'java' && state.java !== had) notice(`This example needs Java ${state.java}, so the Java version was changed.`);
  editor.focus();
});

function setJavaVersion(v) {
  state.java = JAVA_VERSIONS.includes(v) ? v : JAVA_VERSIONS[0];
  $('cx-java').value = String(state.java);
  save();
  if (worker && !running) boot(); // restarts the worker with the new version
}
if ($('cx-java')) {
  $('cx-java').value = String(state.java);
  $('cx-java').addEventListener('change', (e) => setJavaVersion(Number(e.target.value)));
}

$('cx-share').addEventListener('click', async () => {
  const code = await encodeProject({ ...state, java: lang === 'java' ? state.java : null });
  const url = `${location.origin}${location.pathname}#code=${code}`;
  const long = url.length > 6000 ? ` It is ${url.length.toLocaleString('en')} characters long, and some apps cut long links.` : '';
  try {
    await navigator.clipboard.writeText(url);
    notice(`Link copied. Anyone who opens it gets this code; nothing is stored on a server.${long}`);
  } catch {
    prompt('Copy this link:', url);
  }
});

function download() {
  const file = state.files[state.active];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([file.content], { type: 'text/plain;charset=utf-8' }));
  a.download = file.name.split('/').pop();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// On a phone the Download and Open buttons are in the Settings menu, to keep the toolbar short.
for (const b of root.querySelectorAll('[data-act="download"]')) b.addEventListener('click', download);

$('cx-open').addEventListener('change', async (e) => {
  const picked = e.target.files[0];
  e.target.value = '';
  if (!picked) return;
  if (picked.size > 1_000_000) { notice('That file is too big (1 MB at most).'); return; }
  const text = await picked.text();
  if (text.includes('\u0000')) { notice('That is not a text file. Open a .py, .java, .txt, .csv or .json file.'); return; }
  let name = picked.name.replace(/[^A-Za-z0-9_.-]/g, '_').replace(/^[.-]+/, '');
  if (nameProblem(name, lang).includes('End the name')) name += '.txt';
  const existing = state.files.findIndex((f) => f.name === name);
  if (existing >= 0) {
    if (!confirm(`Replace the ${name} that is already open?`)) return;
    state.files[existing].content = text.slice(0, MAX_FILE_CHARS);
    editor.forget(name);
    showFile(existing);
    return;
  }
  const problem = nameProblem(name, lang, names());
  if (problem) { notice(`Could not open ${picked.name}: ${problem}`); return; }
  if (state.files.length >= MAX_FILES) { notice(`A project can have up to ${MAX_FILES} files.`); return; }
  state.files.push({ name, content: text.slice(0, MAX_FILE_CHARS) });
  showFile(state.files.length - 1);
});

function applyFont() { root.style.setProperty('--cx-font-size', `${settings.font}px`); }
applyFont();
$('cx-font-down').addEventListener('click', () => { settings.font = Math.max(11, settings.font - 1); applyFont(); saveSettings(); });
$('cx-font-up').addEventListener('click', () => { settings.font = Math.min(24, settings.font + 1); applyFont(); saveSettings(); });
const bind = (id, key, apply) => {
  const box = $(id);
  if (!box) return;
  box.checked = !!settings[key];
  box.addEventListener('change', () => { settings[key] = box.checked; saveSettings(); if (apply) apply(box.checked); });
};
bind('cx-wrap', 'wrap', (on) => editor && editor.setWrap(on));
bind('cx-keep', 'keep');
bind('cx-autoimport', 'autoImport');
$('cx-reset').addEventListener('click', () => {
  if (changed() && !confirm('Start again from the first example? Your current code will be lost.')) return;
  loadProject(fromExample(EXAMPLES[lang][0], state.java));
  root.querySelector('.cx-menu').open = false;
});
// Close the settings menu when clicking outside it.
document.addEventListener('click', (e) => {
  const menu = root.querySelector('.cx-menu');
  if (menu.open && !menu.contains(e.target)) menu.open = false;
});

const fullBtn = $('cx-full');
function setFull(on) {
  root.classList.toggle('is-full', on);
  document.documentElement.classList.toggle('cx-lock', on);
  fullBtn.setAttribute('aria-pressed', String(on));
  fullBtn.textContent = on ? 'Exit full screen' : 'Full screen';
}
fullBtn.addEventListener('click', () => setFull(!root.classList.contains('is-full')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-full') && !e.defaultPrevented && !e.target.closest('.cm-editor')) setFull(false); });

// ---------------------------------------------------------------------------
// Start: a shared link wins over the saved project, and the saved one is kept for one restore

async function start() {
  const hash = /^#code=(.+)$/.exec(location.hash);
  let shared = null;
  if (hash) {
    shared = cleanProject(await decodeProject(hash[1]));
    history.replaceState(null, '', location.pathname + location.search);
  }
  await startEditor();
  if (shared) {
    const own = store.get(KEY);
    loadProject(shared);
    if (own && JSON.stringify(own.files) !== JSON.stringify(shared.files)) {
      notice('You opened shared code. The code you had here before is kept.', { label: 'Bring my code back', run: () => { const p = cleanProject(own); if (p) loadProject(p); } }, 0);
    } else {
      notice('You opened shared code. Press Run to try it.');
    }
  } else if (hash) {
    notice('That shared link is broken or incomplete, so your own code is shown instead.');
  }
  status(`Ready. Press Run or Ctrl + Enter. Your code runs in your browser and is not uploaded.`);
}
start();

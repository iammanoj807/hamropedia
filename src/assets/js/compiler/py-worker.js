// Web Worker for the Python compiler page. It loads Pyodide (CPython compiled to WebAssembly)
// and runs the user's program off the main thread, so the page stays responsive and Stop can
// end a program by ending this worker. Nothing the user types leaves the browser.
import { BOOT_PY, MPL_BACKEND_PY, TURTLE_PY } from './py-runtime.js';

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const post = (m, transfer) => self.postMessage(m, transfer || []);

// Output is sent in small batches. A program that prints in an endless loop would otherwise
// send so many messages that the page could not react to the Stop button.
const pending = { out: '', err: '' };
let windowStart = 0;
let inWindow = 0;
function flush() {
  for (const kind of ['out', 'err']) {
    if (pending[kind]) { post({ type: kind, text: pending[kind] }); pending[kind] = ''; }
  }
}
function writer(kind) {
  const decoder = new TextDecoder();
  return {
    isatty: true,
    write(buffer) {
      pending[kind] += decoder.decode(buffer, { stream: true });
      const now = performance.now();
      if (now - windowStart > 30) { windowStart = now; inWindow = 0; }
      if (++inWindow <= 20 || pending.out.length + pending.err.length > 65536) flush();
      return buffer.length;
    },
  };
}

// Called from Python (see py-runtime.js).
let lineWaiting = null;
self.hpReadLine = () => { flush(); post({ type: 'input' }); return new Promise((resolve) => { lineWaiting = resolve; }); };
self.hpEcho = (line) => { flush(); post({ type: 'echo', text: line }); };
self.hpImage = (bytes) => { flush(); post({ type: 'image', bytes }, [bytes.buffer]); };
self.hpTurtle = (json) => { post({ type: 'turtle', cmds: json }); };

let pyodide = null;
let runProgram = null;
let canType = false; // can Python pause for a typed line (JavaScript Promise Integration)?
let written = [];

const ready = (async () => {
  const { loadPyodide } = await import(`${PYODIDE}pyodide.mjs`);
  pyodide = await loadPyodide({ indexURL: PYODIDE });
  pyodide.setStdout(writer('out'));
  pyodide.setStderr(writer('err'));
  pyodide.FS.mkdirTree('/hp_lib');
  pyodide.FS.writeFile('/hp_lib/hp_mpl_backend.py', MPL_BACKEND_PY);
  pyodide.FS.writeFile('/hp_lib/turtle.py', TURTLE_PY);
  pyodide.runPython(BOOT_PY);
  runProgram = pyodide.globals.get('_hp_run');
  try {
    canType = !!(await pyodide.globals.get('can_run_sync').callPromising());
  } catch {
    canType = false;
  }
  post({ type: 'ready', canType, version: pyodide.runPython('sys.version.split()[0]') });
})().catch((err) => {
  post({ type: 'fatal', text: `Python could not start: ${String(err && err.message || err)}` });
  throw err;
});

/** Loads every package the files import: first Pyodide's own builds, then pure-Python wheels from PyPI. */
async function loadImports(files) {
  const sources = files.filter((f) => f.name.endsWith('.py')).map((f) => f.content);
  const own = new Set(files.map((f) => f.name.replace(/\.py$/, '').split('/')[0]));
  const say = (text) => post({ type: 'status', text });
  for (const src of sources) {
    try {
      await pyodide.loadPackagesFromImports(src, { messageCallback: (m) => { if (/^Loading /.test(m)) say(m.replace(/^Loading /, 'Loading ').slice(0, 120) + '…'); }, errorCallback: () => {} });
    } catch { /* a syntax error in the file: the run itself reports it */ }
  }
  const names = new Set();
  for (const src of sources) {
    try {
      for (const n of pyodide.runPython('import pyodide.code as _c; _c.find_imports')(src).toJs()) names.add(n.split('.')[0]);
    } catch { /* syntax error: reported by the run */ }
  }
  for (const n of own) names.delete(n);
  for (const n of ['turtle', 'tkinter', 'js', 'pyodide', 'micropip']) names.delete(n);
  if (!names.size) return;
  const missing = pyodide.globals.get('_hp_missing')(pyodide.toPy([...names])).toJs();
  if (!missing.length) return;
  say(`Installing ${missing.join(', ')}…`);
  await pyodide.loadPackage('micropip', { messageCallback: () => {}, errorCallback: () => {} });
  const micropip = pyodide.pyimport('micropip');
  for (const name of missing) {
    try {
      await micropip.install(name);
    } catch (err) {
      // The import in the program will raise ModuleNotFoundError; say why here.
      post({ type: 'note', text: `Could not install "${name}": it has no version that runs in the browser (only pure-Python packages and the packages built for Pyodide can be used).` });
    }
  }
}

async function run(m) {
  await ready;
  const started = performance.now();
  try {
    for (const name of written) { try { pyodide.FS.unlink(name); } catch { /* already gone */ } }
    written = [];
    for (const f of m.files) {
      const dir = f.name.includes('/') ? f.name.slice(0, f.name.lastIndexOf('/')) : '';
      if (dir) pyodide.FS.mkdirTree(dir);
      pyodide.FS.writeFile(f.name, f.content);
      written.push(f.name);
    }
    await loadImports(m.files);
    post({ type: 'status', text: '' });
    const main = m.files.find((f) => f.name === m.main);
    const preset = canType ? undefined : pyodide.toPy((m.stdin || []).slice());
    const args = [main.content, m.main, preset, !!m.trace];
    const result = canType ? await runProgram.callPromising(...args) : runProgram(...args);
    const res = result.toJs({ dict_converter: Object.fromEntries });
    result.destroy();
    flush();
    post({ type: 'done', ms: Math.round(performance.now() - started), ok: !!res.ok, error: res.error || null, line: res.line || null, file: res.file || null, exit: res.exit ?? null, steps: res.steps || null });
  } catch (err) {
    flush();
    post({ type: 'done', ms: Math.round(performance.now() - started), ok: false, fatal: String(err && err.message || err).slice(0, 2000) });
  }
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'line') {
    const resolve = lineWaiting;
    lineWaiting = null;
    if (resolve) resolve(m.text);
  } else if (m.type === 'run') {
    run(m);
  }
};

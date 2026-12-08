// Web Worker for the Java compiler page. It loads CheerpJ (a Java virtual machine that runs
// in the browser) and, for each run, starts hp.Launcher, which compiles the files with javac
// and runs the program. Nothing the user types leaves the browser. This is a classic worker
// (not a module), because the CheerpJ loader is a classic script.

const params = new URLSearchParams(self.location.search);
const JAVA_VERSION = Number(params.get('java')) || 21;
const CHEERPJ = 'https://cjrtnc.leaningtech.com/5.0/loader.js';
const post = (m) => self.postMessage(m);

// Output is sent in small batches, so a program printing in an endless loop cannot flood the page.
const pending = { out: '', err: '' };
let windowStart = 0;
let inWindow = 0;
let timer = 0;
function flush() {
  if (timer) { clearTimeout(timer); timer = 0; }
  for (const kind of ['out', 'err']) {
    if (pending[kind]) { post({ type: kind, text: pending[kind] }); pending[kind] = ''; }
  }
}
function write(kind, text) {
  // Keep the order between the two streams: sending one first empties the other.
  if (pending[kind === 'out' ? 'err' : 'out']) flush();
  pending[kind] += text;
  const now = performance.now();
  if (now - windowStart > 30) { windowStart = now; inWindow = 0; }
  if (++inWindow <= 20 || pending[kind].length > 65536) flush();
  else if (!timer) timer = setTimeout(flush, 40);
}

let lineWaiting = null;
// Java native methods of hp.Term (src/java-launcher/hp/Term.java).
const natives = {
  Java_hp_Term_readLine() { flush(); post({ type: 'input' }); return new Promise((resolve) => { lineWaiting = resolve; }); },
  Java_hp_Term_write(lib, fd, text) { write(fd === 2 ? 'err' : 'out', text); },
  Java_hp_Term_diagnostic(lib, kind, file, line, col, message) { post({ type: 'diag', kind, file, line, col, message }); },
  Java_hp_Term_phase(lib, name, detail) { flush(); post({ type: 'phase', name, detail }); },
};

let ready;
try {
  importScripts(CHEERPJ);
  ready = cheerpjInit({ version: JAVA_VERSION, status: 'none', natives }).then(() => post({ type: 'ready', version: JAVA_VERSION, canType: true }));
  ready.catch((err) => post({ type: 'fatal', text: `Java could not start: ${String(err && err.message || err)}` }));
} catch (err) {
  post({ type: 'fatal', text: `Java could not start: ${String(err && err.message || err)}` });
}

async function run(m) {
  const started = performance.now();
  try {
    await ready;
    const encoder = new TextEncoder();
    m.files.forEach((f, i) => cheerpOSAddStringFile(`/str/f${i}`, encoder.encode(f.content)));
    const code = await cheerpjRunMain('hp.Launcher', '/app/vendor/java/hp-launcher.jar', m.main || '-', '/str/', String(m.files.length), ...m.files.map((f) => f.name), ...(m.args || []));
    flush();
    post({ type: 'done', ms: Math.round(performance.now() - started), ok: code === 0, exit: code });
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

// The output panel of the compiler pages: program output as it arrives, plots and the turtle
// canvas in the place they were produced, and a typing line when the program asks for input.

const MAX_CHARS = 400_000; // older output is dropped beyond this, so an endless loop cannot fill memory
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;

export function createTerminal(root) {
  root.classList.add('cx-term');
  root.tabIndex = 0;
  const body = document.createElement('div');
  body.className = 'cx-term-body';
  root.append(body);

  let queue = [];        // [kind, text] waiting for the next frame
  let frame = 0;
  let chars = 0;
  let note = null;       // the "earlier output was removed" line, once output has been cut
  let lastSpan = null;
  let waiting = null;    // { field, resolve } while the program waits for a line
  let transcript = '';   // every character of program output, for the step-by-step view

  const atBottom = () => root.scrollHeight - root.scrollTop - root.clientHeight < 40;
  const toBottom = () => { root.scrollTop = root.scrollHeight; };

  function trim() {
    if (!note) {
      note = document.createElement('span');
      note.className = 'cx-t cx-t-sys';
      note.textContent = '[earlier output was removed to keep the page fast]\n';
      body.prepend(note);
    }
    // Remove a good chunk past the limit, so this is not needed again on every frame.
    let over = chars - MAX_CHARS + 50_000;
    let node = note.nextSibling;
    while (over > 0 && node && node !== (waiting && waiting.wrap)) {
      const next = node.nextSibling;
      const len = node.textContent.length;
      if (node.nodeType === 1 && node.classList.contains('cx-t') && len > over) {
        node.textContent = node.textContent.slice(over);
        chars -= over;
        break;
      }
      chars -= len;
      over -= len;
      if (node === lastSpan) lastSpan = null;
      node.remove();
      node = next;
    }
  }

  function render() {
    frame = 0;
    if (!queue.length) return;
    const stick = atBottom();
    const batch = queue;
    queue = [];
    for (const [kind, text] of batch) {
      if (lastSpan && lastSpan.dataset.kind === kind && lastSpan.nextSibling === (waiting ? waiting.wrap : null)) {
        lastSpan.append(text);
      } else {
        const span = document.createElement('span');
        span.className = `cx-t cx-t-${kind}`;
        span.dataset.kind = kind;
        span.textContent = text;
        if (waiting) body.insertBefore(span, waiting.wrap); else body.append(span);
        lastSpan = span;
      }
      chars += text.length;
    }
    if (chars > MAX_CHARS) trim();
    if (stick) toBottom();
  }

  function write(text, kind = 'out') {
    if (!text) return;
    text = text.replace(ANSI, '').replace(/\r\n/g, '\n').replace(/\r/g, '');
    if (kind === 'out' || kind === 'in') transcript += text;
    queue.push([kind, text]);
    if (!frame) frame = requestAnimationFrame(render);
  }

  function block(node) {
    render();
    const stick = atBottom();
    const wrap = document.createElement('div');
    wrap.className = 'cx-block';
    wrap.append(node);
    if (waiting) body.insertBefore(wrap, waiting.wrap); else body.append(wrap);
    lastSpan = null;
    if (stick) requestAnimationFrame(toBottom);
    return wrap;
  }

  /** Shows a plot (PNG bytes) with a download link. */
  function image(bytes, name) {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    const fig = document.createElement('figure');
    fig.className = 'cx-plot';
    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Chart drawn by the program';
    img.addEventListener('load', () => { if (atBottom() || root.scrollHeight - root.scrollTop - root.clientHeight < img.height + 80) toBottom(); });
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.className = 'cx-mini';
    a.textContent = 'Download PNG';
    fig.append(img, a);
    block(fig);
  }

  /** Shows a typing line at the end of the output. Resolves with the line, or null for end of input (Ctrl+D). */
  function readLine() {
    render();
    return new Promise((resolve) => {
      const wrap = document.createElement('span');
      wrap.className = 'cx-input';
      const field = document.createElement('input');
      field.type = 'text';
      field.size = 14;
      field.autocomplete = 'off';
      field.autocapitalize = 'off';
      field.spellcheck = false;
      field.setAttribute('autocorrect', 'off');
      field.setAttribute('enterkeyhint', 'send');
      field.setAttribute('aria-label', 'Type the input your program is waiting for, then press Enter');
      const eof = document.createElement('button');
      eof.type = 'button';
      eof.className = 'cx-mini';
      eof.textContent = 'End input';
      eof.title = 'Tell the program there is no more input (Ctrl + D)';
      wrap.append(field, eof);
      body.append(wrap);
      waiting = { wrap, field, resolve };
      root.classList.add('is-waiting');
      const finish = (value) => {
        if (!waiting || waiting.wrap !== wrap) return;
        waiting = null;
        root.classList.remove('is-waiting');
        wrap.remove();
        if (value !== null) write(value + '\n', 'in');
        resolve(value);
      };
      field.addEventListener('input', () => { field.size = Math.max(14, field.value.length + 2); });
      field.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(field.value); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); finish(null); }
      });
      eof.addEventListener('click', () => finish(null));
      toBottom();
      // Don't pull the page to the terminal on a phone if the reader has scrolled away from it.
      const r = root.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) field.focus({ preventScroll: true });
    });
  }

  function cancelInput() {
    if (!waiting) return;
    const w = waiting;
    waiting = null;
    root.classList.remove('is-waiting');
    w.wrap.remove();
  }

  function clear() {
    cancelInput();
    queue = [];
    for (const img of body.querySelectorAll('img[src^="blob:"]')) URL.revokeObjectURL(img.src);
    body.textContent = '';
    chars = 0;
    note = null;
    lastSpan = null;
    transcript = '';
  }

  // Clicking anywhere in the panel puts the cursor in the typing line (unless text is being selected).
  root.addEventListener('click', (e) => {
    if (waiting && !String(getSelection()) && !e.target.closest('a, button')) waiting.field.focus();
  });

  return {
    write, image, block, readLine, cancelInput, clear,
    isWaiting: () => !!waiting,
    /** Everything the program printed and read so far. */
    transcript: () => transcript,
    text: () => { render(); return body.innerText; },
    flush: render,
  };
}

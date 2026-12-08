// Draws what the Python turtle module asks for (see TURTLE_PY in py-runtime.js). The program
// runs in a worker and sends drawing commands; this plays them on a canvas, at the speed the
// program chose with speed(), so the drawing appears stroke by stroke as in real turtle.

// Shapes as in Python's turtle, pointing up; they are turned to the turtle's heading.
const SHAPES = {
  classic: [[0, 0], [-5, -9], [0, -7], [5, -9]],
  arrow: [[-10, 0], [10, 0], [0, 10]],
  triangle: [[10, -5.77], [0, 11.55], [-10, -5.77]],
  square: [[10, -10], [10, 10], [-10, 10], [-10, -10]],
  circle: Array.from({ length: 20 }, (_, i) => [10 * Math.cos((i * Math.PI) / 10), 10 * Math.sin((i * Math.PI) / 10)]),
  turtle: [[0, 16], [-2, 14], [-1, 10], [-4, 7], [-7, 9], [-9, 8], [-6, 5], [-7, 1], [-5, -3], [-8, -6], [-6, -8], [-4, -5], [0, -7], [4, -5], [6, -8], [8, -6], [5, -3], [7, 1], [6, 5], [9, 8], [7, 9], [4, 7], [1, 10], [2, 14]],
};
// Pixels per second for speed 1 … 10 (0 draws at once).
const VELOCITY = [0, 70, 130, 200, 290, 400, 540, 720, 960, 1300, 1900];

export function createTurtleCanvas() {
  const el = document.createElement('figure');
  el.className = 'cx-turtle';
  const caption = document.createElement('figcaption');
  const title = document.createElement('span');
  title.textContent = 'Turtle';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'cx-mini';
  skip.textContent = 'Finish drawing';
  skip.hidden = true;
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'cx-mini';
  save.textContent = 'Download PNG';
  caption.append(title, skip, save);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Drawing made by the turtle program');
  el.append(caption, canvas);

  const ctx = canvas.getContext('2d');
  const ink = document.createElement('canvas'); // everything already drawn, without the turtles
  const inkCtx = ink.getContext('2d');
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  let W = 640, H = 480, bg = 'white';
  let items = [];              // finished drawing: lines, dots, fills, text, stamps
  const turtles = new Map();   // id → { x, y, h, visible, shape, pen, fill, sw, sl, fillStart }
  let queue = [];
  let moving = null;           // the stroke being animated
  let raf = 0;
  let instant = false;         // "Finish drawing" was pressed
  let held = false;            // tracer(0): show nothing new until update()
  let dirty = true;

  function resize(w, h) {
    W = w; H = h;
    for (const c of [canvas, ink]) { c.width = Math.round(W * ratio); c.height = Math.round(H * ratio); }
    canvas.style.aspectRatio = `${W} / ${H}`;
    canvas.style.maxWidth = `${W}px`;
    redrawInk();
  }
  const world = (c) => { c.setTransform(ratio, 0, 0, -ratio, (W * ratio) / 2, (H * ratio) / 2); };

  function drawItem(c, it) {
    if (it.t === 'line') {
      world(c);
      c.beginPath(); c.moveTo(it.x1, it.y1); c.lineTo(it.x2, it.y2);
      c.strokeStyle = it.c; c.lineWidth = it.w; c.lineCap = 'round'; c.stroke();
    } else if (it.t === 'dot') {
      world(c);
      c.beginPath(); c.arc(it.x, it.y, it.s / 2, 0, Math.PI * 2); c.fillStyle = it.c; c.fill();
    } else if (it.t === 'fill') {
      world(c);
      c.beginPath();
      for (let i = 0; i < it.p.length; i += 2) { if (i) c.lineTo(it.p[i], it.p[i + 1]); else c.moveTo(it.p[i], it.p[i + 1]); }
      c.closePath(); c.fillStyle = it.c; c.fill('evenodd');
    } else if (it.t === 'text') {
      c.setTransform(ratio, 0, 0, ratio, (W * ratio) / 2, (H * ratio) / 2);
      c.font = `${/italic/.test(it.style) ? 'italic ' : ''}${/bold/.test(it.style) ? 'bold ' : ''}${Math.max(6, it.size * 1.33)}px ${JSON.stringify(it.font)}, sans-serif`;
      c.textAlign = it.align === 'center' ? 'center' : it.align === 'right' ? 'right' : 'left';
      c.textBaseline = 'alphabetic';
      c.fillStyle = it.c;
      c.fillText(it.text, it.x, -it.y);
    } else if (it.t === 'stamp') {
      drawTurtle(c, it);
    }
  }

  function drawTurtle(c, t) {
    const shape = SHAPES[t.shape] || (t.shape === 'blank' ? null : SHAPES.classic);
    if (!shape) return;
    world(c);
    const a = ((t.h - 90) * Math.PI) / 180;
    const cos = Math.cos(a), sin = Math.sin(a);
    c.beginPath();
    shape.forEach(([px, py], i) => {
      const sx = px * (t.sw || 1), sy = py * (t.sl || 1);
      const x = t.x + sx * cos - sy * sin, y = t.y + sx * sin + sy * cos;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    });
    c.closePath();
    c.fillStyle = t.fill; c.fill();
    c.strokeStyle = t.pen; c.lineWidth = 1; c.stroke();
  }

  function redrawInk() {
    inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkCtx.clearRect(0, 0, ink.width, ink.height);
    for (const it of items) drawItem(inkCtx, it);
    dirty = true;
  }
  function add(it, at) {
    if (at === undefined || at >= items.length) { items.push(it); drawItem(inkCtx, it); }
    else { items.splice(at, 0, it); redrawInk(); }
    dirty = true;
  }

  function paint() {
    if (!dirty || held) return;
    dirty = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(ink, 0, 0);
    if (moving && moving.down) drawItem(ctx, { t: 'line', x1: moving.x1, y1: moving.y1, x2: moving.x, y2: moving.y, c: moving.c, w: moving.w });
    for (const t of turtles.values()) if (t.visible) drawTurtle(ctx, t);
  }

  const turtle = (id) => {
    if (!turtles.has(id)) turtles.set(id, { x: 0, y: 0, h: 0, visible: true, shape: 'classic', pen: 'black', fill: 'black', sw: 1, sl: 1, fillStart: null });
    return turtles.get(id);
  };

  /** Applies one command. Returns true when it started an animated stroke. */
  function apply(cmd) {
    const [op, id] = cmd;
    switch (op) {
      case 'init': case 'size': resize(cmd[1], cmd[2]); break;
      case 'new': { const t = turtle(id); t.shape = cmd[2]; t.visible = !!cmd[3]; dirty = true; break; }
      case 'go': {
        const t = turtle(id);
        const [, , x1, y1, x2, y2, down, color, width, speed] = cmd;
        const dist = Math.hypot(x2 - x1, y2 - y1);
        if (speed > 0 && !instant && !held && dist > 0.5) {
          moving = { id, x1, y1, x2, y2, x: x1, y: y1, down: !!down, c: color, w: width, dist, v: VELOCITY[Math.min(10, speed)], start: performance.now() };
          return true;
        }
        if (down) add({ t: 'line', tid: id, x1, y1, x2, y2, c: color, w: width });
        t.x = x2; t.y = y2; dirty = true;
        break;
      }
      case 'head': turtle(id).h = cmd[2]; dirty = true; break;
      case 'set': { const t = turtle(id); t.x = cmd[2]; t.y = cmd[3]; t.h = cmd[4]; t.visible = !!cmd[5]; dirty = true; break; }
      case 'look': { const t = turtle(id); t.pen = cmd[2]; t.fill = cmd[3]; dirty = true; break; }
      case 'show': turtle(id).visible = !!cmd[2]; dirty = true; break;
      case 'shape': { const t = turtle(id); t.shape = cmd[2]; t.sw = cmd[3]; t.sl = cmd[4]; dirty = true; break; }
      case 'dot': add({ t: 'dot', tid: id, x: cmd[2], y: cmd[3], s: cmd[4], c: cmd[5] }); break;
      case 'stamp': { const t = turtle(id); add({ t: 'stamp', tid: id, x: t.x, y: t.y, h: t.h, shape: t.shape, pen: t.pen, fill: t.fill, sw: t.sw, sl: t.sl }); break; }
      case 'write': add({ t: 'text', tid: id, x: cmd[2], y: cmd[3], text: cmd[4], align: cmd[5], font: cmd[6], size: cmd[7], style: cmd[8], c: cmd[9] }); break;
      case 'bfill': turtle(id).fillStart = items.length; break;
      case 'efill': {
        const t = turtle(id);
        // The fill goes under the outline that was drawn while filling.
        if (cmd[2].length >= 6) add({ t: 'fill', tid: id, p: cmd[2], c: cmd[3] }, t.fillStart === null ? undefined : t.fillStart);
        t.fillStart = null;
        break;
      }
      case 'clear': items = items.filter((it) => it.tid !== id); redrawInk(); break;
      case 'reset': items = []; turtles.clear(); bg = 'white'; redrawInk(); break;
      case 'bg': bg = cmd[1]; dirty = true; break;
      case 'title': title.textContent = cmd[1] || 'Turtle'; break;
      case 'tracer': held = cmd[1] === 0; if (!held) dirty = true; break;
      case 'update': { const was = held; held = false; dirty = true; paint(); held = was; break; }
      default: break;
    }
    return false;
  }

  function tick(now) {
    raf = 0;
    const deadline = now + 10;
    for (;;) {
      if (moving) {
        const m = moving;
        const k = instant ? 1 : Math.min(1, ((now - m.start) / 1000) * m.v / m.dist);
        m.x = m.x1 + (m.x2 - m.x1) * k;
        m.y = m.y1 + (m.y2 - m.y1) * k;
        const t = turtle(m.id);
        t.x = m.x; t.y = m.y;
        dirty = true;
        if (k < 1) break;
        moving = null;
        if (m.down) add({ t: 'line', tid: m.id, x1: m.x1, y1: m.y1, x2: m.x2, y2: m.y2, c: m.c, w: m.w });
        // The next stroke starts where this one's time ended, so many short strokes keep their pace.
        now = Math.min(performance.now(), m.start + (m.dist / m.v) * 1000);
      }
      if (!queue.length) break;
      if (apply(queue.shift())) { moving.start = now; continue; }
      if (performance.now() > deadline && !instant) break;
    }
    paint();
    const busy = !!moving || queue.length > 0;
    skip.hidden = !busy;
    if (busy) raf = requestAnimationFrame(tick);
  }

  skip.addEventListener('click', () => { instant = true; if (!raf) raf = requestAnimationFrame(tick); });
  save.addEventListener('click', () => {
    paint();
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'turtle.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  });

  resize(W, H);
  return {
    el,
    /** cmds: the JSON list sent by the turtle module. */
    push(cmds) {
      for (const c of cmds) queue.push(c);
      if (!raf) raf = requestAnimationFrame(tick);
    },
    /** The program ended: anything held back by tracer(0) is shown. */
    done() { queue.push(['tracer', 1]); if (!raf) raf = requestAnimationFrame(tick); },
    stop() { queue = []; moving = null; held = false; dirty = true; paint(); skip.hidden = true; },
  };
}

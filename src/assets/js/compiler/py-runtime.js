// Python code that the Python compiler page loads into Pyodide before it runs a program:
// the runner (input, errors, step recording), the Matplotlib backend that sends plots to the
// page, and a turtle module that draws on the page's canvas.

/** Runs once when the worker starts. Defines _hp_run, which the worker calls for every run. */
export const BOOT_PY = String.raw`
import sys, io, os, types, json, traceback, importlib
os.environ['MPLBACKEND'] = 'module://hp_mpl_backend'
import js
from pyodide.ffi import run_sync, can_run_sync, to_js

_HP_DIR = '/home/pyodide'
_HP_LIB = '/hp_lib'
os.makedirs(_HP_LIB, exist_ok=True)
os.makedirs(_HP_DIR, exist_ok=True)
os.chdir(_HP_DIR)
for _p in (_HP_LIB, _HP_DIR):
    if _p in sys.path: sys.path.remove(_p)
sys.path.insert(0, _HP_LIB)   # our turtle and Matplotlib backend
sys.path.insert(0, _HP_DIR)   # the user's own files come first, as with "python main.py"

_HP_MAX_STEPS = 1500


class _HpStdin(io.TextIOBase):
    """sys.stdin. Asks the page for each line; without stack switching it reads the lines given up front."""

    def __init__(self, preset=None):
        self._buf = ''
        self._eof = False
        self._preset = preset

    def readable(self):
        return True

    def isatty(self):
        return self._preset is None

    def _fill(self):
        if self._eof:
            return False
        sys.stdout.flush()
        sys.stderr.flush()
        if self._preset is not None:
            line = self._preset.pop(0) if self._preset else None
            if line is not None:
                js.hpEcho(line)
        else:
            if 'turtle' in sys.modules:
                sys.modules['turtle']._flush()
            line = run_sync(js.hpReadLine())
        if not isinstance(line, str):   # JavaScript null: input was closed (Ctrl+D)
            self._eof = True
            return False
        self._buf += line + '\n'
        return True

    def readline(self, size=-1):
        if '\n' not in self._buf:
            self._fill()
        i = self._buf.find('\n')
        end = len(self._buf) if i < 0 else i + 1
        if size is not None and size >= 0:
            end = min(end, size)
        out, self._buf = self._buf[:end], self._buf[end:]
        return out

    def read(self, size=-1):
        if size is None or size < 0:
            while self._fill():
                pass
            out, self._buf = self._buf, ''
            return out
        while len(self._buf) < size and self._fill():
            pass
        out, self._buf = self._buf[:size], self._buf[size:]
        return out


class _HpCount(io.TextIOBase):
    """Passes text on to the real stdout and counts it, so each recorded step knows the output so far."""

    def __init__(self, real):
        self._real = real
        self.count = 0

    def writable(self):
        return True

    def isatty(self):
        return True

    def write(self, s):
        self.count += len(s)
        return self._real.write(s)

    def flush(self):
        self._real.flush()


def _hp_user_file(name):
    return bool(name) and not name.startswith('<') and (not os.path.isabs(name) or name.startswith(_HP_DIR + '/'))


def _hp_short(name):
    return name[len(_HP_DIR) + 1:] if name.startswith(_HP_DIR + '/') else name


def _hp_snapshot(frame):
    out = {}
    for k, v in list(frame.f_locals.items()):
        if k.startswith('__') or len(out) >= 40:
            continue
        if isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, types.MethodType, type)):
            continue
        try:
            r = repr(v)
        except Exception:
            r = '<cannot show>'
        if len(r) > 140:
            r = r[:137] + '...'
        out[k] = r
    return out


def _hp_run(src, filename, preset, trace):
    """Runs one program as __main__. Returns a dict: ok, error, line, file, exit, steps."""
    real_out = sys.stdout
    sys.stdin = _HpStdin(preset)
    for name in list(sys.modules):
        f = getattr(sys.modules[name], '__file__', None)
        if name == '__main__' or (f and f.startswith(_HP_DIR + '/')):
            del sys.modules[name]
    importlib.invalidate_caches()
    mod = types.ModuleType('__main__')
    mod.__file__ = filename
    sys.modules['__main__'] = mod
    res = {'ok': True}
    steps = []
    state = {'truncated': False}
    counter = None

    def stack_of(frame):
        stack = []
        f = frame
        while f is not None:
            fn = f.f_code.co_filename
            if _hp_user_file(fn):
                name = f.f_code.co_name
                stack.append({'fn': 'main program' if name == '<module>' else name + '()', 'file': _hp_short(fn), 'line': f.f_lineno, 'vars': _hp_snapshot(f)})
            f = f.f_back
        stack.reverse()
        return stack

    def tracer(frame, event, arg):
        fn = frame.f_code.co_filename
        if not _hp_user_file(fn):
            return None
        if event == 'line' or (event == 'return' and frame.f_code.co_name != '<module>'):
            if len(steps) >= _HP_MAX_STEPS:
                state['truncated'] = True
                sys.settrace(None)
                return None
            step = {'file': _hp_short(fn), 'line': frame.f_lineno, 'event': event, 'stack': stack_of(frame), 'out': counter.count}
            if event == 'return':
                try:
                    r = repr(arg)
                except Exception:
                    r = '<cannot show>'
                step['ret'] = r if len(r) <= 140 else r[:137] + '...'
            steps.append(step)
        return tracer

    try:
        code = compile(src, filename, 'exec')
        if trace:
            counter = _HpCount(real_out)
            sys.stdout = counter
            sys.settrace(tracer)
        try:
            exec(code, mod.__dict__)
        finally:
            sys.settrace(None)
    except SystemExit as e:
        if e.code is None or isinstance(e.code, int):
            res['exit'] = e.code or 0
        else:
            print(e.code, file=sys.stderr)
            res['exit'] = 1
    except BaseException as e:
        tb = e.__traceback__
        if isinstance(e, SyntaxError) and (tb is None or tb.tb_next is None):
            tb = None
            res['line'] = e.lineno
            res['file'] = _hp_short(e.filename or filename)
        else:
            # Drop this runner's own frames from the top of the traceback.
            while tb is not None and not _hp_user_file(tb.tb_frame.f_code.co_filename) and tb.tb_next is not None:
                tb = tb.tb_next
            t = tb
            while t is not None:
                if _hp_user_file(t.tb_frame.f_code.co_filename):
                    res['line'] = t.tb_lineno
                    res['file'] = _hp_short(t.tb_frame.f_code.co_filename)
                t = t.tb_next
            if isinstance(e, SyntaxError) and e.filename and _hp_user_file(e.filename):
                res['line'] = e.lineno
                res['file'] = _hp_short(e.filename)
        sys.stdout.flush()
        text = ''.join(traceback.format_exception(type(e), e, tb))
        sys.stderr.write(text.replace('File "' + _HP_DIR + '/', 'File "'))
        res['ok'] = False
        res['error'] = type(e).__name__
    finally:
        sys.stdout = real_out
        try:
            if 'matplotlib.pyplot' in sys.modules:
                sys.modules['matplotlib.pyplot'].show()
            if 'turtle' in sys.modules:
                sys.modules['turtle']._flush()
        except Exception:
            traceback.print_exc()
        sys.stdout.flush()
        sys.stderr.flush()
    if trace:
        if not state['truncated']:
            steps.append({'file': _hp_short(filename), 'line': 0, 'event': 'end', 'out': counter.count if counter else 0,
                          'stack': [{'fn': 'main program', 'file': _hp_short(filename), 'line': 0, 'vars': _hp_snapshot(types.SimpleNamespace(f_locals=mod.__dict__))}]})
        res['steps'] = json.dumps({'steps': steps, 'truncated': state['truncated'], 'max': _HP_MAX_STEPS})
    return res


def _hp_missing(names):
    """Of the imported module names, those that nothing installed can provide yet."""
    import importlib.util
    out = []
    for n in names:
        try:
            if importlib.util.find_spec(n) is None:
                out.append(n)
        except Exception:
            out.append(n)
    return out
`;

/** A Matplotlib backend: plt.show() sends every open figure to the page as a PNG. */
export const MPL_BACKEND_PY = String.raw`
import io, warnings
import js
from pyodide.ffi import to_js
from matplotlib.backend_bases import FigureManagerBase
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib._pylab_helpers import Gcf


def _send(figure):
    buf = io.BytesIO()
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        figure.savefig(buf, format='png', dpi=110, bbox_inches='tight')
    js.hpImage(to_js(buf.getvalue()))


class FigureManager(FigureManagerBase):
    def show(self):
        _send(self.canvas.figure)

    @classmethod
    def pyplot_show(cls, *, block=None):
        for manager in Gcf.get_all_fig_managers():
            _send(manager.canvas.figure)
        Gcf.destroy_all()


class FigureCanvas(FigureCanvasAgg):
    manager_class = FigureManager


def show(*args, **kwargs):
    FigureManager.pyplot_show()
`;

/** turtle for the browser: the usual drawing commands, sent to the page as a list of strokes. */
export const TURTLE_PY = String.raw`
"""turtle for the browser.

The drawing commands of Python's turtle module. Instead of a Tk window, each command is sent
to the page, which draws it on a canvas. Mouse, keyboard and timer events are not available.
"""
import math, json, time, sys
import js

__all__ = []
_cmds = []
_last = [0.0]
_turtles = []
_ids = [0]
_cfg = {'colormode': 1.0, 'tracer': 1, 'delay': 10, 'w': 640, 'h': 480, 'bg': 'white', 'title': '', 'noted': False}


class TurtleGraphicsError(Exception):
    pass


class Terminator(Exception):
    pass


class Vec2D(tuple):
    def __new__(cls, x, y):
        return tuple.__new__(cls, (x, y))

    def __add__(self, other):
        return Vec2D(self[0] + other[0], self[1] + other[1])

    def __sub__(self, other):
        return Vec2D(self[0] - other[0], self[1] - other[1])

    def __mul__(self, other):
        if isinstance(other, Vec2D):
            return self[0] * other[0] + self[1] * other[1]
        return Vec2D(self[0] * other, self[1] * other)

    def __rmul__(self, other):
        return Vec2D(self[0] * other, self[1] * other)

    def __neg__(self):
        return Vec2D(-self[0], -self[1])

    def __abs__(self):
        return math.hypot(*self)

    def rotate(self, angle):
        perp = Vec2D(-self[1], self[0])
        angle = math.radians(angle)
        c, s = math.cos(angle), math.sin(angle)
        return Vec2D(self[0] * c + perp[0] * s, self[1] * c + perp[1] * s)

    def __repr__(self):
        return '(%.2f,%.2f)' % self


def _flush():
    if _cmds:
        js.hpTurtle(json.dumps(_cmds))
        _cmds.clear()
    _last[0] = time.monotonic()


def _emit(*cmd):
    _cmds.append(cmd)
    if len(_cmds) >= 400 or time.monotonic() - _last[0] > 0.04:
        _flush()


def _r(v):
    return round(float(v), 2)


def _css(c):
    if isinstance(c, str):
        s = c.strip()
        if not s:
            raise TurtleGraphicsError('bad color string: %r' % (c,))
        return s if s.startswith('#') else s.replace(' ', '').lower()
    try:
        r, g, b = c
    except Exception:
        raise TurtleGraphicsError('bad color arguments: %r' % (c,))
    if _cfg['colormode'] == 1.0:
        r, g, b = r * 255, g * 255, b * 255
    r, g, b = (int(round(v)) for v in (r, g, b))
    if not all(0 <= v <= 255 for v in (r, g, b)):
        raise TurtleGraphicsError('bad color sequence: %r' % (c,))
    return '#%02x%02x%02x' % (r, g, b)


def _color_arg(args):
    if len(args) == 1:
        return _css(args[0])
    if len(args) == 3:
        return _css(args)
    raise TurtleGraphicsError('bad color arguments: %r' % (args,))


def _note_events():
    if not _cfg['noted']:
        _cfg['noted'] = True
        print('Note: mouse, keyboard and timer events of turtle do not work in this online compiler; the drawing commands do.', file=sys.stderr)


_SPEEDS = {'fastest': 0, 'fast': 10, 'normal': 6, 'slow': 3, 'slowest': 1}


class Turtle:
    def __init__(self, shape='classic', undobuffersize=1000, visible=True):
        self._id = _ids[0]
        _ids[0] += 1
        self._x = 0.0
        self._y = 0.0
        self._h = 0.0          # degrees, 0 = east, counter-clockwise
        self._full = 360.0
        self._down = True
        self._pen = 'black'
        self._fill = 'black'
        self._size = 1
        self._speed = 3
        self._visible = visible
        self._shape = shape
        self._stretch = (1.0, 1.0, 1)
        self._filling = False
        self._pts = []
        _turtles.append(self)
        Screen()
        _emit('new', self._id, shape, 1 if visible else 0)

    # --- helpers
    def _deg(self, a):
        return a * 360.0 / self._full

    def _spd(self):
        return 0 if _cfg['tracer'] == 0 else self._speed

    def _moveto(self, x, y):
        x0, y0 = self._x, self._y
        self._x, self._y = float(x), float(y)
        if self._filling:
            self._pts.append((self._x, self._y))
        _emit('go', self._id, _r(x0), _r(y0), _r(self._x), _r(self._y), 1 if self._down else 0, self._pen, self._size, self._spd())

    def _turn(self, deg):
        self._h = (self._h + deg) % 360.0
        _emit('head', self._id, _r(self._h))

    # --- moving
    def forward(self, distance):
        a = math.radians(self._h)
        self._moveto(self._x + distance * math.cos(a), self._y + distance * math.sin(a))
    fd = forward

    def backward(self, distance):
        self.forward(-distance)
    bk = back = backward

    def left(self, angle):
        self._turn(self._deg(angle))
    lt = left

    def right(self, angle):
        self._turn(-self._deg(angle))
    rt = right

    def goto(self, x, y=None):
        if y is None:
            if isinstance(x, Turtle):
                x, y = x._x, x._y
            else:
                x, y = x
        self._moveto(x, y)
    setpos = setposition = goto

    def teleport(self, x=None, y=None, *, fill_gap=False):
        down = self._down
        self._down = False
        self._moveto(self._x if x is None else x, self._y if y is None else y)
        self._down = down

    def setx(self, x):
        self._moveto(x, self._y)

    def sety(self, y):
        self._moveto(self._x, y)

    def setheading(self, to_angle):
        self._h = self._deg(to_angle) % 360.0
        _emit('head', self._id, _r(self._h))
    seth = setheading

    def home(self):
        self._moveto(0, 0)
        self.setheading(0)

    def circle(self, radius, extent=None, steps=None):
        if extent is None:
            extent = self._full
        ext = self._deg(extent)
        if steps is None:
            frac = abs(ext) / 360.0
            steps = 1 + int(min(11 + abs(radius) / 6.0, 59.0) * frac)
        w = 1.0 * ext / steps
        w2 = 0.5 * w
        l = 2.0 * radius * math.sin(math.radians(w2))
        if radius < 0:
            l, w, w2 = -l, -w, -w2
        self._turn(w2)
        for _ in range(steps):
            self.forward(l)
            self._turn(w)
        self._turn(-w2)

    def dot(self, size=None, *color):
        if not color and isinstance(size, (str, tuple, list)):
            color, size = (size,), None
        if size is None:
            size = max(self._size + 4, 2 * self._size)
        c = _color_arg(color) if color else self._pen
        _emit('dot', self._id, _r(self._x), _r(self._y), _r(size), c)

    def stamp(self):
        _emit('stamp', self._id)
        return 0

    def clearstamp(self, stampid):
        pass

    def clearstamps(self, n=None):
        pass

    def undo(self):
        pass

    def speed(self, speed=None):
        if speed is None:
            return self._speed
        if speed in _SPEEDS:
            speed = _SPEEDS[speed]
        elif 0.5 < speed < 10.5:
            speed = int(round(speed))
        else:
            speed = 0
        self._speed = speed

    # --- where am I
    def position(self):
        return Vec2D(self._x, self._y)
    pos = position

    def xcor(self):
        return self._x

    def ycor(self):
        return self._y

    def heading(self):
        return self._h * self._full / 360.0

    def towards(self, x, y=None):
        if y is None:
            if isinstance(x, Turtle):
                x, y = x._x, x._y
            else:
                x, y = x
        a = math.degrees(math.atan2(y - self._y, x - self._x)) % 360.0
        return a * self._full / 360.0

    def distance(self, x, y=None):
        if y is None:
            if isinstance(x, Turtle):
                x, y = x._x, x._y
            else:
                x, y = x
        return math.hypot(x - self._x, y - self._y)

    def degrees(self, fullcircle=360.0):
        self._full = float(fullcircle)

    def radians(self):
        self._full = 2 * math.pi

    # --- pen
    def pendown(self):
        self._down = True
    pd = down = pendown

    def penup(self):
        self._down = False
    pu = up = penup

    def isdown(self):
        return self._down

    def pensize(self, width=None):
        if width is None:
            return self._size
        self._size = width
    width = pensize

    def pen(self, pen=None, **pendict):
        d = dict(pen or {}, **pendict)
        if not d:
            return {'shown': self._visible, 'pendown': self._down, 'pencolor': self._pen, 'fillcolor': self._fill, 'pensize': self._size, 'speed': self._speed}
        if 'pendown' in d: self._down = d['pendown']
        if 'pencolor' in d: self.pencolor(d['pencolor'])
        if 'fillcolor' in d: self.fillcolor(d['fillcolor'])
        if 'pensize' in d: self._size = d['pensize']
        if 'speed' in d: self.speed(d['speed'])
        if 'shown' in d: self.showturtle() if d['shown'] else self.hideturtle()

    def _look(self):
        _emit('look', self._id, self._pen, self._fill)

    def color(self, *args):
        if not args:
            return self._pen, self._fill
        if len(args) == 2:
            self._pen, self._fill = _css(args[0]), _css(args[1])
        else:
            self._pen = self._fill = _color_arg(args)
        self._look()

    def pencolor(self, *args):
        if not args:
            return self._pen
        self._pen = _color_arg(args)
        self._look()

    def fillcolor(self, *args):
        if not args:
            return self._fill
        self._fill = _color_arg(args)
        self._look()

    def filling(self):
        return self._filling

    def begin_fill(self):
        self._filling = True
        self._pts = [(self._x, self._y)]
        _emit('bfill', self._id)

    def end_fill(self):
        if self._filling:
            flat = [_r(v) for p in self._pts for v in p]
            _emit('efill', self._id, flat, self._fill)
        self._filling = False
        self._pts = []

    def reset(self):
        _emit('clear', self._id)
        self._x = self._y = self._h = 0.0
        self._down, self._pen, self._fill, self._size, self._speed = True, 'black', 'black', 1, 3
        self._filling, self._pts, self._visible = False, [], True
        _emit('set', self._id, 0, 0, 0, 1)
        self._look()

    def clear(self):
        _emit('clear', self._id)

    def write(self, arg, move=False, align='left', font=('Arial', 8, 'normal')):
        f = list(font) + ['Arial', 8, 'normal'][len(font):]
        _emit('write', self._id, _r(self._x), _r(self._y), str(arg), str(align).lower(), str(f[0]), float(f[1]), str(f[2]), self._pen)

    # --- the turtle itself
    def showturtle(self):
        self._visible = True
        _emit('show', self._id, 1)
    st = showturtle

    def hideturtle(self):
        self._visible = False
        _emit('show', self._id, 0)
    ht = hideturtle

    def isvisible(self):
        return self._visible

    def shape(self, name=None):
        if name is None:
            return self._shape
        self._shape = name
        _emit('shape', self._id, name, self._stretch[0], self._stretch[1])

    def shapesize(self, stretch_wid=None, stretch_len=None, outline=None):
        if stretch_wid is None and stretch_len is None and outline is None:
            return self._stretch
        w = self._stretch[0] if stretch_wid is None else stretch_wid
        l = w if stretch_len is None and stretch_wid is not None else (self._stretch[1] if stretch_len is None else stretch_len)
        self._stretch = (w, l, self._stretch[2] if outline is None else outline)
        _emit('shape', self._id, self._shape, w, l)
    turtlesize = shapesize

    def resizemode(self, rmode=None):
        return 'noresize'

    def tilt(self, angle):
        pass

    def tiltangle(self, angle=None):
        return 0.0

    def getscreen(self):
        return Screen()

    def getturtle(self):
        return self
    getpen = getturtle

    def clone(self):
        t = Turtle(self._shape, visible=self._visible)
        t._x, t._y, t._h, t._down, t._pen, t._fill, t._size, t._speed = self._x, self._y, self._h, self._down, self._pen, self._fill, self._size, self._speed
        _emit('set', t._id, _r(t._x), _r(t._y), _r(t._h), 1 if t._visible else 0)
        t._look()
        return t

    def onclick(self, fun, btn=1, add=None):
        _note_events()

    onrelease = ondrag = onclick

    def setundobuffer(self, size):
        pass

    def undobufferentries(self):
        return 0


RawTurtle = Pen = RawPen = Turtle


class _Screen:
    def bgcolor(self, *args):
        if not args:
            return _cfg['bg']
        _cfg['bg'] = _color_arg(args)
        _emit('bg', _cfg['bg'])

    def bgpic(self, picname=None):
        return 'nopic'

    def title(self, titlestring):
        _cfg['title'] = str(titlestring)
        _emit('title', _cfg['title'])

    def setup(self, width=0.5, height=0.75, startx=None, starty=None):
        w = 640 if isinstance(width, float) and width <= 1 else int(width)
        h = 480 if isinstance(height, float) and height <= 1 else int(height)
        _cfg['w'], _cfg['h'] = max(100, min(w, 1600)), max(100, min(h, 1200))
        _emit('size', _cfg['w'], _cfg['h'])

    def screensize(self, canvwidth=None, canvheight=None, bg=None):
        if canvwidth is None and canvheight is None and bg is None:
            return _cfg['w'], _cfg['h']
        if bg is not None:
            self.bgcolor(bg)

    def window_width(self):
        return _cfg['w']

    def window_height(self):
        return _cfg['h']

    def tracer(self, n=None, delay=None):
        if n is None:
            return _cfg['tracer']
        _cfg['tracer'] = int(n)
        _emit('tracer', _cfg['tracer'])

    def update(self):
        _emit('update')
        _flush()

    def delay(self, delay=None):
        if delay is None:
            return _cfg['delay']
        _cfg['delay'] = int(delay)

    def colormode(self, cmode=None):
        if cmode is None:
            return _cfg['colormode']
        if cmode == 1.0:
            _cfg['colormode'] = 1.0
        elif cmode == 255:
            _cfg['colormode'] = 255
        else:
            raise TurtleGraphicsError('bad colormode: %r (use 1.0 or 255)' % (cmode,))

    def mode(self, mode=None):
        if mode is None:
            return 'standard'
        if str(mode).lower() != 'standard':
            print('Note: only turtle mode "standard" is available in this online compiler.', file=sys.stderr)

    def setworldcoordinates(self, llx, lly, urx, ury):
        print('Note: setworldcoordinates() is not available in this online compiler.', file=sys.stderr)

    def clear(self):
        _emit('reset')
        _cfg['bg'] = 'white'
        for t in _turtles:
            t._x = t._y = t._h = 0.0
    clearscreen = clear

    def reset(self):
        for t in list(_turtles):
            t.reset()
    resetscreen = reset

    def turtles(self):
        return list(_turtles)

    def mainloop(self):
        _flush()
    done = mainloop

    def exitonclick(self):
        _flush()

    def bye(self):
        _flush()

    def listen(self, xdummy=None, ydummy=None):
        pass

    def onkey(self, fun, key=None):
        _note_events()
    onkeyrelease = onkeypress = onkey

    def onclick(self, fun, btn=1, add=None):
        _note_events()
    onscreenclick = onclick

    def ontimer(self, fun, t=0):
        _note_events()

    def textinput(self, title, prompt):
        return input(str(prompt) + ' ')

    def numinput(self, title, prompt, default=None, minval=None, maxval=None):
        text = input(str(prompt) + ' ')
        if text.strip() == '' and default is not None:
            return default
        return float(text)

    def register_shape(self, name, shape=None):
        pass
    addshape = register_shape

    def getshapes(self):
        return ['arrow', 'blank', 'circle', 'classic', 'square', 'triangle', 'turtle']

    def getcanvas(self):
        return self


_screen = None
_default = None


def Screen():
    global _screen
    if _screen is None:
        _screen = _Screen()
        _emit('init', _cfg['w'], _cfg['h'])
    return _screen


TurtleScreen = Screen


def _turtle():
    global _default
    if _default is None:
        _default = Turtle()
    return _default


def _wrap(name, getter):
    def f(*args, **kwargs):
        return getattr(getter(), name)(*args, **kwargs)
    f.__name__ = name
    return f


for _name in [n for n in dir(Turtle) if not n.startswith('_')]:
    globals()[_name] = _wrap(_name, _turtle)
    __all__.append(_name)
for _name in ['bgcolor', 'bgpic', 'title', 'setup', 'screensize', 'window_width', 'window_height', 'tracer', 'update',
              'delay', 'colormode', 'mode', 'setworldcoordinates', 'clearscreen', 'resetscreen', 'turtles', 'mainloop',
              'done', 'exitonclick', 'bye', 'listen', 'onkey', 'onkeypress', 'onkeyrelease', 'onscreenclick', 'ontimer',
              'textinput', 'numinput', 'register_shape', 'addshape', 'getshapes', 'getcanvas']:
    globals()[_name] = _wrap(_name, Screen)
    __all__.append(_name)
__all__ += ['Screen', 'TurtleScreen', 'Turtle', 'RawTurtle', 'Pen', 'RawPen', 'Vec2D', 'Terminator', 'TurtleGraphicsError']
`;

// The two code tools: /tools/python-compiler/ and /tools/java-compiler/. Both share one
// interface (src/assets/js/tool-compiler.js); the program runs in the reader's browser, with
// Pyodide for Python and CheerpJ for Java, so there is no server and nothing to sign up for.
import { esc } from '../lib/util.js';
import { toolPage, toolBySlug } from './tools.js';
import { EXAMPLES } from '../assets/js/compiler/examples.js';

const PYODIDE = 'https://pyodide.org/en/stable/';
const PYODIDE_PACKAGES = 'https://pyodide.org/en/stable/usage/packages-in-pyodide.html';
const PYODIDE_LIMITS = 'https://pyodide.org/en/stable/usage/wasm-constraints.html';
const PY_GLOSSARY = 'https://docs.python.org/3/glossary.html#term-interpreted';
const CHEERPJ = 'https://cheerpj.com/';
const JAVA_ROADMAP = 'https://www.oracle.com/java/technologies/java-se-support-roadmap.html';

const ICON = {
  run: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  steps: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M10 7l7 5-7 5V7Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};

function exampleOptions(lang) {
  const groups = [];
  for (const ex of EXAMPLES[lang]) {
    let g = groups.find((x) => x.name === ex.group);
    if (!g) groups.push((g = { name: ex.group, items: [] }));
    g.items.push(ex);
  }
  return groups
    .map((g) => `<optgroup label="${esc(g.name)}">${g.items.map((ex) => `<option value="${esc(ex.id)}">${esc(ex.title)}</option>`).join('')}</optgroup>`)
    .join('');
}

function compilerHtml(lang) {
  const py = lang === 'python';
  return `<div class="tool cx" id="cx" data-lang="${lang}">
  <div class="cx-bar" role="toolbar" aria-label="${py ? 'Python' : 'Java'} compiler">
    <button type="button" class="btn cx-run" id="cx-run" title="Run (Ctrl + Enter)">${ICON.run}<span>Run</span></button>
    <button type="button" class="btn cx-stop" id="cx-stop" hidden>${ICON.stop}<span>Stop</span></button>
    ${py ? `<button type="button" class="btn-ghost" id="cx-steps-btn" title="Run the program and replay it one line at a time">${ICON.steps}<span>Step by step</span></button>` : ''}
    ${py ? '' : `<label class="cx-field"><span>Java</span><select id="cx-java" aria-label="Java version"><option value="21">21</option><option value="25">25</option><option value="17">17</option><option value="11">11</option></select></label>`}
    <select id="cx-examples" class="cx-select" aria-label="Load an example program"><option value="">Examples…</option>${exampleOptions(lang)}</select>
    <span class="cx-gap"></span>
    <button type="button" class="btn-ghost" id="cx-share" title="Copy a link that opens this code">Share</button>
    <button type="button" class="btn-ghost cx-wide" data-act="download" title="Save the open file to your device">Download</button>
    <label class="btn-ghost file-btn cx-wide" for="cx-open" title="Open a file from your device">Open</label>
    <input type="file" id="cx-open" accept="${py ? '.py,.txt,.csv,.json,.tsv,.md,.dat,text/*' : '.java,.txt,.csv,.json,text/*'}" hidden>
    <details class="cx-menu">
      <summary class="btn-ghost">Settings</summary>
      <div class="cx-menu-body">
        <div class="cx-menu-row"><span>Text size</span><span><button type="button" class="btn-ghost" id="cx-font-down" aria-label="Smaller text">A−</button> <button type="button" class="btn-ghost" id="cx-font-up" aria-label="Larger text">A+</button></span></div>
        <label class="switch"><input type="checkbox" id="cx-wrap"><span>Wrap long lines</span></label>
        ${py ? '' : '<label class="switch"><input type="checkbox" id="cx-autoimport"><span>Auto import (Scanner, ArrayList…)</span></label>'}
        <label class="switch"><input type="checkbox" id="cx-keep"><span>Keep output between runs</span></label>
        <div class="cx-menu-row cx-narrow"><button type="button" class="btn-ghost" data-act="download">Download file</button><label class="btn-ghost file-btn" for="cx-open">Open a file</label></div>
        <button type="button" class="btn-ghost" id="cx-reset">Start again from the first example</button>
      </div>
    </details>
    <button type="button" class="btn-ghost" id="cx-full" aria-pressed="false">Full screen</button>
  </div>
  <p class="cx-notice" id="cx-notice" role="status" hidden></p>
  <div class="cx-main">
    <section class="cx-pane cx-code" aria-label="Code">
      <div class="cx-tabs" id="cx-tabs" role="tablist" aria-label="Files"></div>
      <div class="cx-editor" id="cx-editor"><p class="cx-loading">Loading the editor…</p><noscript><p class="cx-loading">This tool needs JavaScript. Turn it on in your browser to write and run code here.</p></noscript></div>
    </section>
    <section class="cx-pane cx-out" id="cx-out" aria-label="Output">
      <div class="cx-outbar">
        <div class="cx-seg" role="tablist" aria-label="Output panel">
          <button type="button" role="tab" aria-selected="true" data-show="term">Output</button>
          <button type="button" role="tab" aria-selected="false" data-show="stdin">Input</button>
          ${py ? '<button type="button" role="tab" aria-selected="false" data-show="steps" hidden>Steps</button>' : ''}
        </div>
        <span class="cx-gap"></span>
        <button type="button" class="cx-mini" id="cx-copy">Copy</button>
        <button type="button" class="cx-mini" id="cx-clear">Clear</button>
      </div>
      <div class="cx-view" data-view="term" id="cx-term" role="log" aria-label="Program output"></div>
      <div class="cx-view cx-stdin" data-view="stdin" hidden>
        <label for="cx-stdin">Input for your program (optional)</label>
        <textarea id="cx-stdin" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="One value per line, for example:&#10;Sita&#10;18"></textarea>
        <p class="tool-note">Your program reads these lines first, in order. When they run out, it waits for you to type in the Output panel.</p>
        <p class="tool-note cx-notype" id="cx-notype" hidden><strong>Your browser can’t pause ${py ? 'Python' : 'the program'} while you type.</strong> Put every input here before you press Run, one value per line.</p>
      </div>
      ${py ? `<div class="cx-view cx-steps is-empty" data-view="steps" id="cx-steps" hidden>
        <div class="cx-steps-bar">
          <button type="button" class="btn-ghost" data-step="first" aria-label="First step">⏮</button>
          <button type="button" class="btn-ghost" data-step="prev">◀ Back</button>
          <input type="range" id="cx-step-range" min="0" max="0" value="0" aria-label="Step">
          <button type="button" class="btn-ghost" data-step="next">Next ▶</button>
          <button type="button" class="btn-ghost" data-step="last" aria-label="Last step">⏭</button>
        </div>
        <p class="cx-step-info" id="cx-step-info" aria-live="polite"></p>
        <p class="tool-note" id="cx-step-msg"></p>
        <div class="cx-steps-grid">
          <div><h3>Variables</h3><div id="cx-step-vars"></div></div>
          <div><h3>Output so far</h3><pre id="cx-step-out"></pre></div>
        </div>
      </div>` : ''}
    </section>
  </div>
  <div class="cx-foot">
    <p class="cx-status" id="cx-status" role="status" aria-live="polite">Loading…</p>
    <p class="cx-credit">${py ? `Python 3.14 by <a href="${PYODIDE}" target="_blank" rel="noopener">Pyodide</a>` : `Built with <a href="${CHEERPJ}" target="_blank" rel="noopener">CheerpJ</a>`}</p>
  </div>
</div>`;
}

// ---------------------------------------------------------------------------

export function renderPythonCompiler(version) {
  const t = toolBySlug('python-compiler');
  const explainer = `<h2>How to run Python code online</h2>
<ol>
<li><strong>Write your code</strong> in the editor, or pick a program from <strong>Examples</strong>. The editor colours your code, indents it and suggests names as you type.</li>
<li><strong>Press Run</strong> (or <kbd>Ctrl</kbd> + <kbd>Enter</kbd>). The first run downloads Python itself, about 6 MB; after that it starts in about a second.</li>
<li><strong>Read the result</strong> in the Output panel. When your program calls <code>input()</code>, a typing line appears there: type your answer and press <kbd>Enter</kbd>.</li>
</ol>
<p>There is nothing to install and no account. Your code is saved in your browser, so it is still here when you come back.</p>

<h2>What this Python compiler can do</h2>
<ul>
<li><strong>Input while the program runs.</strong> <code>input()</code> and <code>sys.stdin</code> work as they do in a terminal: the program stops, you type, it carries on. You can also put all the input in the <strong>Input</strong> tab before you run.</li>
<li><strong>NumPy, pandas, Matplotlib and more.</strong> Write <code>import numpy</code> and the library is downloaded and loaded for you. No <code>pip install</code> is needed.</li>
<li><strong>Charts in the output.</strong> <code>plt.show()</code> puts the chart in the Output panel, with a button to download it as a PNG.</li>
<li><strong>Turtle graphics.</strong> <code>import turtle</code> draws on a canvas in the Output panel, stroke by stroke, at the speed your program sets.</li>
<li><strong>Step by step.</strong> Press <strong>Step by step</strong> to replay your program one line at a time and watch every variable change. It is the quickest way to find out why a loop or a function gives the wrong answer.</li>
<li><strong>Several files.</strong> Add files with the <strong>+</strong> button: other <code>.py</code> files you can <code>import</code>, or <code>.txt</code> and <code>.csv</code> files your program can open and read.</li>
<li><strong>Errors you can find.</strong> When Python raises an error, the line is marked in the editor and the full traceback is in the Output panel.</li>
<li><strong>Share and save.</strong> <strong>Share</strong> copies a link that holds your code. <strong>Download</strong> saves the open file, and <strong>Open</strong> brings in a file from your device.</li>
</ul>

<h2>Python libraries you can use</h2>
<div class="table-wrap"><table>
<thead><tr><th>Kind</th><th>Examples</th><th>How to use it</th></tr></thead>
<tbody>
<tr><td>Standard library</td><td><code>math</code>, <code>random</code>, <code>datetime</code>, <code>json</code>, <code>csv</code>, <code>re</code>, <code>collections</code>, <code>itertools</code>, <code>sqlite3</code></td><td>Just <code>import</code> it</td></tr>
<tr><td>Scientific packages built for the browser</td><td>NumPy, pandas, Matplotlib, SciPy, scikit-learn, SymPy, Pillow, NetworkX, statsmodels</td><td>Just <code>import</code> it: it downloads on the first use</td></tr>
<tr><td>Pure-Python packages from PyPI</td><td><code>tabulate</code>, <code>seaborn</code>, <code>nepali-datetime</code> and many others</td><td>Just <code>import</code> it: it is installed from PyPI when you run</td></tr>
<tr><td>Not available</td><td><code>tkinter</code>, windows made with <code>pygame</code>, threads, <code>multiprocessing</code>, network sockets</td><td>These need a desktop Python</td></tr>
</tbody>
</table></div>
<p>Python here is <a href="${PYODIDE}" rel="noopener">Pyodide</a>: the standard Python (CPython) built to run inside a browser. The Pyodide project lists <a href="${PYODIDE_PACKAGES}" rel="noopener">every package it has built</a> and <a href="${PYODIDE_LIMITS}" rel="noopener">what does not work in a browser</a>. A package from PyPI works only if it is written in pure Python, so a few that need their own compiled code can’t be installed here.</p>

<h2>Turtle in an online Python compiler</h2>
<p>The usual drawing commands work: <code>forward</code>, <code>left</code>, <code>goto</code>, <code>circle</code>, <code>dot</code>, <code>color</code>, <code>begin_fill</code>, <code>write</code>, <code>speed</code>, <code>bgcolor</code>, several turtles at once, and <code>tracer</code> with <code>update</code>. Try the two turtle programs under <strong>Examples</strong>. Programs that wait for mouse clicks, key presses or timers (<code>onclick</code>, <code>onkey</code>, <code>ontimer</code>) don’t work here, because the drawing is replayed on the page and not in a live window.</p>

<h2>Is Python compiled or interpreted?</h2>
<p>People search for a “Python compiler”, but Python is usually called an interpreted language. The Python documentation puts it this way: Python is interpreted, “though the distinction can be blurry because of the presence of the bytecode compiler” (<a href="${PY_GLOSSARY}" rel="noopener">Python glossary</a>). Your code is first compiled to bytecode, and the interpreter then runs that bytecode. This page does the same, in your browser. So it is an online Python compiler, interpreter, editor and IDE in one; the names differ, the tool is the same.</p>

<h2>Limits to know about</h2>
<ul>
<li><strong>Speed and memory.</strong> Python in a browser is slower than Python installed on your computer, and very large data can run out of memory. For lessons, assignments, interview practice and small data work it is fast enough.</li>
<li><strong>The internet is needed</strong> to load Python and each library the first time. Your browser keeps them afterwards.</li>
<li><strong>Files are temporary.</strong> A file your program writes with <code>open()</code> exists while the page is open. The code in your tabs is saved; files created by the program are not.</li>
<li><strong>Typing input</strong> while the program runs needs a current version of Chrome, Edge, Firefox or Safari. In an older browser the page tells you, and you use the Input tab.</li>
</ul>
<p>Need Java too? Use the <a href="/tools/java-compiler/">online Java compiler</a>. Learning Python for data science or AI? Read <a href="/how-to-learn-machine-learning-free/">how to learn machine learning for free</a>.</p>`;

  const faqs = [
    { q: 'Is this online Python compiler free?', a: 'Yes. It is free, with no sign-up, no run limit and no time limit. Your program runs on your own device, not on a paid server, which is why there is nothing to charge for.' },
    { q: 'Which Python version does it run?', a: `Python 3.14, through <a href="${PYODIDE}" rel="noopener">Pyodide</a>, which is the standard Python (CPython) built for the browser. The exact version is shown under the editor once Python has started. Python 2 is not supported.` },
    { q: 'Can my program take input?', a: 'Yes. When the program reaches <code>input()</code>, a typing line appears in the Output panel: type the value and press Enter. If you would rather prepare the input, put it in the Input tab, one value per line, and the program reads it in order.' },
    { q: 'Does it have all Python modules and libraries?', a: `It has the standard library and the packages built for the browser, among them NumPy, pandas, Matplotlib, SciPy and scikit-learn, and it installs pure-Python packages from PyPI when you import them. It does not have every package: those that need a desktop, such as <code>tkinter</code>, can’t run in a browser.` },
    { q: 'Can I use turtle, tkinter or pygame?', a: 'Turtle works: <code>import turtle</code> draws on a canvas in the Output panel. <code>tkinter</code> and pygame windows do not, because a browser tab can’t open desktop windows. For those two, install Python on a computer.' },
    { q: 'Can I plot graphs with Matplotlib?', a: 'Yes. Import <code>matplotlib.pyplot</code>, draw your chart and call <code>plt.show()</code>. The chart appears in the Output panel, and you can download it as a PNG image. Charts drawn with pandas or seaborn appear the same way.' },
    { q: 'Does it work on a phone?', a: 'Yes. It works in the browser on Android phones, iPhones and tablets: the editor is on top and the output below. A phone has less memory than a computer, so big libraries such as pandas take longer to load.' },
    { q: 'Is my code private?', a: 'Yes. Your code runs inside your browser and is not uploaded to Hamropedia or to any other server. It is saved only in your browser’s storage. A Share link contains the code itself, so only the people you send the link to can see it.' },
    { q: 'How do I save or share my code?', a: 'Your code is saved in your browser automatically. Press Download to keep the open file on your device. Press Share to copy a link: the code is packed into the link itself, so it opens the same program on any device.' },
    { q: 'Why is the first run slow?', a: 'The first run downloads Python, about 6 MB, and any library you import, such as NumPy or pandas. Your browser keeps them, so later runs start in about a second. On mobile data, load a big library once on Wi-Fi.' },
  ];

  return toolPage({
    t,
    h1: 'Online Python Compiler',
    title: 'Online Python Compiler: Run Code with Input, NumPy & Turtle',
    description: 'Free online Python compiler: run Python 3 in your browser with live input(), NumPy, pandas, Matplotlib charts and turtle. Step-by-step view, no sign-up.',
    lead: 'Write and run <strong>Python 3</strong> in your browser. Type input while your program runs, use <strong>NumPy, pandas and Matplotlib</strong>, draw with <strong>turtle</strong>, and replay your code step by step. Free, no sign-up, and your code stays on your device.',
    toolHtml: compilerHtml('python'),
    explainer,
    faqs,
    script: '/assets/js/tool-compiler.js',
  })(version);
}

export function renderJavaCompiler(version) {
  const t = toolBySlug('java-compiler');
  const explainer = `<h2>How to compile and run Java online</h2>
<ol>
<li><strong>Write your code</strong> in the editor, or pick a program from <strong>Examples</strong>. Suggestions appear as you type: try <code>sout</code>, <code>main</code> or <code>fori</code> and press <kbd>Enter</kbd>.</li>
<li><strong>Press Run</strong> (or <kbd>Ctrl</kbd> + <kbd>Enter</kbd>). Your files are compiled with <code>javac</code> and the program starts. The first run downloads Java itself, about 15 MB; later runs take a second or two.</li>
<li><strong>Read the result</strong> in the Output panel. When your program reads from <code>Scanner</code>, a typing line appears there: type the value and press <kbd>Enter</kbd>.</li>
</ol>
<p>There is no JDK to install and no account. Your code is saved in your browser, so it is still here when you come back.</p>

<h2>What this Java compiler can do</h2>
<ul>
<li><strong>Scanner input while the program runs.</strong> <code>Scanner</code>, <code>BufferedReader</code> and <code>System.in</code> work as they do in a terminal: the program stops, you type, it carries on. You can also put all the input in the <strong>Input</strong> tab before you run.</li>
<li><strong>Suggestions and auto import.</strong> The editor suggests keywords, common classes and their methods: type <code>sc.</code> after <code>Scanner sc</code> to see <code>nextInt()</code>, <code>nextLine()</code> and the rest. When you use <code>Scanner</code>, <code>ArrayList</code> or <code>HashMap</code> without importing it, the <code>import</code> line is added for you.</li>
<li><strong>Any class name.</strong> Your class does not have to be called <code>Main</code>. The file is named after its public class for you, and the class that has <code>main</code> is the one that runs.</li>
<li><strong>Several files and packages.</strong> Add classes in their own files with the <strong>+</strong> button. A file that begins with <code>package shapes;</code> is compiled in that package.</li>
<li><strong>Java 21, 25, 17 or 11.</strong> Choose the version in the toolbar. Records, text blocks, <code>var</code> and pattern matching for <code>switch</code> work in the versions that have them.</li>
<li><strong>Compiler errors in place.</strong> Every error is underlined in the editor at its line and column, and printed in the Output panel exactly as <code>javac</code> writes it. Warnings are marked in yellow.</li>
<li><strong>Share and save.</strong> <strong>Share</strong> copies a link that holds your code and the Java version. <strong>Download</strong> saves the open file, and <strong>Open</strong> brings in a file from your device.</li>
</ul>

<h2>Which Java version should I choose?</h2>
<div class="table-wrap"><table>
<thead><tr><th>Version</th><th>Released</th><th>Good to know</th></tr></thead>
<tbody>
<tr><td>Java 21 (LTS)</td><td>September 2023</td><td>The default here. Has records, text blocks, sealed classes and pattern matching for <code>switch</code>.</td></tr>
<tr><td>Java 25 (LTS)</td><td>September 2025</td><td>The newest long-term version. CheerpJ, which runs Java on this page, still calls its Java 25 support a preview.</td></tr>
<tr><td>Java 17 (LTS)</td><td>September 2021</td><td>Still common in colleges and companies. Has records and text blocks.</td></tr>
<tr><td>Java 11 (LTS)</td><td>September 2018</td><td>For older course material. Has <code>var</code>, but no records or text blocks.</td></tr>
</tbody>
</table></div>
<p>LTS means long-term support. The versions and dates are from Oracle’s <a href="${JAVA_ROADMAP}" rel="noopener">Java SE support roadmap</a>. If your course or textbook does not name a version, use Java 21: programs written for Java 8, 11 or 17 compile on it unchanged in almost every case.</p>

<h2>How it works</h2>
<p>This is a real compiler, not only an editor. Your code is compiled by <code>javac</code>, the standard Java compiler from OpenJDK, and the result runs on a Java virtual machine. Both run inside your browser tab through <a href="${CHEERPJ}" rel="noopener">CheerpJ</a>, so your code is never sent to a server.</p>

<h2>Limits to know about</h2>
<ul>
<li><strong>Console programs only.</strong> Programs that print and read text work. Windows made with Swing, AWT or JavaFX are not shown.</li>
<li><strong>The standard library only.</strong> Everything in the JDK is there, such as <code>java.util</code>, <code>java.io</code>, <code>java.time</code> and streams. Outside libraries (Maven or Gradle dependencies, JAR files) can’t be added.</li>
<li><strong>No line numbers in a stack trace.</strong> When your program throws an exception, the trace names the exception and each method, as in <code>at Main.divide(Main.java)</code>, but not the line. Compiler errors do show the line and column.</li>
<li><strong>Speed.</strong> Java in a browser is slower than Java installed on your computer. For lessons, lab programs and interview practice it is fast enough.</li>
<li><strong>The internet is needed</strong> to load Java the first time. Your browser keeps it afterwards.</li>
</ul>
<p>Need Python too? Use the <a href="/tools/python-compiler/">online Python compiler</a>, which also runs NumPy, pandas and turtle.</p>`;

  const faqs = [
    { q: 'Is this online Java compiler free?', a: 'Yes. It is free, with no sign-up, no run limit and no time limit. Your program is compiled and run on your own device, not on a paid server, which is why there is nothing to charge for.' },
    { q: 'Which Java version does it use?', a: `Java 21 by default, and you can switch to Java 25, 17 or 11 in the toolbar. All four are long-term support versions on Oracle’s <a href="${JAVA_ROADMAP}" rel="noopener">Java SE support roadmap</a>. Java 8 is not offered, but programs written for Java 8 compile on Java 11 and later in almost every case.` },
    { q: 'Can my program read input with Scanner?', a: 'Yes. When the program reaches <code>sc.nextInt()</code> or <code>sc.nextLine()</code>, a typing line appears in the Output panel: type the value and press Enter. To prepare the input, put it in the Input tab, one value per line, and the program reads it in order.' },
    { q: 'Does my class have to be named Main?', a: 'No. Name your class anything. A public class must be in a file of the same name, so the page names the file for you when it compiles. The class that contains <code>public static void main(String[] args)</code> is the one that runs.' },
    { q: 'Does it give suggestions and auto import?', a: 'Yes. As you type, the editor suggests keywords, code snippets such as <code>sout</code> and <code>fori</code>, common classes and their methods. When your code uses a class such as <code>Scanner</code> or <code>ArrayList</code> without an import, the import line is added when you run. You can switch auto import off in Settings.' },
    { q: 'Can I use more than one file or class?', a: 'Yes. Press + to add a file, and put each public class in its own file. You can also keep several classes that are not public in one file. Files that begin with a <code>package</code> line are compiled into that package, and can be imported from the other files.' },
    { q: 'Can I run Swing or JavaFX programs?', a: 'No. This page runs console programs: those that print text and read from the keyboard. A program that opens a window with Swing, AWT or JavaFX compiles, but the window is not shown. For those, install a JDK on a computer.' },
    { q: 'Does it work on a phone?', a: 'Yes. It works in the browser on Android phones, iPhones and tablets: the editor is on top and the output below. The first run downloads about 15 MB, so use Wi-Fi for it if your mobile data is limited.' },
    { q: 'Is my code private?', a: 'Yes. Your code is compiled and run inside your browser and is not uploaded to Hamropedia or to any other server. It is saved only in your browser’s storage. A Share link contains the code itself, so only the people you send the link to can see it.' },
    { q: 'Why is the first run slow?', a: 'The first run downloads the Java runtime and compiler, about 15 MB, and warms them up, which can take ten seconds or more on a slow connection. Your browser keeps the files, so later runs compile and start in a second or two.' },
  ];

  return toolPage({
    t,
    h1: 'Online Java Compiler',
    title: 'Online Java Compiler: Run Java 21 with Input & Suggestions',
    description: 'Free online Java compiler: compile and run Java 21, 25, 17 or 11 in your browser with Scanner input, code suggestions, auto import and several files.',
    lead: 'Compile and run <strong>Java</strong> in your browser. Type <strong>Scanner input</strong> while your program runs, get <strong>suggestions and auto import</strong> as you write, and use several files. Java 21, 25, 17 or 11. Free, no sign-up, and your code stays on your device.',
    toolHtml: compilerHtml('java'),
    explainer,
    faqs,
    script: '/assets/js/tool-compiler.js',
  })(version);
}

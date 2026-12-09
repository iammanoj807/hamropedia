// The three typing pages. They share one tool (src/assets/js/tool-typing.js); each page fixes
// its own mode with data-page, and each targets its own search:
//   /tools/nepali-typing-test/      "nepali typing test"      speed test, or your own text
//   /tools/nepali-typing-practice/  "nepali typing practice"  the drill course
//   /tools/loksewa-typing-test/     "loksewa typing test"     the Lok Sewa typing test by post
// The exam rules come from the syllabuses on psc.gov.np and live in
// src/assets/js/lib/typing-data.js; the tables here are built from the same data, so the pages
// and the tool cannot disagree.
import { esc } from '../lib/util.js';
import { toolPage, toolBySlug } from './tools.js';
import { PSC_EXAMS, PASSAGES_NE, WORDS_NE } from '../assets/js/lib/typing-data.js';
import { buildCourse } from '../assets/js/lib/typing.js';

const LTK = 'https://ltk.org.np/keyboard_layouts.php';
const READ_ON = '8 December 2026';
const PAGES = [
  { page: 'test', path: '/tools/nepali-typing-test/', name: 'Speed test' },
  { page: 'practice', path: '/tools/nepali-typing-practice/', name: 'Practice drills' },
  { page: 'exam', path: '/tools/loksewa-typing-test/', name: 'Loksewa exam' },
];

// The course as the practice page offers it with a Nepali layout (the English course has the same shape).
const COURSE = buildCourse('traditional', WORDS_NE, PASSAGES_NE);
const COURSE_GROUPS = [...new Set(COURSE.map((d) => d.group))].map((g) => ({ name: g, drills: COURSE.filter((d) => d.group === g) }));

function typingHtml(page) {
  const nav = PAGES.map((p) => (p.page === page ? `<span aria-current="page">${p.name}</span>` : `<a href="${p.path}">${p.name}</a>`)).join('');
  return `<div class="tool tt" id="tt" data-page="${page}">
  <nav class="tt-pages" aria-label="Typing tools">${nav}</nav>
  <div class="tt-top">
    <label class="tt-field">Keyboard<select id="tt-layout">
      <option value="traditional">Nepali: Unicode Traditional</option>
      <option value="preeti">Nepali: Preeti</option>
      <option value="own">Nepali: my own keyboard (Romanized, phone…)</option>
      <option value="english">English</option>
    </select></label>
    ${page === 'test' ? `<div class="tt-modes" role="tablist" aria-label="What to type">
      <button type="button" role="tab" data-testmode="timed" aria-selected="true">Timed test</button>
      <button type="button" role="tab" data-testmode="custom" aria-selected="false">Your text</button>
    </div>` : ''}
  </div>
  <div class="tt-options" id="tt-options"></div>
  <p class="tool-note" id="tt-own-note" hidden>Switch your device to its Nepali keyboard (Romanized, Traditional, or a phone keyboard) and type. This mode checks the Nepali text you produce, whichever keys you press.</p>
  <div class="tt-bar">
    <p class="tt-label" id="tt-label"></p>
    <dl class="tt-stats">
      <div><dt id="tt-time-label">Time left</dt><dd id="tt-time">0:00</dd></div>
      <div><dt>WPM</dt><dd id="tt-wpm">0</dd></div>
      <div><dt>Accuracy</dt><dd id="tt-acc">100%</dd></div>
      <div><dt>Words</dt><dd id="tt-words">0</dd></div>
      <div><dt>Wrong</dt><dd id="tt-wrong">0</dd></div>
    </dl>
  </div>
  <div class="tt-text" id="tt-text" aria-label="Text to type"></div>
  <p class="tool-note" id="tt-note" hidden></p>
  <div class="tt-entry">
    <label for="tt-input" class="sr-only">Type the highlighted word here</label>
    <input type="text" id="tt-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type the highlighted word, then Space. The clock starts with your first key.">
    <button type="button" class="btn-ghost" id="tt-restart">Restart</button>
    <button type="button" class="btn-ghost" id="tt-full" aria-pressed="false">Full screen</button>
  </div>
  <p class="tt-hint" id="tt-hint" aria-live="off"></p>
  <div class="tt-kb" id="tt-kb" aria-hidden="true"></div>
  <label class="switch tt-kb-switch"><input type="checkbox" id="tt-show-kb" checked><span>Show the keyboard and the next key</span></label>
  <section class="tt-result" id="tt-result" aria-live="polite" hidden></section>
  <details class="tt-history" id="tt-history" hidden><summary>Your last results</summary><div id="tt-history-body"></div></details>
</div>`;
}

const slabRows = (slabs) => slabs.map(([from, marks], i, all) => {
  const to = all[i + 1] ? all[i + 1][0] : null;
  return `<tr><td>${i === 0 ? `less than ${to}` : to === null ? `${from} or more` : `${from} to under ${to}`}</td><td>${marks}</td></tr>`;
}).join('');
const slabTables = (exam) => `<div class="tt-two">
<div class="table-wrap"><table><caption>Devanagari: ${exam.ne.words} words, ${exam.minutes} minutes</caption><thead><tr><th>Correct words a minute</th><th>Marks</th></tr></thead><tbody>${slabRows(exam.ne.slabs)}</tbody></table></div>
<div class="table-wrap"><table><caption>English: ${exam.en.words} words, ${exam.minutes} minutes</caption><thead><tr><th>Correct words a minute</th><th>Marks</th></tr></thead><tbody>${slabRows(exam.en.slabs)}</tbody></table></div>
</div>`;
const exam = (id) => PSC_EXAMS.find((e) => e.id === id);
const top = (part) => part.slabs[part.slabs.length - 1][0];
const first = (part) => part.slabs[1][0];

// ---------------------------------------------------------------------------
// /tools/nepali-typing-test/

export function renderTypingTest(version) {
  const t = toolBySlug('nepali-typing-test');
  const explainer = `<h2>How to take the Nepali typing test</h2>
<ol>
<li><strong>Choose your keyboard:</strong> Nepali Unicode Traditional, Preeti, your own Nepali keyboard, or English. For Traditional and Preeti you type on an ordinary English keyboard; nothing has to be installed.</li>
<li><strong>Choose the length:</strong> 1, 2, 5 or 10 minutes, or <strong>Your text</strong> to paste anything you want to type.</li>
<li><strong>Type the highlighted word</strong> and press <kbd>Space</kbd> for the next one. The clock starts with your first key. For a quiet screen, press <strong>Full screen</strong>.</li>
<li><strong>Read your result:</strong> speed, accuracy, the words you got wrong and the keys you missed most. Your last results are kept in this browser, so you can see your speed grow.</li>
</ol>

<h2>How your typing speed is calculated</h2>
<ul>
<li><strong>WPM (words a minute)</strong> counts five characters as one word, the usual rule for typing tests. Only words you typed correctly count: their letters, vowel signs and the space after each. So 250 correct characters in one minute is 50 WPM.</li>
<li><strong>Accuracy</strong> is the share of your key presses that were right. A wrong key still counts against you after you correct it with Backspace.</li>
<li><strong>Correct whole words a minute</strong> is words typed minus wrong words, divided by the minutes. A word is wrong if any part of it differs from the text, punctuation included.</li>
</ul>
<p>In Nepali, a short word such as <span lang="ne">र</span> and a long word such as <span lang="ne">विद्यार्थी</span> each count as one whole word but as very different numbers of characters. That is why WPM and correct whole words a minute are shown as two figures.</p>

<h2>Preeti, Unicode or your own keyboard</h2>
<p><strong>Unicode Traditional</strong> and <strong>Preeti</strong> put most Nepali letters on the same keys, and the page reads which key you press, so you can test either on an English keyboard. <strong>My own keyboard</strong> checks the Nepali you type with whatever keyboard your device already has, such as Romanized or a phone keyboard. Whichever you choose, the text on screen is Unicode, the same Nepali that fonts such as Kalimati display.</p>

<h2>Learn the keys, or get ready for Lok Sewa</h2>
<p>New to Nepali typing, or stuck at a low speed? The <a href="/tools/nepali-typing-practice/">Nepali typing practice</a> teaches the keys one row at a time, then words, sentences and paragraphs. Preparing for a Public Service Commission exam? The <a href="/tools/loksewa-typing-test/">Loksewa typing test</a> uses the text length, time and marks table of the syllabus for Nayab Subba, Kharidar and Computer Operator.</p>`;

  const faqs = [
    { q: 'How is WPM calculated in this typing test?', a: 'Five characters count as one word, and only correctly typed words are counted, with the space after each. Accuracy is the share of key presses that were right. The page also shows correct whole words a minute, which is how Lok Sewa typing tests are marked.' },
    { q: 'Is there a 5-minute or 10-minute Nepali typing test?', a: 'Yes. Choose 1, 2, 5 or 10 minutes above the text. A longer test gives a steadier result, because one slow word matters less. The text continues through several passages, so you will not run out before the time is up.' },
    { q: 'Can I take a Preeti typing test?', a: 'Yes. Choose “Nepali: Preeti” and type with the Preeti key positions on your normal keyboard, including <span lang="ne">ि</span> before its letter. You do not need the Preeti font: the page shows the letters in Unicode as you type.' },
    { q: 'Is this a Kalimati typing test?', a: 'Kalimati is a Unicode font, not a keyboard, so a Kalimati typing test is a Unicode typing test. Choose Unicode Traditional, or “my own keyboard” if you type Unicode with Romanized. The Nepali you type is the same text Kalimati shows.' },
    { q: 'Can I test my typing with my own text?', a: 'Yes. Choose “Your text”, paste any Nepali or English text and press Use this text. You can set a time limit or type to the end. For Preeti and Traditional, words that the layout’s ordinary keys cannot type are left out, and the page lists them.' },
    { q: 'Can I take the typing test on a phone?', a: 'Yes, with “my own keyboard”: switch your phone to its Nepali keyboard and type the words shown. The Preeti and Traditional choices read the keys of a computer keyboard, which is where typing tests and exams are taken.' },
    { q: 'Are my results saved or sent anywhere?', a: 'Your results are saved only in your own browser, so they are there next time on the same device, and you can clear them at any time. Nothing you type is uploaded. There is no account and no leaderboard.' },
  ];

  return toolPage({
    t,
    h1: 'Nepali Typing Test',
    title: 'Nepali Typing Test: Preeti, Unicode & English Speed Test',
    description: 'Free Nepali typing speed test in Preeti or Unicode, and English: 1, 2, 5 or 10 minutes, or your own text. See your WPM, accuracy and the keys you miss.',
    lead: 'Check your typing speed in <strong>Nepali</strong> (Preeti or Unicode Traditional) or <strong>English</strong>. Choose 1, 2, 5 or 10 minutes, or paste your own text, and see your words a minute, accuracy and the keys you miss most. Free, with no Nepali keyboard to install.',
    toolHtml: typingHtml('test'),
    explainer,
    faqs,
    script: '/assets/js/tool-typing.js',
  })(version);
}

// ---------------------------------------------------------------------------
// /tools/nepali-typing-practice/

export function renderTypingPractice(version) {
  const t = toolBySlug('nepali-typing-practice');
  const groupText = {
    Keys: 'One row at a time: the home row, the top and bottom rows, Shift, then the numbers. Each drill uses only keys already taught, with real words as soon as they can be spelt.',
    Words: 'Short words, everyday words, then longer words with joined letters.',
    Sentences: 'One sentence a line, from everyday Nepali.',
    Paragraphs: 'Whole passages, ten words a line, the length of an exam text.',
  };
  const rows = COURSE_GROUPS.map((g) => `<tr><td><strong>${esc(g.name)}</strong></td><td>${g.drills[0].number} to ${g.drills[g.drills.length - 1].number}</td><td>${groupText[g.name] || ''}</td></tr>`).join('');

  const explainer = `<h2>How the Nepali typing practice works</h2>
<ol>
<li><strong>Choose your keyboard</strong>: Nepali Unicode Traditional or Preeti on an ordinary English keyboard, your own Nepali keyboard, or English.</li>
<li><strong>Start with drill 1</strong>, or pick any drill from the list. The drill screen shows the line you are typing in large letters, with the next line under it.</li>
<li><strong>Follow the keyboard.</strong> It lights the next key, colours every key by the finger that presses it, and the line under the box names the finger. Press <strong>Full screen</strong> to hide the rest of the page.</li>
<li><strong>Pass the drill</strong> with 90% accuracy or more, then go on to the next. Your progress is saved in this browser, separately for each keyboard.</li>
</ol>

<h2>The course: ${COURSE.length} drills from the home row to paragraphs</h2>
<div class="table-wrap"><table>
<thead><tr><th>Part</th><th>Drills</th><th>What you type</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>
<p>With “my own keyboard” the course starts at the word drills, because the page cannot know where the letters are on your keyboard. In English the course has the same parts, with English words and passages.</p>

<h2>Preeti or Unicode: which Nepali keyboard should you practise?</h2>
<div class="table-wrap"><table>
<thead><tr><th>Choice here</th><th>What it is</th><th>Choose it if</th></tr></thead>
<tbody>
<tr><td>Nepali: Unicode Traditional</td><td>The standard Unicode layout of Madan Puraskar Pustakalaya and Language Technology Kendra, which Language Technology Kendra describes as designed for users of fonts “like Preeti, Kantipur etc” (<a href="${LTK}" rel="noopener">LTK keyboard layouts</a>).</td><td>You want to type Unicode with the key positions most Nepali typists know.</td></tr>
<tr><td>Nepali: Preeti</td><td>The key order of the Preeti font: <span lang="ne">ि</span> is typed before its letter, half letters are on Shift, and Nepali numbers need Shift.</td><td>You type in the Preeti font at work, or learned on a Preeti typing tutor.</td></tr>
<tr><td>Nepali: my own keyboard</td><td>Whatever Nepali keyboard your computer or phone already has, including Romanized.</td><td>You use Romanized Unicode, or you are on a phone.</td></tr>
</tbody>
</table></div>
<p>Most letter keys are the same in Preeti and Unicode Traditional, so practice in one carries over to the other. The drills avoid the few letters that Preeti can only type with an Alt code. To type a document, not a drill, use the <a href="/tools/nepali-keyboard/">Nepali keyboard</a>.</p>

<h2>Touch typing: where your fingers go</h2>
<ul>
<li><strong>Rest on the home row.</strong> Left fingers on <kbd>A S D F</kbd>, right fingers on <kbd>J K L ;</kbd>, thumbs on Space. In Nepali these keys type <span lang="ne">ब क म ा</span> and <span lang="ne">व प ि स</span>. The small bumps on <kbd>F</kbd> and <kbd>J</kbd> let you find them without looking.</li>
<li><strong>Each finger has its own keys</strong>, in a slanting column above and below its home key. The colours on the keyboard show which.</li>
<li><strong>Shift is pressed with the little finger of the other hand</strong>: left Shift for keys on the right, right Shift for keys on the left.</li>
<li><strong>Look at the text, not your hands.</strong> It is slower for a few days and faster ever after.</li>
<li><strong>Accuracy first, then speed.</strong> A short session every day does more than a long one once a week.</li>
</ul>
<p>When the drills feel easy, measure yourself with the <a href="/tools/nepali-typing-test/">Nepali typing test</a>, or practise the <a href="/tools/loksewa-typing-test/">Loksewa typing test</a> for your post.</p>`;

  const faqs = [
    { q: 'Should I learn Preeti or Unicode typing?', a: 'Unicode is real Nepali text that works on every device and website, while Preeti only looks Nepali where the Preeti font is installed. The Unicode Traditional layout keeps most Preeti key positions, so learning it serves both. Choose Preeti here only if your work asks for it.' },
    { q: 'Do I need to install a Nepali keyboard or font?', a: 'No. For Nepali Unicode Traditional and Preeti, keep your computer on its normal English keyboard: the page reads which key you press and shows the Nepali letter. If you already have a Nepali keyboard, such as Romanized, choose “my own keyboard” and type with it.' },
    { q: 'How do I pass a drill?', a: 'Type the drill with 90% accuracy or more, with no more than one word in ten wrong. Speed does not matter for passing. A passed drill gets a tick in the list, and the result shows the keys you missed most, so you know what to repeat.' },
    { q: 'Is this Typeshala?', a: 'No. Typeshala is a separate typing tutor program, and this page is not connected to it. This is a free typing practice that runs in your browser, with drills from the home row onwards for Nepali (Preeti and Unicode Traditional key positions) and English, and nothing to install.' },
    { q: 'Can I practise English typing too?', a: 'Yes. Choose English in the keyboard list. The course has the same parts: the keys row by row, then English words, sentences and paragraphs, with the next key and finger shown as you type.' },
    { q: 'Where is my progress saved?', a: 'Only in your own browser, separately for each keyboard, so it is there next time on the same device. Nothing is uploaded and there is no account. Clearing your browser’s data for this site removes it.' },
    { q: 'Can I practise Nepali typing on a phone?', a: 'Yes, with “my own keyboard”: the word, sentence and paragraph drills work with your phone’s Nepali keyboard. The key drills, with finger positions, are made for a computer keyboard.' },
  ];

  return toolPage({
    t,
    h1: 'Nepali Typing Practice',
    title: 'Nepali Typing Practice: Lessons & Drills, Preeti and Unicode',
    description: `Free Nepali typing practice: ${COURSE.length} drills from the home row to full paragraphs, in Preeti or Unicode Traditional, plus English, with a next-key guide.`,
    lead: `Learn to type <strong>Nepali</strong> (Preeti or Unicode Traditional) and <strong>English</strong> without looking at the keys. ${COURSE.length} drills, from the home row to full paragraphs, on a drill screen that shows the next key and finger. Free, with no Nepali keyboard to install.`,
    toolHtml: typingHtml('practice'),
    explainer,
    faqs,
    script: '/assets/js/tool-typing.js',
  })(version);
}

// ---------------------------------------------------------------------------
// /tools/loksewa-typing-test/

export function renderLoksewaTyping(version) {
  const t = toolBySlug('loksewa-typing-test');
  const co = exam('computer-operator');
  const ns = exam('nayab-subba');
  const kh = exam('kharidar');

  const explainer = `<h2>How the Loksewa typing test is marked</h2>
<p>The practical exam for several Lok Sewa Aayog (Public Service Commission) posts includes a typing skill test in Devanagari and in English. These are the rules in the federal Public Service Commission’s syllabuses on psc.gov.np, as read on ${READ_ON}. The provincial Public Service Commissions and other bodies that hire staff publish their own syllabuses, which can set a different text length, time or marks, so if you are applying to one of them, check its own syllabus.</p>
<div class="table-wrap"><table>
<thead><tr><th>Post</th><th>Devanagari typing</th><th>English typing</th><th>Syllabus</th></tr></thead>
<tbody>
${[co, ns, kh].map((e) => `<tr><td>${esc(e.post)}</td><td>${e.ne.words} words, ${e.minutes} minutes, ${e.ne.marks} marks</td><td>${e.en.words} words, ${e.minutes} minutes, ${e.en.marks} marks</td><td><a href="${e.source}" rel="noopener">PDF</a>, ${esc(e.inForce)}</td></tr>`).join('\n')}
</tbody>
</table></div>
<p>All three syllabuses mark the test the same way. The typed text is compared with the given text, and the speed is worked out as:</p>
<p><strong>Correct words a minute = (total words typed − wrong words) ÷ ${co.minutes}</strong></p>
<p>A word is not counted if its punctuation is not typed as it appears in the given text. The marks then come from the table for your post, below.</p>

<h2>Computer Operator typing test</h2>
<p>For Computer Operator / Data Entry Supervisor, each part is worth ${co.ne.marks} marks. Devanagari marks start at ${first(co.ne)} correct words a minute and reach full marks at ${top(co.ne)}; English marks start at ${first(co.en)} and reach full marks at ${top(co.en)}. <a href="#computer-operator">Practise the Computer Operator test</a>.</p>
${slabTables(co)}

<h2>Nayab Subba and Kharidar typing test</h2>
<p>The Nayab Subba and Kharidar syllabuses, approved on the same day, set the same typing test: each part is worth ${ns.ne.marks} marks. Devanagari marks start at ${first(ns.ne)} correct words a minute and reach full marks at ${top(ns.ne)}; English marks start at ${first(ns.en)} and reach full marks at ${top(ns.en)}. Practise the <a href="#nayab-subba">Nayab Subba test</a> or the <a href="#kharidar">Kharidar test</a>.</p>
${slabTables(ns)}

<h2>Which Nepali keyboard does the exam use?</h2>
<p>The syllabuses call the test “Devanagari typing” and do not name a keyboard layout or font. Check the vacancy notice for your exam, and ask the exam office if it does not say. Practise on the layout you will use: this page offers Unicode Traditional and Preeti on an English keyboard, and “my own keyboard” for Romanized.</p>

<h2>How to prepare</h2>
<ul>
<li><strong>Accuracy before speed.</strong> A wrong word is taken off your total, so a slower, clean text scores more than a fast, careless one.</li>
<li><strong>Punctuation counts.</strong> Type every <span lang="ne">।</span>, comma and full stop exactly as given.</li>
<li><strong>Practise the full 5 minutes</strong> in both languages, the way the exam runs. Your results stay in this browser, so you can see each attempt.</li>
<li><strong>Learn the keys properly</strong> with the <a href="/tools/nepali-typing-practice/">Nepali typing practice</a>, and check your everyday speed with the <a href="/tools/nepali-typing-test/">Nepali typing test</a>.</li>
</ul>
<p>Syllabuses are revised, and each advertisement can set its own terms, so confirm the rules for your exam in the current syllabus and the vacancy notice on <a href="https://psc.gov.np/" rel="noopener">psc.gov.np</a>. In the exam your typed text is checked against the given text; this page checks word by word as you type, so treat your mark here as practice, not a prediction.</p>`;

  const faqs = [
    { q: 'How fast do I need to type for the Lok Sewa exam?', a: `There is no single pass speed: marks rise with speed. For Computer Operator, Devanagari typing earns marks from ${first(co.ne)} correct words a minute and full marks at ${top(co.ne)}; for Nayab Subba and Kharidar, from ${first(ns.ne)} and full marks at ${top(ns.ne)}. Check the current syllabus for your post on psc.gov.np.` },
    { q: 'How is the Lok Sewa typing test marked?', a: `Your typed text is compared with the given text. Correct words a minute = (total words typed − wrong words) ÷ ${co.minutes}, because the test lasts ${co.minutes} minutes. The result is then looked up in the marks table of the syllabus for your post.` },
    { q: 'Is the Nayab Subba typing test the same as Kharidar?', a: `Yes. Their syllabuses, approved together, set the same test: a Devanagari text of ${ns.ne.words} words and an English text of ${ns.en.words} words, ${ns.minutes} minutes each, ${ns.ne.marks} marks each, with the same marks table.` },
    { q: 'Does punctuation count in the Lok Sewa typing test?', a: 'Yes. The syllabuses say that a word is not counted if its punctuation is not typed as it appears in the given text. Type every danda, comma and full stop exactly where the text has it.' },
    { q: 'Do I type in Preeti or Unicode in the exam?', a: 'The syllabuses do not say: they call the test “Devanagari typing”. Check the vacancy notice for your exam and ask the exam office if it does not say. Most letter keys are the same in Preeti and Unicode Traditional, and you can practise both here.' },
    { q: 'Is my mark here the same as in the real exam?', a: 'It uses the same formula and table, but it is practice, not a prediction. In the exam your typed text is compared with the given text after the test; here every word is checked as you type, and the passages are different.' },
  ];

  return toolPage({
    t,
    h1: 'Loksewa Typing Test',
    title: 'Loksewa Typing Test: Nayab Subba, Kharidar, Computer Operator',
    description: 'Practise the Loksewa typing test for Nayab Subba, Kharidar and Computer Operator: the syllabus text length, 5 minutes, and marks from the official table.',
    lead: 'Practise the Lok Sewa Aayog typing test for <strong>Nayab Subba</strong>, <strong>Kharidar</strong> and <strong>Computer Operator</strong>: the text length and time of the syllabus, and your marks from its <strong>official table</strong>. Devanagari (Preeti or Unicode) and English. Free, with no Nepali keyboard to install.',
    toolHtml: typingHtml('exam'),
    explainer,
    faqs,
    script: '/assets/js/tool-typing.js',
  })(version);
}

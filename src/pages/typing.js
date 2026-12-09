// /tools/nepali-typing-test/: typing tests, lessons and a Lok Sewa exam mode, in Nepali
// (Preeti or Unicode Traditional) and English. The exam rules come from the syllabuses on
// psc.gov.np and live in src/assets/js/lib/typing-data.js; the tables on this page are built
// from the same data, so the page and the tool cannot disagree.
import { esc } from '../lib/util.js';
import { toolPage, toolBySlug } from './tools.js';
import { PSC_EXAMS, PASSAGES_NE, PASSAGES_EN } from '../assets/js/lib/typing-data.js';
import { LESSON_KEYS } from '../assets/js/lib/typing.js';

const LTK = 'https://ltk.org.np/keyboard_layouts.php';
const READ_ON = '8 December 2026';

function typingHtml() {
  return `<div class="tool tt" id="tt">
  <div class="tt-top">
    <label class="tt-field">Keyboard<select id="tt-layout">
      <option value="traditional">Nepali: Unicode Traditional</option>
      <option value="preeti">Nepali: Preeti</option>
      <option value="own">Nepali: my own keyboard (Romanized, phone…)</option>
      <option value="english">English</option>
    </select></label>
    <div class="tt-modes" role="tablist" aria-label="What to do">
      <button type="button" role="tab" data-mode="test" aria-selected="true">Speed test</button>
      <button type="button" role="tab" data-mode="lessons" aria-selected="false">Lessons</button>
      <button type="button" role="tab" data-mode="exam" aria-selected="false">Lok Sewa exam</button>
      <button type="button" role="tab" data-mode="custom" aria-selected="false">Your text</button>
    </div>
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
    <input type="text" id="tt-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type the highlighted word here. The clock starts with your first key.">
    <button type="button" class="btn-ghost" id="tt-restart">Restart</button>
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

export function renderTypingTest(version) {
  const t = toolBySlug('nepali-typing-test');
  const co = PSC_EXAMS.find((e) => e.id === 'computer-operator');
  const ns = PSC_EXAMS.find((e) => e.id === 'nayab-subba');
  const kh = PSC_EXAMS.find((e) => e.id === 'kharidar');
  const top = (part) => part.slabs[part.slabs.length - 1][0];
  const first = (part) => part.slabs[1][0];

  const explainer = `<h2>How to use the Nepali typing test</h2>
<ol>
<li><strong>Choose your keyboard:</strong> Nepali Unicode Traditional, Preeti, your own Nepali keyboard, or English. For Traditional and Preeti you type on an ordinary English keyboard; nothing has to be installed.</li>
<li><strong>Choose what to do:</strong> a speed test of 1, 2, 5 or 10 minutes, a lesson, the Lok Sewa exam, or your own text.</li>
<li><strong>Type the highlighted word</strong> and press <kbd>Space</kbd> to move to the next one. The clock starts with your first key. The keyboard under the box shows the next key and which finger to use.</li>
<li><strong>Read your result:</strong> speed, accuracy, the words you got wrong and the keys you missed most.</li>
</ol>

<h2>Nepali typing practice: ${LESSON_KEYS.length} lessons from the home row</h2>
<p>The lessons teach touch typing: typing without looking at the keys. Each lesson adds a few keys and uses only keys you have already learned, with real Nepali or English words as soon as those keys can spell any.</p>
<ol>
<li><strong>Home row</strong> (lessons 1 to 3): <kbd>A S D F</kbd> and <kbd>J K L ;</kbd>, where your fingers rest. In Nepali these keys type <span lang="ne">ब क म ा</span> and <span lang="ne">व प ि स</span>.</li>
<li><strong>Top row</strong> (lessons 4 to 6) and <strong>bottom row</strong> (lessons 7 and 8).</li>
<li><strong>Shift</strong> (lessons 9 to 11): capital letters in English; in Nepali, the letters and half letters on the Shift layer.</li>
<li><strong>The number row</strong> (lessons 12 and 13).</li>
</ol>
<p>A lesson is passed at 90% accuracy. Go slowly enough to press the right key: speed comes from accuracy, not the other way round. Your progress is saved in this browser.</p>

<h2>Preeti or Unicode: which Nepali keyboard should you practise?</h2>
<div class="table-wrap"><table>
<thead><tr><th>Choice here</th><th>What it is</th><th>Choose it if</th></tr></thead>
<tbody>
<tr><td>Nepali: Unicode Traditional</td><td>The standard Unicode layout of Madan Puraskar Pustakalaya and Language Technology Kendra, which Language Technology Kendra describes as designed for users of fonts “like Preeti, Kantipur etc” (<a href="${LTK}" rel="noopener">LTK keyboard layouts</a>).</td><td>You want to type Unicode with the key positions most Nepali typists know.</td></tr>
<tr><td>Nepali: Preeti</td><td>The key order of the Preeti font: <span lang="ne">ि</span> is typed before its letter, half letters are on Shift, and Nepali numbers need Shift.</td><td>You type in the Preeti font at work, or learned on a Preeti typing tutor.</td></tr>
<tr><td>Nepali: my own keyboard</td><td>Whatever Nepali keyboard your computer or phone already has, including Romanized.</td><td>You use Romanized Unicode, or you are on a phone.</td></tr>
</tbody>
</table></div>
<p>Most letter keys are the same in Preeti and Unicode Traditional, so practice in one carries over to the other. The text on screen is always Unicode, and the passages avoid the few letters that Preeti can only type with an Alt code. To type a document, not a test, use the <a href="/tools/nepali-keyboard/">Nepali keyboard</a>; to type Nepali by its sound in English letters, use <a href="/tools/english-to-nepali/">English to Nepali typing</a>.</p>

<h2>How your typing speed is calculated</h2>
<ul>
<li><strong>WPM (words a minute)</strong> counts five characters as one word, the usual rule for typing tests. Only words you typed correctly count: their letters, vowel signs and the space after each. So 250 correct characters in one minute is 50 WPM.</li>
<li><strong>Accuracy</strong> is the share of your key presses that were right. A wrong key still counts against you after you correct it with Backspace.</li>
<li><strong>Correct whole words a minute</strong> is words typed minus wrong words, divided by the minutes. This is the measure Lok Sewa Aayog uses. A word is wrong if any part of it differs from the text, punctuation included.</li>
</ul>
<p>In Nepali, a short word such as <span lang="ne">र</span> and a long word such as <span lang="ne">विद्यार्थी</span> each count as one whole word but as very different numbers of characters. That is why WPM and correct whole words a minute are shown as two separate figures.</p>

<h2>Lok Sewa typing test: time, text length and marks</h2>
<p>The practical exam for several Lok Sewa Aayog (Public Service Commission) posts includes a typing skill test in Devanagari and in English. These are the rules in the syllabuses published on psc.gov.np, as read on ${READ_ON}.</p>
<div class="table-wrap"><table>
<thead><tr><th>Post</th><th>Devanagari typing</th><th>English typing</th><th>Syllabus</th></tr></thead>
<tbody>
<tr><td>${esc(co.post)}</td><td>${co.ne.words} words, ${co.minutes} minutes, ${co.ne.marks} marks</td><td>${co.en.words} words, ${co.minutes} minutes, ${co.en.marks} marks</td><td><a href="${co.source}" rel="noopener">PDF</a>, ${esc(co.inForce)}</td></tr>
<tr><td>${esc(ns.post)}</td><td>${ns.ne.words} words, ${ns.minutes} minutes, ${ns.ne.marks} marks</td><td>${ns.en.words} words, ${ns.minutes} minutes, ${ns.en.marks} marks</td><td><a href="${ns.source}" rel="noopener">PDF</a>, ${esc(ns.inForce)}</td></tr>
<tr><td>${esc(kh.post)}</td><td>${kh.ne.words} words, ${kh.minutes} minutes, ${kh.ne.marks} marks</td><td>${kh.en.words} words, ${kh.minutes} minutes, ${kh.en.marks} marks</td><td><a href="${kh.source}" rel="noopener">PDF</a>, ${esc(kh.inForce)}</td></tr>
</tbody>
</table></div>
<p>All three syllabuses mark the test the same way. The typed text is compared with the given text, and the speed is worked out as:</p>
<p><strong>Correct words a minute = (total words typed − wrong words) ÷ ${co.minutes}</strong></p>
<p>A word is not counted if its punctuation is not typed as it appears in the given text. Marks then follow a table. For the Computer Operator post:</p>
<div class="tt-two">
<div class="table-wrap"><table><caption>Devanagari, ${co.ne.words} words</caption><thead><tr><th>Correct words a minute</th><th>Marks</th></tr></thead><tbody>${slabRows(co.ne.slabs)}</tbody></table></div>
<div class="table-wrap"><table><caption>English, ${co.en.words} words</caption><thead><tr><th>Correct words a minute</th><th>Marks</th></tr></thead><tbody>${slabRows(co.en.slabs)}</tbody></table></div>
</div>
<p>For Nayab Subba and Kharidar, Devanagari marks start at ${first(ns.ne)} correct words a minute and reach the full ${ns.ne.marks} at ${top(ns.ne)}; English marks start at ${first(ns.en)} and reach the full ${ns.en.marks} at ${top(ns.en)}. The <strong>Lok Sewa exam</strong> mode above uses these exact lengths, times and tables, and shows the table with your row marked.</p>
<p>The syllabuses I read call the test “Devanagari typing” and do not name a keyboard layout. Syllabuses are revised, and each advertisement can set its own terms, so confirm the rules for your exam in the current syllabus and the vacancy notice on <a href="https://psc.gov.np/" rel="noopener">psc.gov.np</a>. In the exam a person checks your printed text; this page checks word by word as you type, so treat your mark here as practice, not a prediction.</p>

<h2>Tips for faster, more accurate typing</h2>
<ul>
<li><strong>Rest on the home row.</strong> Left fingers on <kbd>A S D F</kbd>, right fingers on <kbd>J K L ;</kbd>, thumbs on Space. The small bumps on <kbd>F</kbd> and <kbd>J</kbd> are there so you can find them without looking.</li>
<li><strong>Each finger has its own keys.</strong> The keyboard on this page colours the keys by finger and names the finger for the next key.</li>
<li><strong>Don’t look down.</strong> Look at the text, not your hands. It is slower for a few days and faster ever after.</li>
<li><strong>Accuracy first.</strong> In the exam a wrong word is taken off your total, so a slower, cleaner text scores more than a fast, careless one.</li>
<li><strong>Little and often.</strong> A short session every day does more than a long one once a week.</li>
</ul>`;

  const faqs = [
    { q: 'How fast do I need to type for the Lok Sewa exam?', a: `There is no single pass speed: marks rise with speed. In the Computer Operator syllabus, Devanagari typing earns marks from ${first(co.ne)} correct words a minute and full marks (${co.ne.marks}) at ${top(co.ne)}; English earns marks from ${first(co.en)} and full marks at ${top(co.en)}. Check the current syllabus for your own post on psc.gov.np.` },
    { q: 'How is the Lok Sewa typing test marked?', a: `Your typed text is compared with the given text. Correct words a minute = (total words typed − wrong words) ÷ ${co.minutes}, because the test lasts ${co.minutes} minutes. A word whose punctuation is not typed as given is not counted. The result is then looked up in the marks table of the syllabus.` },
    { q: 'Should I learn Preeti or Unicode typing?', a: 'Unicode is real Nepali text that works on every device and website, while Preeti only looks Nepali where the Preeti font is installed. The Unicode Traditional layout keeps most Preeti key positions, so learning it serves both. Choose Preeti here only if your work or your exam asks for it.' },
    { q: 'Do I need to install a Nepali keyboard or font?', a: 'No. For Nepali Unicode Traditional and Preeti, keep your computer on its normal English keyboard: the page reads which key you press and shows the Nepali letter. If you already have a Nepali keyboard, such as Romanized, choose “my own keyboard” and type with it.' },
    { q: 'How is WPM calculated in this typing test?', a: 'Five characters count as one word, and only correctly typed words are counted, with the space after each. Accuracy is the share of key presses that were right. The page also shows correct whole words a minute, which is the measure used in Lok Sewa typing tests.' },
    { q: 'Is this Typeshala?', a: 'No. Typeshala is a separate typing tutor program, and this page is not connected to it. This is a free typing practice that runs in your browser, with lessons from the home row onwards for Nepali (Preeti and Unicode Traditional key positions) and English, and nothing to install.' },
    { q: 'Can I practise Nepali typing on a phone?', a: 'Yes, with the “my own keyboard” choice: switch your phone to its Nepali keyboard and type the words shown. The lessons with finger positions, and the Preeti and Traditional layouts, are made for a computer keyboard, where typing tests and exams are taken.' },
    { q: 'Can I practise with my own text?', a: 'Yes. Open “Your text”, paste any Nepali or English text and press Use this text. You can set a time limit or type to the end. For Preeti and Traditional, words that the layout’s ordinary keys cannot type are left out, and the page lists them.' },
    { q: 'Are my results saved or sent anywhere?', a: 'Your results and lesson progress are saved only in your own browser, so they are there next time on the same device, and you can clear them at any time. Nothing you type is uploaded. There is no account and no leaderboard.' },
  ];

  return toolPage({
    t,
    h1: 'Nepali Typing Test and Practice',
    title: 'Nepali Typing Test & Practice: Preeti, Unicode, English',
    description: `Free Nepali typing test and practice in Preeti or Unicode, plus English: ${LESSON_KEYS.length} lessons, timed tests, and a Lok Sewa exam mode marked by the syllabus table.`,
    lead: `Test your typing speed and learn to type in <strong>Nepali</strong> (Preeti or Unicode Traditional) and <strong>English</strong>. ${LESSON_KEYS.length} lessons from the home row, tests of 1 to 10 minutes, and a <strong>Lok Sewa exam</strong> mode marked with the table from the syllabus. Free, with no Nepali keyboard to install.`,
    toolHtml: typingHtml(),
    explainer,
    faqs,
    script: '/assets/js/tool-typing.js',
  })(version);
}

// Used by the tests: the page promises exam-length texts.
export const TEXT_COUNTS = { ne: PASSAGES_NE.length, en: PASSAGES_EN.length };

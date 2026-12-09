import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keysFor, outputFor, keyInfo, keyFace, score, marksFor, firstWords, buildLessons, buildCourse, LESSON_KEYS, KEY_CHARS } from '../src/assets/js/lib/typing.js';
import { renderTypingTest, renderTypingPractice, renderLoksewaTyping } from '../src/pages/typing.js';
import { PASSAGES_NE, PASSAGES_EN, WORDS_NE, WORDS_EN, PSC_EXAMS } from '../src/assets/js/lib/typing-data.js';

const words = (text) => text.trim().split(/\s+/);
const plain = new Set(KEY_CHARS);

test('typing: keys for a word, and what those keys type', () => {
  assert.equal(keysFor('नेपाल', 'traditional'), 'g]kfn');
  assert.equal(keysFor('नेपाल', 'preeti'), 'g]kfn');
  assert.equal(keysFor('हिमाल', 'traditional'), 'xldfn'); // Unicode order: ि after the letter
  assert.equal(keysFor('हिमाल', 'preeti'), 'lxdfn');      // Preeti: ि before the letter
  assert.equal(keysFor('गर्न', 'traditional'), 'u[g');     // reph before, as in the Traditional layout
  assert.equal(keysFor('गर्न', 'preeti'), 'ug{');
  assert.equal(outputFor('xldfn', 'traditional'), 'हिमाल');
  assert.equal(outputFor('lxdfn', 'preeti'), 'हिमाल');
  assert.equal(keysFor('Hello', 'english'), 'Hello');
  assert.equal(outputFor('Hello', 'english'), 'Hello');
});

test('typing (Preeti): letters that need an Alt code are spelt with ordinary keys', () => {
  for (const word of ['आफ्नो', 'बुझ्न', 'भन्ने', 'खुट्टा', 'सुन्नु']) {
    const keys = keysFor(word, 'preeti');
    assert.ok(keys, `${word} can be typed`);
    assert.ok([...keys].every((k) => plain.has(k)), `${word}: only ordinary keys in ${keys}`);
    assert.equal(outputFor(keys, 'preeti'), word);
  }
  assert.equal(keysFor('रङ', 'preeti'), null); // ङ has no ordinary key in Preeti
  assert.equal(keysFor('सोधें,', 'traditional'), null); // the Traditional layout has no comma key
});

test('typing: every Nepali passage can be typed on both layouts and is long enough for the exams', () => {
  const longest = Math.max(...PSC_EXAMS.map((e) => e.ne.words));
  for (const p of PASSAGES_NE) {
    const list = words(p.text);
    assert.ok(list.length >= longest, `${p.id}: ${list.length} words, an exam needs ${longest}`);
    assert.ok(!/[,?!;:'"()\-–—]/.test(p.text), `${p.id}: only । as punctuation`);
    for (const layout of ['traditional', 'preeti']) {
      for (const w of list) {
        const keys = keysFor(w, layout);
        assert.ok(keys, `${p.id}: "${w}" cannot be typed in ${layout}`);
        assert.equal(outputFor(keys, layout), w);
      }
    }
  }
});

test('typing: every English passage is plain keyboard text and long enough for the exams', () => {
  const longest = Math.max(...PSC_EXAMS.map((e) => e.en.words));
  for (const p of PASSAGES_EN) {
    const list = words(p.text);
    assert.ok(list.length >= longest, `${p.id}: ${list.length} words, an exam needs ${longest}`);
    for (const ch of p.text) assert.ok(ch === ' ' || plain.has(ch), `${p.id}: "${ch}" is not on the keyboard`);
  }
});

test('typing: every word in the practice lists can be typed', () => {
  for (const w of WORDS_NE) for (const layout of ['traditional', 'preeti']) assert.ok(keysFor(w, layout), `"${w}" in ${layout}`);
  for (const w of WORDS_EN) for (const ch of w) assert.ok(plain.has(ch), `"${w}"`);
});

test('typing: lessons use only the keys taught so far, and every lesson has real words', () => {
  for (const [layout, list] of [['english', WORDS_EN], ['traditional', WORDS_NE], ['preeti', WORDS_NE]]) {
    const lessons = buildLessons(layout, list);
    assert.equal(lessons.length, LESSON_KEYS.length);
    const learned = new Set();
    for (const lesson of lessons) {
      for (const k of lesson.newKeys) learned.add(k);
      assert.ok(lesson.drills.length >= 3, `${layout} lesson ${lesson.number} has ${lesson.drills.length} lines`);
      assert.ok(lesson.wordCount >= 3, `${layout} lesson ${lesson.number} has ${lesson.wordCount} words for its new keys`);
      for (const w of lesson.drills.flat()) {
        const keys = keysFor(w, layout);
        assert.ok(keys, `${layout} lesson ${lesson.number}: "${w}" cannot be typed`);
        assert.ok([...keys].every((k) => learned.has(k)), `${layout} lesson ${lesson.number}: "${w}" needs a key not taught yet (${keys})`);
      }
    }
  }
});

test('typing: fingers and Shift', () => {
  assert.deepEqual(keyInfo('f'), { code: 'KeyF', base: 'f', shift: false, finger: 4, name: 'left index finger', shiftSide: 'right' });
  assert.equal(keyInfo('J').shift, true);
  assert.equal(keyInfo('J').shiftSide, 'left'); // a right-hand key takes the left Shift
  assert.equal(keyInfo('!').base, '1');
  assert.equal(keyInfo(';').name, 'right little finger');
  assert.equal(keyInfo(' ').code, 'Space');
  // Every key of the keyboard belongs to a finger.
  for (const ch of KEY_CHARS) assert.ok(keyInfo(ch).finger >= 1 && keyInfo(ch).finger <= 8, `no finger for ${ch}`);
  assert.equal(keyFace('g', 'traditional'), 'न');
  assert.equal(keyFace('g', 'preeti'), 'न');
  assert.equal(keyFace('g', 'english'), 'g');
});

test('typing: speed and accuracy', () => {
  // 10 words of 4 letters, all right, in one minute: 10 x (4 + 1 space) = 50 characters = 10 WPM.
  const right = Array.from({ length: 10 }, () => ({ target: 'word', typed: 'word' }));
  let r = score(right, 50, 0, 60000);
  assert.deepEqual([r.wpm, r.rawWpm, r.cwpm, r.accuracy, r.wrongWords], [10, 10, 10, 100, 0]);
  // Two of the ten wrong: they add nothing to WPM and are taken off the word count.
  const mixed = right.map((w, i) => (i < 2 ? { target: 'word', typed: 'ward' } : w));
  r = score(mixed, 50, 5, 60000);
  assert.deepEqual([r.wpm, r.rawWpm, r.cwpm, r.accuracy, r.wrongWords, r.correctWords], [8, 10, 8, 90, 2, 8]);
  // The same in half a minute doubles the rates.
  assert.equal(score(right, 50, 0, 30000).wpm, 20);
  // Nepali: a vowel sign is a character like any other. नेपाल is 5 characters + space.
  assert.equal(score([{ target: 'नेपाल', typed: 'नेपाल' }], 6, 0, 60000).wpm, 1.2);
  assert.equal(score([], 0, 0, 1000).accuracy, 100);
});

test('typing: the first words of a text', () => {
  assert.deepEqual(firstWords('  one two   three four ', 3), ['one', 'two', 'three']);
  assert.equal(firstWords(PASSAGES_NE[0].text, 200).length, 200);
});

// The marks tables, copied by hand from the syllabus PDFs on psc.gov.np (read 8 December 2026),
// so a change to the code that builds them cannot go unnoticed.
const OFFICIAL = {
  'computer-operator': {
    minutes: 5,
    ne: { words: 200, marks: 5, rows: [[0, 0], [3.5, 0.5], [7, 1], [10.5, 1.5], [14, 2], [17.5, 2.5], [21, 3], [24.5, 3.5], [28, 4], [31.5, 4.5], [35, 5]] },
    en: { words: 225, marks: 5, rows: [[0, 0], [4, 0.5], [8, 1], [12, 1.5], [16, 2], [20, 2.5], [24, 3], [28, 3.5], [32, 4], [36, 4.5], [40, 5]] },
  },
  'nayab-subba': {
    minutes: 5,
    ne: { words: 150, marks: 2.5, rows: [[0, 0], [5, 0.5], [7.5, 0.75], [10, 1], [12.5, 1.25], [15, 1.5], [17.5, 1.75], [20, 2], [22.5, 2.25], [25, 2.5]] },
    en: { words: 200, marks: 2.5, rows: [[0, 0], [6, 0.5], [9, 0.75], [12, 1], [15, 1.25], [18, 1.5], [21, 1.75], [24, 2], [27, 2.25], [30, 2.5]] },
  },
};
OFFICIAL.kharidar = OFFICIAL['nayab-subba'];

test('typing (Lok Sewa): text lengths, times and marks tables match the syllabuses', () => {
  assert.deepEqual(PSC_EXAMS.map((e) => e.id).sort(), Object.keys(OFFICIAL).sort());
  for (const exam of PSC_EXAMS) {
    const official = OFFICIAL[exam.id];
    assert.equal(exam.minutes, official.minutes);
    assert.match(exam.source, /^https:\/\/psc\.gov\.np\/site_uploads\/course\/\w+\.pdf$/);
    for (const part of ['ne', 'en']) {
      assert.equal(exam[part].words, official[part].words, `${exam.id} ${part} words`);
      assert.equal(exam[part].marks, official[part].marks, `${exam.id} ${part} marks`);
      assert.deepEqual(exam[part].slabs, official[part].rows, `${exam.id} ${part} table`);
    }
  }
});

test('typing (Lok Sewa): marks at the edges of each band', () => {
  const co = PSC_EXAMS.find((e) => e.id === 'computer-operator');
  assert.deepEqual([3.4, 3.5, 6.9, 7, 34.9, 35, 60].map((c) => marksFor(co.ne.slabs, c)), [0, 0.5, 0.5, 1, 4.5, 5, 5]);
  assert.deepEqual([3.9, 4, 39.9, 40].map((c) => marksFor(co.en.slabs, c)), [0, 0.5, 4.5, 5]);
  const kh = PSC_EXAMS.find((e) => e.id === 'kharidar');
  assert.deepEqual([4.9, 5, 7.4, 7.5, 24.9, 25].map((c) => marksFor(kh.ne.slabs, c)), [0, 0.5, 0.5, 0.75, 2.25, 2.5]);
  assert.deepEqual([5.9, 6, 8.9, 9, 29.9, 30].map((c) => marksFor(kh.en.slabs, c)), [0, 0.5, 0.5, 0.75, 2.25, 2.5]);
  // The syllabus formula: (total words typed - wrong words) / 5 minutes.
  const typed = Array.from({ length: 187 }, (_, i) => ({ target: 'क', typed: i < 6 ? 'ख' : 'क' }));
  const r = score(typed, 400, 6, 5 * 60000);
  assert.equal(r.cwpm, 36.2);
  assert.equal(marksFor(co.ne.slabs, r.cwpm), 5);
});

test('typing: the practice course, for every keyboard', () => {
  const setups = [['english', WORDS_EN, PASSAGES_EN], ['traditional', WORDS_NE, PASSAGES_NE], ['preeti', WORDS_NE, PASSAGES_NE], ['own', WORDS_NE, PASSAGES_NE]];
  for (const [layout, list, passages] of setups) {
    const course = buildCourse(layout, list, passages);
    const ids = course.map((d) => d.id);
    assert.equal(new Set(ids).size, ids.length, `${layout}: drill ids are unique`);
    assert.deepEqual(course.map((d) => d.number), course.map((_, i) => i + 1), `${layout}: numbered in order`);
    assert.deepEqual([...new Set(course.map((d) => d.group))], layout === 'own' ? ['Words', 'Sentences', 'Paragraphs'] : ['Keys', 'Words', 'Sentences', 'Paragraphs']);
    for (const d of course) {
      assert.ok(d.lines.length >= 3 && d.lines.every((line) => line.length >= 1), `${layout} ${d.id}: has lines`);
      if (layout === 'traditional' || layout === 'preeti') {
        for (const w of d.lines.flat()) assert.ok(keysFor(w, layout), `${layout} ${d.id}: "${w}" cannot be typed`);
      }
      if (d.group === 'Words') {
        for (const w of d.lines.flat()) assert.ok(!/[0-9०-९।.,!?]/.test(w), `${layout} ${d.id}: "${w}" is not a plain word`);
      }
    }
  }
});

test('typing: each page fixes its own mode, and the pages do not repeat each other', () => {
  const pages = { test: renderTypingTest('x'), practice: renderTypingPractice('x'), exam: renderLoksewaTyping('x') };
  const faqs = [];
  for (const [page, html] of Object.entries(pages)) {
    assert.match(html, new RegExp(`id="tt" data-page="${page}"`), `${page}: data-page`);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${page}: one h1`);
    // The posts' #links must not be element ids, or the browser would jump there instead of the tool.
    for (const e of PSC_EXAMS) assert.ok(!html.includes(`id="${e.id}"`), `${page}: no element id ${e.id}`);
    for (const [, q] of html.matchAll(/"name":"([^"]+)","acceptedAnswer"/g)) faqs.push(q);
  }
  assert.ok(faqs.length >= 18, `found ${faqs.length} FAQ questions`);
  assert.equal(new Set(faqs).size, faqs.length, 'no FAQ question appears on two pages');
  assert.ok(!pages.test.includes('data-testmode="timed"') === false);
  assert.ok(!pages.practice.includes('data-testmode'), 'the practice page has no test-mode switch');
  assert.ok(pages.exam.includes('href="#nayab-subba"') && pages.exam.includes('href="#kharidar"') && pages.exam.includes('href="#computer-operator"'));
});

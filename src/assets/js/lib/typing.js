// Typing test engine: pure functions, no DOM, so everything here is unit-tested.
//
// Three kinds of keyboard are supported:
//   - "direct": what you press is what you get (English, or your own Nepali keyboard).
//   - "traditional": the Nepali Unicode Traditional layout, mapped from the US keys.
//   - "preeti": the Preeti font layout, mapped from the US keys and shown as Unicode.
// For the two mapped layouts the page reads the physical key, so no Nepali keyboard has to
// be installed.

import { ROWS, TRADITIONAL, traditionalToUnicode } from './keyboard.js';
import { PREETI_MAP, preetiToUnicode, unicodeToPreeti } from './preeti.js';

/** Every character the 47 character keys of a US keyboard can type, with and without Shift. */
export const KEY_CHARS = ROWS.flat().flatMap(([, normal, shifted]) => [normal, shifted]);
const PLAIN_KEYS = new Set(KEY_CHARS);
const SHIFTED = new Set(ROWS.flat().map(([, , shifted]) => shifted));
const CODE_OF = new Map(ROWS.flat().flatMap(([code, normal, shifted]) => [[normal, code], [shifted, code]]));

export const LAYOUTS = {
  english: { id: 'english', lang: 'en', name: 'English', mapped: false },
  traditional: { id: 'traditional', lang: 'ne', name: 'Nepali: Unicode Traditional', mapped: true },
  preeti: { id: 'preeti', lang: 'ne', name: 'Nepali: Preeti', mapped: true },
  own: { id: 'own', lang: 'ne', name: 'Nepali: my own keyboard', mapped: false },
};

// Preeti shapes that need an Alt code, and the ordinary keys that type the same letters.
const PREETI_PLAIN = [
  ['Ì', 'Gg'], ['ˆ', 'km\\'], ['‰', 'em\\'], ['¤', 'em\\'], ['´', 'em'], ['§', '6\\6'], ['¶', '7\\7'], ['•', '8\\8'],
  ['Ý', '6\\7'], ['å', 'b\\j'], ['ß', 'b\\d'], ['›', 'b|'], ['¿', '/"'], ['«', '|'], ['£', '3\\'], ['¡', '1\\'],
];

// Nepali Unicode Traditional, backwards: the longest piece of text one key can type comes first.
const TRAD_BACK = [...TRADITIONAL.entries()]
  .filter(([, out]) => out !== '‍' && out !== '‌')
  .sort((a, b) => b[1].length - a[1].length);

/**
 * The keys (US-layout characters) that type this text in a layout, or null when the text
 * has a character the layout's ordinary keys cannot type. Spaces stay spaces.
 */
export function keysFor(text, layout) {
  if (layout === 'english' || layout === 'own') return text;
  if (layout === 'preeti') {
    let keys = unicodeToPreeti(text);
    // The Preeti font has extra shapes that need an Alt code (न्न, फ्, ट्ट...). Typists
    // without them spell the same letters with ordinary keys, which is what is taught here.
    for (const [alt, plain] of PREETI_PLAIN) keys = keys.split(alt).join(plain);
    for (const ch of keys) if (ch !== ' ' && !PLAIN_KEYS.has(ch)) return null;
    return preetiToUnicode(keys) === text.normalize('NFC') ? keys : null;
  }
  let keys = '';
  let i = 0;
  outer: while (i < text.length) {
    if (text[i] === ' ') { keys += ' '; i++; continue; }
    for (const [key, out] of TRAD_BACK) {
      if (text.startsWith(out, i)) { keys += key; i += out.length; continue outer; }
    }
    return null;
  }
  return traditionalToUnicode(keys) === text ? keys : null;
}

/** What the keys typed so far produce on screen. */
export function outputFor(keys, layout) {
  if (layout === 'traditional') return traditionalToUnicode(keys);
  if (layout === 'preeti') return preetiToUnicode(keys);
  return keys;
}

/** What a key shows on the on-screen keyboard. */
export function keyFace(ch, layout) {
  if (layout === 'traditional') {
    const v = TRADITIONAL.get(ch);
    return v === '‍' || v === '‌' || v === undefined ? '' : v;
  }
  if (layout === 'preeti') {
    const v = PREETI_MAP[ch];
    return v === undefined || v === 'm' || v === '{' ? { m: 'फ झ', '{': 'र्' }[ch] || '' : v;
  }
  return ch;
}

// Touch typing: which finger presses each key. 1 to 4 = left little finger to left index,
// 5 to 8 = right index to right little finger.
const FINGER_KEYS = {
  1: '`1qaz', 2: '2wsx', 3: '3edc', 4: '45rtfgvb',
  5: '67yuhjnm', 6: '8ik,', 7: '9ol.', 8: "0-=p[]\\;'/",
};
const FINGER_OF = new Map(Object.entries(FINGER_KEYS).flatMap(([f, keys]) => [...keys].map((k) => [k, Number(f)])));
export const FINGER_NAMES = ['', 'left little finger', 'left ring finger', 'left middle finger', 'left index finger', 'right index finger', 'right middle finger', 'right ring finger', 'right little finger'];

/** For one key character: the physical key, whether Shift is needed, and the finger. */
export function keyInfo(ch) {
  if (ch === ' ') return { code: 'Space', shift: false, finger: 0, name: 'thumb' };
  const code = CODE_OF.get(ch);
  if (!code) return null;
  const base = ROWS.flat().find(([c]) => c === code)[1];
  const finger = FINGER_OF.get(base);
  // Shift is pressed with the little finger of the other hand. `base` is the key's own character.
  return { code, base, shift: SHIFTED.has(ch), finger, name: FINGER_NAMES[finger], shiftSide: finger <= 4 ? 'right' : 'left' };
}

// ---------------------------------------------------------------------------
// Scoring

/**
 * The result of a test. `words` is what was typed: [{ target, typed, keys }], in order, where
 * `typed` is the text the reader produced for that word. `keystrokes` and `wrongKeystrokes`
 * count every key press (Backspace is not a key press here; a wrong key stays counted even
 * if it was corrected). `ms` is the time used.
 *
 * - wpm: correct characters / 5 / minutes. The characters of correctly typed words count,
 *   plus the space after each, as in most typing tests ("five characters are one word").
 * - rawWpm: the same with every typed character, right or wrong.
 * - cwpm: (words typed - wrong words) / minutes. This is the formula in Lok Sewa Aayog's
 *   syllabuses: whole words, however long they are.
 */
export function score(words, keystrokes, wrongKeystrokes, ms) {
  const minutes = Math.max(ms, 1) / 60000;
  let correctChars = 0;
  let typedChars = 0;
  let wrongWords = 0;
  for (const w of words) {
    const length = [...w.typed].length + 1;
    typedChars += length;
    if (w.typed === w.target) correctChars += [...w.target].length + 1;
    else wrongWords++;
  }
  const total = words.length;
  const round1 = (n) => Math.round(n * 10) / 10;
  return {
    wpm: round1(correctChars / 5 / minutes),
    rawWpm: round1(typedChars / 5 / minutes),
    cwpm: round1((total - wrongWords) / minutes),
    accuracy: keystrokes ? round1(((keystrokes - wrongKeystrokes) / keystrokes) * 100) : 100,
    words: total,
    wrongWords,
    correctWords: total - wrongWords,
    keystrokes,
    wrongKeystrokes,
    minutes: round1(minutes * 10) / 10,
  };
}

/** Marks for a number of correct words a minute, from an exam's table of [from, marks] rows. */
export function marksFor(slabs, cwpm) {
  let marks = 0;
  for (const [from, m] of slabs) if (cwpm >= from) marks = m;
  return marks;
}

/** The first `count` words of a passage, as the syllabus says: "a text of 200 words". */
export function firstWords(text, count) {
  return text.trim().split(/\s+/).slice(0, count);
}

// ---------------------------------------------------------------------------
// Practice lessons: each lesson adds a few keys, and its drills use only keys learned so far.

/** The keys each lesson adds, in the usual touch-typing order: home row, top row, bottom row, Shift, numbers. */
export const LESSON_KEYS = [
  { id: 'home-left', name: 'Home row: left hand', keys: 'asdf' },
  { id: 'home-right', name: 'Home row: right hand', keys: "jkl;" },
  { id: 'home-middle', name: 'Home row: the middle keys', keys: "gh'" },
  { id: 'top-left', name: 'Top row: left hand', keys: 'qwert' },
  { id: 'top-right', name: 'Top row: right hand', keys: 'yuiop' },
  { id: 'top-end', name: 'Top row: the end keys', keys: '[]\\' },
  { id: 'bottom-left', name: 'Bottom row: left hand', keys: 'zxcvb' },
  { id: 'bottom-right', name: 'Bottom row: right hand', keys: 'nm,./' },
  { id: 'shift-home', name: 'Shift with the home row', keys: 'ASDFGHJKL:"' },
  { id: 'shift-top', name: 'Shift with the top row', keys: 'QWERTYUIOP{}|' },
  { id: 'shift-bottom', name: 'Shift with the bottom row', keys: 'ZXCVBNM<>?' },
  { id: 'numbers', name: 'The number row', keys: '`1234567890-=' },
  { id: 'shift-numbers', name: 'Shift with the number row', keys: '~!@#$%^&*()_+' },
];

const shuffle = (list, seed) => {
  // The same order every time for the same lesson, so a lesson can be repeated and compared.
  const out = list.slice();
  let x = seed * 2654435761 % 4294967296;
  for (let i = out.length - 1; i > 0; i--) {
    x = (x * 1664525 + 1013904223) % 4294967296;
    const j = x % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * The practice lessons for a layout. `wordList` is the layout's language word list.
 * Each lesson: { id, name, keys, newKeys, drills } where drills is a list of lines, and a line
 * is a list of words to type. Words come from real vocabulary wherever the keys learned so
 * far can spell any; the first lines repeat the new keys on their own.
 */
export function buildLessons(layout, wordList) {
  const typable = [];
  for (const word of new Set(wordList)) {
    const keys = keysFor(word, layout);
    if (keys && !keys.includes(' ')) typable.push({ word, keys });
  }
  const learned = new Set();
  const lessons = [];
  LESSON_KEYS.forEach((def, index) => {
    const fresh = [...def.keys];
    for (const k of fresh) learned.add(k);
    // Words that need at least one new key and nothing that has not been taught yet.
    const fits = typable.filter((t) => [...t.keys].every((k) => learned.has(k)) && [...t.keys].some((k) => fresh.includes(k)));
    const review = typable.filter((t) => [...t.keys].every((k) => learned.has(k)));
    const drills = [];
    // 1. The new keys on their own, where pressing one shows a letter (not a joining sign).
    const shown = fresh
      .map((k) => outputFor(k, layout))
      .filter((out) => out && out !== '\u200D' && out !== '\u200C' && out !== '{' && !/^[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963]/.test(out))
      // ...and only where typing it back needs nothing but keys already taught.
      .filter((out) => { const keys = keysFor(out, layout); return keys !== null && [...keys].every((k) => learned.has(k)); });
    if (shown.length >= 2) {
      const times = layout === 'english' ? 3 : 1;
      drills.push(shown.flatMap((x) => [x.repeat(times), x.repeat(times)]));
      drills.push(shuffle(shown.flatMap((x) => [x, x, x]), index + 1));
    }
    // 2. Real words that use the new keys, then a mixed review.
    const picked = shuffle(fits, index + 11).slice(0, 24);
    for (let i = 0; i < picked.length; i += 8) drills.push(picked.slice(i, i + 8).map((t) => t.word));
    if (review.length >= 8) drills.push(shuffle(review, index + 101).slice(0, 10).map((t) => t.word));
    lessons.push({ id: def.id, name: def.name, number: index + 1, newKeys: fresh, wordCount: fits.length, drills: drills.filter((d) => d.length) });
  });
  return lessons;
}

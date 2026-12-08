import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initState, press, backspace, moveCaret, deleteRange, charForCode, charForKeyEvent, keyLabel, TRADITIONAL } from '../src/assets/js/lib/keyboard.js';
import { ageOn, nextBirthday, daysInMonth } from '../src/assets/js/lib/age.js';
import { bsToAd } from '../src/assets/js/lib/bs-date.js';

const typeAll = (keys, state = initState()) => [...keys].reduce((s, k) => press(s, k), state);

test('keyboard (Nepali Unicode Traditional): the official key map', () => {
  assert.equal(TRADITIONAL.size, 94); // every key of a US keyboard, normal and Shift
  assert.equal(TRADITIONAL.get('K'), 'फ');
  assert.equal(TRADITIONAL.get('H'), 'झ');
  assert.equal(TRADITIONAL.get('1'), '१');
  assert.equal(TRADITIONAL.get('!'), 'ज्ञ');
  assert.equal(TRADITIONAL.get('['), 'र्');
});

test('keyboard (Traditional): words, फ and झ, ि after the letter, reph before it', () => {
  assert.equal(typeAll('g]kfn').text, 'नेपाल');
  assert.equal(typeAll('xldfn').text, 'हिमाल');
  assert.equal(typeAll('KJ^J').text, 'फोटो');
  assert.equal(typeAll('H/gf').text, 'झरना');
  assert.equal(typeAll('u[g').text, 'गर्न');
  assert.equal(typeAll('I]q').text, 'क्षेत्र');
  assert.equal(typeAll('s\\n').text, 'क्ल');
  assert.equal(typeAll('2083').text, '२०८३');
});

test('keyboard (Traditional): Preeti habits still give the right letters', () => {
  assert.equal(typeAll('km').text, 'फ'); // Preeti k + m
  assert.equal(typeAll('em').text, 'झ'); // Preeti e + m
  assert.equal(typeAll('Kf]^f]').text, 'फोटो'); // ा then े = ो
  assert.equal(typeAll('cf').text, 'आ');
});

test('keyboard: backspace inside the current word removes the last key', () => {
  let s = typeAll('g]kfn');
  s = backspace(s);
  assert.equal(s.text, 'नेपा');
  s = typeAll('nL', s); // continue the same word
  assert.equal(s.text, 'नेपाली');
});

test('keyboard: backspace after a space deletes one character', () => {
  let s = typeAll('g]kfn ');
  s = backspace(s);
  assert.equal(s.text, 'नेपाल');
  assert.equal(s.caret, 'नेपाल'.length);
});

test('keyboard: moving the cursor finishes the word', () => {
  let s = typeAll('g]kfn');
  s = moveCaret(s, 0);
  s = press(s, 'x');
  assert.equal(s.text, 'हनेपाल');
  assert.equal(s.caret, 1);
});

test('keyboard: typing over a selection', () => {
  let s = typeAll('g]kfn xf]');
  s = deleteRange(s, 0, 'नेपाल'.length);
  s = typeAll('d', s);
  assert.equal(s.text, 'म हो');
});

test('keyboard: physical keys are read by position (UK keyboards)', () => {
  assert.equal(charForCode('Digit2', true), '@'); // the @ key (ई), even where Shift+2 prints "
  assert.equal(charForCode('Quote', false), "'");
  assert.equal(charForCode('KeyA', false), 'a');
  assert.equal(charForCode('IntlBackslash', false), '\\'); // UK key left of Z
  assert.equal(charForKeyEvent('IntlBackslash', '\\', false), '\\');
  assert.equal(charForCode('F5', false), null);
  assert.equal(charForKeyEvent('Digit2', '"', true), '@'); // UK keyboard, Shift+2
  assert.equal(charForKeyEvent('Backslash', '|', false), '|'); // shifted symbol even without a Shift flag
  assert.equal(charForKeyEvent('KeyA', 'A', false), 'A'); // Caps Lock
  assert.equal(charForKeyEvent('KeyA', 'a', false), 'a');
  assert.equal(keyLabel('K'), 'फ');
  assert.equal(keyLabel('f'), '◌ा');
  assert.equal(keyLabel('='), 'ZWJ');
});

const d = (s) => { const [year, month, day] = s.split('-').map(Number); return { year, month, day }; };

test('age: whole months, then days', () => {
  assert.deepEqual(
    (({ years, months, days }) => ({ years, months, days }))(ageOn(d('2000-05-20'), d('2026-11-01'))),
    { years: 26, months: 5, days: 12 },
  );
  const a = ageOn(d('2026-01-31'), d('2026-03-01')); // 31st clamps to 28 Feb
  assert.deepEqual([a.years, a.months, a.days], [0, 1, 1]);
  assert.equal(ageOn(d('2026-01-31'), d('2026-03-01')).totalDays, 29);
});

test('age: 29 February birthdays', () => {
  const a = ageOn(d('2024-02-29'), d('2025-02-28'));
  assert.deepEqual([a.years, a.months, a.days], [1, 0, 0]);
  const n = nextBirthday(d('2024-02-29'), d('2025-03-01'));
  assert.deepEqual([n.year, n.month, n.day, n.turning], [2026, 2, 28, 2]);
  const leap = nextBirthday(d('2024-02-29'), d('2027-03-01'));
  assert.deepEqual([leap.year, leap.month, leap.day], [2028, 2, 29]);
});

test('age: birthday today, and invalid input', () => {
  const n = nextBirthday(d('1990-11-01'), d('2026-11-01'));
  assert.equal(n.isToday, true);
  assert.equal(n.turning, 36);
  assert.throws(() => ageOn(d('2027-01-01'), d('2026-11-01')), RangeError);
  assert.throws(() => ageOn(d('2026-02-30'), d('2026-11-01')), RangeError);
  assert.equal(daysInMonth(2028, 2), 29);
});

test('age: from a BS date of birth', () => {
  const ad = bsToAd(2081, 1, 1); // 13 April 2024
  const a = ageOn(ad, d('2026-11-01'));
  assert.deepEqual([a.years, a.months, a.days], [2, 6, 19]);
});

// The code editor used by the Python and Java compiler pages: CodeMirror 6 with the two
// languages, wrapped in a small API so the page script never touches CodeMirror directly.
// This file is bundled into public/vendor/codemirror/hp-editor.js by `npm run editor`.
import { basicSetup } from 'codemirror';
import { EditorState, Compartment, StateEffect, StateField, Prec } from '@codemirror/state';
import { EditorView, keymap, Decoration } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { indentUnit, HighlightStyle, syntaxHighlighting, StreamLanguage } from '@codemirror/language';
import { snippetCompletion, completeAnyWord, startCompletion } from '@codemirror/autocomplete';
import { setDiagnostics, lintGutter } from '@codemirror/lint';
import { python, pythonLanguage } from '@codemirror/lang-python';
import { java, javaLanguage } from '@codemirror/lang-java';
import { tags as t } from '@lezer/highlight';

// Colours come from CSS variables, so the editor follows the site's light and dark themes.
const theme = EditorView.theme({
  '&': { color: 'var(--cx-fg)', backgroundColor: 'var(--cx-bg)', fontSize: 'var(--cx-font-size, 15px)', height: '100%' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.55', overflow: 'auto' },
  '.cm-content': { caretColor: 'var(--cx-fg)', padding: '10px 0' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--cx-fg)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': { backgroundColor: 'var(--cx-select)' },
  '.cm-gutters': { backgroundColor: 'var(--cx-bg)', color: 'var(--cx-gutter)', border: 'none', borderRight: '1px solid var(--cx-line)' },
  '.cm-activeLine': { backgroundColor: 'var(--cx-active)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--cx-active)', color: 'var(--cx-fg)' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--cx-select)', outline: '1px solid var(--cx-gutter)' },
  '.cm-foldPlaceholder': { backgroundColor: 'transparent', border: 'none', color: 'var(--cx-gutter)' },
  '.cm-tooltip': { backgroundColor: 'var(--cx-panel)', color: 'var(--cx-fg)', border: '1px solid var(--cx-line)', borderRadius: '8px', boxShadow: '0 8px 24px -12px rgb(0 0 0 / 40%)' },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--font-mono)', maxHeight: '14em' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--cx-accent)', color: 'var(--cx-accent-ink)' },
  '.cm-completionDetail': { opacity: '.7', fontStyle: 'normal', marginLeft: '1em' },
  '.cm-panels': { backgroundColor: 'var(--cx-panel)', color: 'var(--cx-fg)' },
  '.cm-panels.cm-panels-top': { borderBottom: '1px solid var(--cx-line)' },
  '.cm-textfield': { backgroundColor: 'var(--cx-bg)', color: 'var(--cx-fg)', border: '1px solid var(--cx-line)' },
  '.cm-button': { backgroundImage: 'none', backgroundColor: 'var(--cx-bg)', color: 'var(--cx-fg)', border: '1px solid var(--cx-line)' },
  '.cm-line.cx-line-error': { backgroundColor: 'var(--cx-error-bg)' },
  '.cm-line.cx-line-step': { backgroundColor: 'var(--cx-step-bg)' },
});

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.modifier, t.definitionKeyword], color: 'var(--cx-kw)' },
  { tag: [t.string, t.special(t.string), t.character], color: 'var(--cx-str)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--cx-num)' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: 'var(--cx-com)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName))], color: 'var(--cx-fn)' },
  { tag: [t.className, t.typeName, t.namespace, t.definition(t.className)], color: 'var(--cx-type)' },
  { tag: [t.self, t.special(t.variableName), t.annotation, t.meta], color: 'var(--cx-meta)' },
  { tag: [t.operator, t.punctuation, t.bracket], color: 'var(--cx-fg)' },
  { tag: t.invalid, color: 'var(--cx-err)' },
]);

const setLineMark = StateEffect.define();
const lineMark = StateField.define({
  create: () => Decoration.none,
  update(value, tr) {
    value = value.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setLineMark)) continue;
      const { line, cls } = e.value;
      if (!line || line < 1 || line > tr.state.doc.lines) value = Decoration.none;
      else value = Decoration.set([Decoration.line({ class: cls }).range(tr.state.doc.line(line).from)]);
    }
    // Any edit clears the mark: it pointed at the code that ran, not the code being typed.
    if (tr.docChanged && !tr.effects.some((e) => e.is(setLineMark))) value = Decoration.none;
    return value;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const PY_SNIPPETS = [
  ['def', 'def ${name}(${params}):\n\t${pass}', 'function'],
  ['class', 'class ${Name}:\n\tdef __init__(self${, params}):\n\t\t${pass}', 'class'],
  ['for', 'for ${item} in ${items}:\n\t${pass}', 'for loop'],
  ['forr', 'for ${i} in range(${n}):\n\t${pass}', 'for … in range'],
  ['while', 'while ${condition}:\n\t${pass}', 'while loop'],
  ['if', 'if ${condition}:\n\t${pass}', 'if'],
  ['ife', 'if ${condition}:\n\t${pass}\nelse:\n\t${pass}', 'if / else'],
  ['try', 'try:\n\t${pass}\nexcept ${Exception} as ${e}:\n\t${print(e)}', 'try / except'],
  ['main', 'if __name__ == "__main__":\n\t${main()}', 'main guard'],
  ['inp', '${name} = input("${Enter a value: }")', 'read input'],
  ['inpi', '${n} = int(input("${Enter a number: }"))', 'read a whole number'],
  ['with', 'with open("${file.txt}") as ${f}:\n\t${pass}', 'open a file'],
].map(([label, template, detail]) => snippetCompletion(template, { label, detail, type: 'keyword', boost: -1 }));

function pySnippets(context) {
  const word = context.matchBefore(/\w+/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  // Only at the start of a statement, so "x.for" or "print(def" never offer a snippet.
  const before = context.state.doc.lineAt(word.from).text.slice(0, word.from - context.state.doc.lineAt(word.from).from);
  if (before.trim() !== '') return null;
  return { from: word.from, options: PY_SNIPPETS, validFor: /^\w*$/ };
}

function languageSupport(name, sources) {
  if (name === 'python') return [python(), pythonLanguage.data.of({ autocomplete: pySnippets }), indentUnit.of('    ')];
  if (name === 'java') return [java(), ...sources.map((s) => javaLanguage.data.of({ autocomplete: s })), javaLanguage.data.of({ autocomplete: completeAnyWord }), indentUnit.of('    ')];
  return [];
}

/**
 * @param {object} o
 * @param {HTMLElement} o.parent
 * @param {(text: string) => void} [o.onChange]  called after every edit
 * @param {() => void} [o.onRun]                 Ctrl/Cmd + Enter
 * @param {Function[]} [o.javaCompletions]       extra completion sources for Java files
 * @param {boolean} [o.wrap]
 */
export function createEditor(o) {
  const wrap = new Compartment();
  const readOnly = new Compartment();
  let wrapOn = !!o.wrap;
  const states = new Map(); // file key -> EditorState, so each file keeps its own undo history
  let current = null;

  const makeState = (text, language) =>
    EditorState.create({
      doc: text,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', preventDefault: true, run: () => { o.onRun && o.onRun(); return true; } }])),
        basicSetup,
        keymap.of([indentWithTab]),
        EditorState.tabSize.of(4),
        languageSupport(language, o.javaCompletions || []),
        syntaxHighlighting(highlight),
        theme,
        lintGutter(),
        lineMark,
        wrap.of(wrapOn ? EditorView.lineWrapping : []),
        readOnly.of(EditorState.readOnly.of(false)),
        EditorView.contentAttributes.of({ autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Code editor' }),
        EditorView.updateListener.of((u) => { if (u.docChanged && o.onChange) o.onChange(u.state.doc.toString()); }),
      ],
    });

  const view = new EditorView({ parent: o.parent, state: makeState('', 'text') });

  const api = {
    view,
    /** Shows a file in the editor. The same key later brings back its cursor and undo history. */
    open(key, text, language) {
      if (current !== null) states.set(current, view.state);
      let s = states.get(key);
      if (!s || s.doc.toString() !== text) s = makeState(text, language);
      current = key;
      view.setState(s);
      view.dispatch({ effects: wrap.reconfigure(wrapOn ? EditorView.lineWrapping : []) });
    },
    forget(key) { states.delete(key); if (current === key) current = null; },
    rename(oldKey, newKey) {
      if (states.has(oldKey)) { states.set(newKey, states.get(oldKey)); states.delete(oldKey); }
      if (current === oldKey) current = newKey;
    },
    getValue: () => view.state.doc.toString(),
    /** Changes the text to `text`, touching only the part that differs, so the cursor stays where it is. */
    setValue(text) {
      const old = view.state.doc.toString();
      if (old === text) return;
      let a = 0;
      const max = Math.min(old.length, text.length);
      while (a < max && old.charCodeAt(a) === text.charCodeAt(a)) a++;
      let b = 0;
      while (b < max - a && old.charCodeAt(old.length - 1 - b) === text.charCodeAt(text.length - 1 - b)) b++;
      view.dispatch({ changes: { from: a, to: old.length - b, insert: text.slice(a, text.length - b) } });
    },
    /** list: [{ line, col, severity: 'error' | 'warning' | 'info', message }], line and col from 1. */
    setDiagnostics(list) {
      const doc = view.state.doc;
      const ds = [];
      for (const d of list || []) {
        if (!d.line || d.line < 1 || d.line > doc.lines) continue;
        const line = doc.line(d.line);
        let from = line.from + Math.max(0, Math.min((d.col || 1) - 1, line.length));
        let to = from;
        const word = /^[\w$]+/.exec(doc.sliceString(from, line.to));
        to = word ? from + word[0].length : Math.min(from + 1, line.to);
        if (to === from) { from = line.from; to = line.to; }
        ds.push({ from, to, severity: d.severity || 'error', message: d.message });
      }
      view.dispatch(setDiagnostics(view.state, ds));
    },
    /** Marks one line ('error' or 'step') and scrolls it into view; null removes the mark. */
    markLine(line, kind) {
      const effects = [setLineMark.of({ line: line || 0, cls: kind === 'step' ? 'cx-line-step' : 'cx-line-error' })];
      if (line && line >= 1 && line <= view.state.doc.lines) effects.push(EditorView.scrollIntoView(view.state.doc.line(line).from, { y: 'center' }));
      view.dispatch({ effects });
    },
    setWrap(on) { wrapOn = !!on; view.dispatch({ effects: wrap.reconfigure(wrapOn ? EditorView.lineWrapping : []) }); },
    setReadOnly(on) { view.dispatch({ effects: readOnly.reconfigure(EditorState.readOnly.of(!!on)) }); },
    focus() { view.focus(); },
    complete() { startCompletion(view); },
  };
  return api;
}

export { snippetCompletion };

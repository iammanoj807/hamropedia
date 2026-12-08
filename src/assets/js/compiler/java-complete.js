// Suggestions for the Java editor: keywords, snippets, library classes (with their import
// added when you pick one) and the members of common classes after a dot.
import { JAVA_CLASSES, JAVA_LANG, JAVA_KEYWORDS, JAVA_MEMBERS, JAVA_STATICS } from './java-data.js';
import { javaMissingImports, addJavaImports } from './project.js';

const SNIPPETS = [
  ['main', 'public static void main(String[] args) {\n\t${}\n}', 'main method'],
  ['sout', 'System.out.println(${});', 'print a line'],
  ['souf', 'System.out.printf("${%d%n}", ${value});', 'print with a format'],
  ['scanner', 'Scanner ${sc} = new Scanner(System.in);', 'read input'],
  ['fori', 'for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}', 'for loop with a counter'],
  ['foreach', 'for (${String} ${item} : ${items}) {\n\t${}\n}', 'for each item'],
  ['while', 'while (${condition}) {\n\t${}\n}', 'while loop'],
  ['ifelse', 'if (${condition}) {\n\t${}\n} else {\n\t\n}', 'if / else'],
  ['switch', 'switch (${value}) {\n\tcase ${1}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\tbreak;\n}', 'switch'],
  ['trycatch', 'try {\n\t${}\n} catch (${Exception} e) {\n\tSystem.out.println(e.getMessage());\n}', 'try / catch'],
  ['class', 'class ${Name} {\n\t${}\n}', 'class'],
  ['method', 'static ${void} ${name}(${}) {\n\t\n}', 'method'],
];

const memberOptions = (list, detail) =>
  list.map((m, i) => {
    const isMethod = m.endsWith('()');
    return {
      boost: 60 - i, // keep the order of the list: the most used members first
      label: isMethod ? m.slice(0, -2) : m,
      detail: isMethod ? `() ${detail}` : detail,
      type: isMethod ? 'method' : 'property',
      apply: isMethod ? (view, completion, from, to) => {
        // Put the cursor between the brackets.
        const name = m.slice(0, -2);
        view.dispatch({ changes: { from, to, insert: `${name}()` }, selection: { anchor: from + name.length + 1 } });
      } : undefined,
    };
  });

/** The declared type of a variable, read from the code above the cursor: "Scanner sc", "var xs = new ArrayList<>()". */
function typeOf(name, text) {
  const id = name.replace(/[$]/g, '\\$');
  let m = new RegExp(`\\b([A-Z][\\w$]*)(?:<[^;(){}=]*>)?(?:\\[\\])*\\s+${id}\\b\\s*(?:=|;|,|\\)|:)`).exec(text);
  if (m) return /\[\]/.test(m[0].slice(0, m[0].lastIndexOf(name))) ? null : m[1];
  m = new RegExp(`\\bvar\\s+${id}\\s*=\\s*new\\s+([A-Z][\\w$]*)`).exec(text);
  if (m) return m[1];
  m = new RegExp(`\\bvar\\s+${id}\\s*=\\s*"`).exec(text);
  return m ? 'String' : null;
}

/**
 * @param {Function} snippetCompletion  from the editor bundle
 * @param {() => boolean} autoImport     whether picking a class should add its import
 */
export function javaCompletions(snippetCompletion, autoImport) {
  // The everyday ones first: "sou" should offer sout (println) before souf (printf).
  const boost = { sout: 6, main: 5, souf: 1 };
  const snippets = SNIPPETS.map(([label, template, detail]) => snippetCompletion(template, { label, detail, type: 'keyword', boost: boost[label] || 2 }));
  const keywords = JAVA_KEYWORDS.map((label) => ({ label, type: 'keyword' }));
  const lang = JAVA_LANG.map((label) => ({ label, type: 'class', detail: 'java.lang' }));
  const classes = Object.entries(JAVA_CLASSES).map(([label, pkg]) => ({
    label,
    type: 'class',
    detail: pkg,
    apply(view, completion, from, to) {
      const before = view.state.doc.toString();
      const typed = before.slice(0, from) + label + before.slice(to);
      const needed = autoImport() ? javaMissingImports(typed).filter((i) => i === `${pkg}.${label}`) : [];
      if (!needed.length) {
        view.dispatch({ changes: { from, to, insert: label }, selection: { anchor: from + label.length } });
        return;
      }
      // Replace the whole text so the import line and the class name arrive as one undo step.
      const next = addJavaImports(typed, needed);
      const shift = next.length - typed.length;
      view.dispatch({ changes: { from: 0, to: before.length, insert: next }, selection: { anchor: from + label.length + shift } });
    },
  }));
  const top = [...snippets, ...keywords, ...lang, ...classes];

  return function source(context) {
    const line = context.state.doc.lineAt(context.pos);
    const before = line.text.slice(0, context.pos - line.from);
    if (/\/\/.*$/.test(before) && !/"[^"]*\/\/[^"]*$/.test(before)) return null; // inside a // comment

    // After a dot: members of the thing before it.
    if (/"\.([A-Za-z_]\w*)?$/.test(before)) { // "text".
      const typed = /([A-Za-z_]\w*)?$/.exec(before)[0];
      return { from: context.pos - typed.length, options: memberOptions(JAVA_MEMBERS.String, 'String'), validFor: /^\w*$/ };
    }
    const member = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\.([A-Za-z_]\w*)?$/.exec(before);
    if (member) {
      const from = context.pos - (member[2] ? member[2].length : 0);
      const target = member[1].replace(/^this\./, '');
      let options = null;
      if (JAVA_STATICS[target]) {
        options = memberOptions(JAVA_STATICS[target], target);
      } else if (!target.includes('.')) {
        const type = typeOf(target, context.state.doc.sliceString(0, context.pos));
        if (type && JAVA_MEMBERS[type]) options = memberOptions(JAVA_MEMBERS[type], type);
      }
      return options ? { from, options, validFor: /^\w*$/ } : null;
    }

    const word = context.matchBefore(/[A-Za-z_]\w*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    if ((before.slice(0, word.from - line.from).match(/"/g) || []).length % 2 === 1) return null; // inside a string
    return { from: word.from, options: top, validFor: /^\w*$/ };
  };
}

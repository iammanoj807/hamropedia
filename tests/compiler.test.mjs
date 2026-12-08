import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nameProblem, freshName, encodeProject, decodeProject, blankJava, javaPackage, javaPublicType, javaFileName,
  javaMainClass, javaMissingImports, addJavaImports, MAX_FILES,
} from '../src/assets/js/compiler/project.js';
import { JAVA_CLASSES, JAVA_MEMBERS, JAVA_STATICS } from '../src/assets/js/compiler/java-data.js';

test('compiler: file names', () => {
  assert.equal(nameProblem('main.py', 'python'), '');
  assert.equal(nameProblem('marks.csv', 'python'), '');
  assert.equal(nameProblem('shapes/Circle.java', 'java'), '');
  assert.match(nameProblem('', 'python'), /Type a file name/);
  assert.match(nameProblem('my file.py', 'python'), /letters, numbers/);
  assert.match(nameProblem('../x.py', 'python'), /letters, numbers/);
  assert.match(nameProblem('Main.py', 'java'), /\.java/);
  assert.match(nameProblem('notes', 'python'), /\.py/);
  assert.match(nameProblem('main.py', 'python', ['main.py']), /already open/);
  assert.equal(freshName('python', ['main.py']), 'helper.py');
  assert.equal(freshName('python', ['main.py', 'helper.py']), 'helper2.py');
  assert.equal(freshName('java', ['Main.java']), 'Helper.java');
});

test('compiler: a share link gives back the same project', async () => {
  const project = {
    files: [{ name: 'main.py', content: 'print("नमस्ते")\nname = input("Name: ")\n' }, { name: 'data.csv', content: 'a,b\n1,2\n' }],
    active: 1,
    stdin: 'Manoj\n25',
    java: null,
  };
  const code = await encodeProject(project);
  assert.match(code, /^z[A-Za-z0-9_-]+$/); // safe to put in a URL as it is
  assert.deepEqual(await decodeProject(code), project);
  const java = await decodeProject(await encodeProject({ files: [{ name: 'Main.java', content: 'class Main {}' }], active: 0, java: 17 }));
  assert.equal(java.java, 17);
  assert.equal(java.stdin, '');
});

test('compiler: a broken or hostile share link is refused', async () => {
  assert.equal(await decodeProject(''), null);
  assert.equal(await decodeProject('zNOT-A-PROJECT'), null);
  assert.equal(await decodeProject('x' + 'abcd'), null);
  const tooMany = { files: Array.from({ length: 40 }, (_, i) => ({ name: `f${i}.py`, content: 'x' })), active: 39 };
  const back = await decodeProject(await encodeProject(tooMany));
  assert.equal(back.files.length, MAX_FILES);
  assert.equal(back.active, 0); // the active tab no longer exists
});

test('compiler (Java): comments and strings are ignored when reading the code', () => {
  const src = 'class A { // class Fake {\n  String s = "public class B {";\n  /* Scanner x */ char c = \'"\';\n}\n';
  const blank = blankJava(src);
  assert.equal(blank.length, src.length);
  assert.equal(blank.split('\n').length, src.split('\n').length);
  assert.ok(!blank.includes('Fake') && !blank.includes('class B') && !blank.includes('Scanner'));
  assert.ok(blank.includes('class A {'));
});

test('compiler (Java): the file is named after its public class and package', () => {
  assert.equal(javaPublicType('import java.util.*;\npublic class Hello { class Inner {} }'), 'Hello');
  assert.equal(javaPublicType('class A {}\nclass B {}'), null);
  assert.equal(javaPublicType('class A { public class Nested {} }'), null); // nested: not a file name
  assert.equal(javaPublicType('public final class F {}'), 'F');
  assert.equal(javaPublicType('public record Point(int x, int y) {}'), 'Point');
  assert.equal(javaPublicType('// public class Old {}\npublic interface Shape {}'), 'Shape');
  assert.equal(javaPackage('package shapes.round;\npublic class Circle {}'), 'shapes.round');
  assert.equal(javaPackage('// package fake;\nclass A {}'), '');
  assert.equal(javaFileName({ name: 'Main.java', content: 'public class Hello {}' }), 'Hello.java');
  assert.equal(javaFileName({ name: 'Main.java', content: 'class Hello {}' }), 'Main.java');
  assert.equal(javaFileName({ name: 'Circle.java', content: 'package shapes;\npublic class Circle {}' }), 'shapes/Circle.java');
  assert.equal(javaFileName({ name: 'shapes/Circle.java', content: 'package shapes;\nclass Circle {}' }), 'shapes/Circle.java');
});

test('compiler (Java): finds the class that has main', () => {
  assert.equal(javaMainClass('public class Hello {\n  public static void main(String[] args) {}\n}'), 'Hello');
  assert.equal(javaMainClass('class A { void run() {} }\nclass B { public static void main(String[] a) {} }'), 'B');
  assert.equal(javaMainClass('package app;\npublic class Start { static void main() {} }'), 'app.Start');
  assert.equal(javaMainClass('class A { int x; }'), null);
  assert.equal(javaMainClass('class A { String s = "void main("; }'), null);
});

test('compiler (Java): auto import adds only what is missing', () => {
  const src = 'public class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    List<Integer> xs = new ArrayList<>();\n    String s = "HashMap";\n  }\n}\n';
  assert.deepEqual(javaMissingImports(src), ['java.util.ArrayList', 'java.util.List', 'java.util.Scanner']);
  assert.deepEqual(javaMissingImports('import java.util.Scanner;\nclass A { Scanner s; ArrayList<String> a; }'), ['java.util.ArrayList']);
  assert.deepEqual(javaMissingImports('import java.util.*;\nclass A { Scanner s; ArrayList<String> a; File f; }'), ['java.io.File']);
  assert.deepEqual(javaMissingImports('class A { java.util.Scanner s; }'), []); // written out in full
  assert.deepEqual(javaMissingImports('class Stack { Stack next; }'), []); // the program's own class
  assert.deepEqual(javaMissingImports('class A { String s; Math m; }'), []); // java.lang needs no import

  const out = addJavaImports(src, javaMissingImports(src));
  assert.ok(out.startsWith('import java.util.ArrayList;\nimport java.util.List;\nimport java.util.Scanner;\n\npublic class Main {'));
  assert.deepEqual(javaMissingImports(out), []);
  assert.equal(addJavaImports('package a;\n\nclass A {}', ['java.util.List']), 'package a;\n\nimport java.util.List;\n\nclass A {}');
  assert.equal(addJavaImports('import java.io.File;\n\nclass A {}', ['java.util.List']), 'import java.io.File;\nimport java.util.List;\n\nclass A {}');
  assert.equal(addJavaImports('class A {}', []), 'class A {}');
});

test('compiler (Java): the class list is consistent', () => {
  for (const [name, pkg] of Object.entries(JAVA_CLASSES)) {
    assert.match(name, /^[A-Z]\w*$/);
    assert.match(pkg, /^java(\.[a-z]+)+$/);
    assert.notEqual(pkg, 'java.lang');
  }
  for (const list of [...Object.values(JAVA_MEMBERS), ...Object.values(JAVA_STATICS)]) {
    assert.equal(new Set(list).size, list.length, `duplicate member in ${list.join(', ')}`);
    for (const m of list) assert.match(m, /^[A-Za-z_]\w*(\(\))?$/);
  }
});

// ---------------------------------------------------------------------------
// The example programs (they are also run in a real browser before each release of the tools)

import { EXAMPLES } from '../src/assets/js/compiler/examples.js';
import { LANGS } from '../src/assets/js/compiler/project.js';

test('compiler: every example is well formed', () => {
  for (const lang of ['python', 'java']) {
    const ids = EXAMPLES[lang].map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `${lang}: example ids must be unique`);
    assert.ok(EXAMPLES[lang].length >= 10);
    for (const ex of EXAMPLES[lang]) {
      assert.ok(ex.title && ex.group, `${lang}/${ex.id}: title and group`);
      assert.equal(ex.files[0].name, LANGS[lang].main, `${lang}/${ex.id}: the first file is ${LANGS[lang].main}`);
      const names = [];
      for (const f of ex.files) {
        assert.equal(nameProblem(f.name, lang, names), '', `${lang}/${ex.id}: ${f.name}`);
        names.push(f.name);
        assert.ok(f.content.endsWith('\n'), `${lang}/${ex.id}: ${f.name} ends with a line break`);
        assert.ok(!f.content.includes('\t'), `${lang}/${ex.id}: ${f.name} is indented with spaces`);
      }
    }
  }
});

test('compiler (Java): each example names its files after its classes, has a main and needs no extra import', () => {
  for (const ex of EXAMPLES.java) {
    for (const f of ex.files) {
      assert.equal(javaFileName(f), f.name, `${ex.id}: ${f.name}`);
      assert.deepEqual(javaMissingImports(f.content), [], `${ex.id}: ${f.name} imports what it uses`);
    }
    assert.equal(javaMainClass(ex.files[0].content), 'Main', ex.id);
  }
});

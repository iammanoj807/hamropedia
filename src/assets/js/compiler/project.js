// Pure helpers for the compiler pages: file names, share links, and the small amount of Java
// source reading needed to name files, find the class to run and add missing imports.
// No DOM here, so everything can be unit-tested (tests/compiler.test.mjs).
import { JAVA_CLASSES } from './java-data.js';

export const LANGS = {
  python: { label: 'Python', ext: '.py', main: 'main.py', other: ['.txt', '.csv', '.json', '.tsv', '.md', '.dat'] },
  java: { label: 'Java', ext: '.java', main: 'Main.java', other: ['.txt', '.csv', '.json'] },
};

export const MAX_FILES = 12;
export const MAX_FILE_CHARS = 200_000;

/** Why a file name can't be used, or '' when it is fine. `taken` holds the names already in use. */
export function nameProblem(name, lang, taken = []) {
  const L = LANGS[lang];
  if (!name) return 'Type a file name.';
  if (name.length > 60) return 'That name is too long (60 characters at most).';
  const parts = name.split('/');
  if (parts.length > 4) return 'Use at most three folders.';
  if (!parts.every((p) => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(p))) return 'Use only letters, numbers, _ . and - in a file name (and / for a folder).';
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot).toLowerCase() : '';
  if (![L.ext, ...L.other].includes(ext)) return `End the name with ${L.ext} (or ${L.other.join(', ')} for a data file).`;
  if (taken.includes(name)) return 'A file with that name is already open.';
  return '';
}

/** The first free name like helper.py, helper2.py … or Helper.java, Helper2.java … */
export function freshName(lang, taken) {
  const base = lang === 'java' ? 'Helper' : 'helper';
  for (let i = 1; ; i++) {
    const name = `${base}${i === 1 ? '' : i}${LANGS[lang].ext}`;
    if (!taken.includes(name)) return name;
  }
}

// ---------------------------------------------------------------------------
// Share links: the whole project is packed into the part of the URL after #, so nothing is
// stored on a server. Format: "z" + base64url(deflate(JSON)), or "j" + base64url(JSON) in
// browsers without CompressionStream.

const toBase64Url = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64Url = (text) => {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
};
async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** project: { files: [{ name, content }], active, stdin, java } → the text to put after "#code=". */
export async function encodeProject(project) {
  const data = { v: 1, f: project.files.map((f) => [f.name, f.content]), a: project.active || 0 };
  if (project.stdin) data.i = project.stdin;
  if (project.java) data.j = project.java;
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (typeof CompressionStream === 'function') return 'z' + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')));
  return 'j' + toBase64Url(bytes);
}

/** The reverse of encodeProject. Returns null when the text is not a project. */
export async function decodeProject(text) {
  try {
    let bytes = fromBase64Url(text.slice(1));
    if (text[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (text[0] !== 'j') return null;
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || data.v !== 1 || !Array.isArray(data.f) || !data.f.length) return null;
    const files = data.f
      .filter((f) => Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'string')
      .slice(0, MAX_FILES)
      .map(([name, content]) => ({ name, content: content.slice(0, MAX_FILE_CHARS) }));
    if (!files.length) return null;
    return {
      files,
      active: Number.isInteger(data.a) && data.a >= 0 && data.a < files.length ? data.a : 0,
      stdin: typeof data.i === 'string' ? data.i : '',
      java: Number.isInteger(data.j) ? data.j : null,
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Reading Java source

/** The source with every comment, string and character literal blanked out (same length, same lines). */
export function blankJava(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  while (i < n) {
    const c = src[i];
    const two = src.slice(i, i + 2);
    if (two === '//') {
      let j = src.indexOf('\n', i);
      if (j < 0) j = n;
      out += blank(src.slice(i, j));
      i = j;
    } else if (two === '/*') {
      let j = src.indexOf('*/', i + 2);
      j = j < 0 ? n : j + 2;
      out += blank(src.slice(i, j));
      i = j;
    } else if (src.slice(i, i + 3) === '"""') {
      let j = src.indexOf('"""', i + 3);
      j = j < 0 ? n : j + 3;
      out += blank(src.slice(i, j));
      i = j;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      j = Math.min(n, j + 1);
      out += blank(src.slice(i, j));
      i = j;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** "a.b" from "package a.b;", or ''. */
export function javaPackage(src) {
  const m = /^\s*package\s+([A-Za-z_][\w.]*)\s*;/m.exec(blankJava(src));
  return m ? m[1] : '';
}

// Top-level type declarations: nothing but modifiers before the keyword, at brace depth 0.
function topLevelTypes(src) {
  const code = blankJava(src);
  const types = [];
  let depth = 0;
  const re = /[{}]|\b((?:(?:public|protected|private|abstract|final|static|sealed|non-sealed|strictfp)\s+)*)(class|interface|enum|record|@interface)\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = re.exec(code))) {
    if (m[0] === '{') depth++;
    else if (m[0] === '}') depth--;
    else if (depth === 0) types.push({ name: m[3], isPublic: /\bpublic\b/.test(m[1] || ''), at: m.index });
  }
  return types;
}

/** The name of the file's public top-level class, interface, enum or record, or null. */
export function javaPublicType(src) {
  const t = topLevelTypes(src).find((x) => x.isPublic);
  return t ? t.name : null;
}

/**
 * The name javac needs for this file. A public class must sit in a file with its own name, and
 * a file with a package belongs in that package's folder; this is the usual first error in
 * online compilers, so the page fixes the name instead of failing.
 */
export function javaFileName(file) {
  const pub = javaPublicType(file.content);
  const pkg = javaPackage(file.content);
  const base = pub || file.name.split('/').pop().replace(/\.java$/, '');
  return `${pkg ? pkg.replace(/\./g, '/') + '/' : ''}${base}.java`;
}

/** The class in this file to start: the one that declares main, with its package. Null if none does. */
export function javaMainClass(src) {
  const code = blankJava(src);
  const types = topLevelTypes(src);
  const main = /\bvoid\s+main\s*\(/g;
  let m;
  let found = null;
  while ((m = main.exec(code)) && !found) {
    // The top-level type whose declaration comes last before this main method.
    const owner = types.filter((t) => t.at < m.index).pop();
    if (owner) found = owner.name;
  }
  if (!found) return null;
  const pkg = javaPackage(src);
  return pkg ? `${pkg}.${found}` : found;
}

/** Classes this file uses from the Java library without importing them, as "java.util.Scanner". */
export function javaMissingImports(src) {
  const code = blankJava(src);
  const imported = new Set();
  const wildcards = new Set();
  for (const m of code.matchAll(/^\s*import\s+(?:static\s+)?([\w.]+?)(\.\*)?\s*;/gm)) {
    if (m[2]) wildcards.add(m[1]);
    else imported.add(m[1].split('.').pop());
  }
  const declared = new Set([...code.matchAll(/\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  const body = code.replace(/^\s*(?:import|package)\b[^;]*;/gm, '');
  const need = new Set();
  for (const m of body.matchAll(/(^|[^\w$.])([A-Z][A-Za-z0-9_]*)\b/g)) {
    const name = m[2];
    const pkg = JAVA_CLASSES[name];
    if (!pkg || imported.has(name) || declared.has(name) || wildcards.has(pkg)) continue;
    need.add(`${pkg}.${name}`);
  }
  return [...need].sort();
}

/** The source with these imports added after the package line and any imports already there. */
export function addJavaImports(src, imports) {
  if (!imports.length) return src;
  const code = blankJava(src);
  const lines = imports.map((i) => `import ${i};`).join('\n');
  let last = null;
  for (const m of code.matchAll(/^[ \t]*import\b[^;]*;[ \t]*$/gm)) last = m;
  if (last) {
    const at = last.index + last[0].length;
    return `${src.slice(0, at)}\n${lines}${src.slice(at)}`;
  }
  const pkg = /^[ \t]*package\b[^;]*;[ \t]*$/m.exec(code);
  if (pkg) {
    const at = pkg.index + pkg[0].length;
    return `${src.slice(0, at)}\n\n${lines}${src.slice(at).replace(/^\n?/, '\n')}`;
  }
  return `${lines}\n\n${src.replace(/^\n+/, '')}`;
}

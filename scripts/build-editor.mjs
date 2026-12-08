// Bundles the code editor (CodeMirror 6 + Python and Java support) into one file:
// public/vendor/codemirror/hp-editor.js. Run `npm run editor` after changing
// scripts/editor/entry.js or upgrading the CodeMirror packages, and commit the result.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(ROOT, 'public/vendor/codemirror/hp-editor.js');
await build({
  entryPoints: [path.join(ROOT, 'scripts/editor/entry.js')],
  outfile: out,
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  banner: { js: '/* CodeMirror 6 (MIT licence, https://codemirror.net) bundled for hamropedia.com. Source: scripts/editor/entry.js */' },
});
console.log(`Wrote ${path.relative(ROOT, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} kB)`);

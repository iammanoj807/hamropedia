// Compiles the Java launcher used by the Java compiler page (src/java-launcher/hp/*.java)
// into public/vendor/java/hp-launcher.jar. Needs a JDK (javac and jar) on the PATH.
// Run `npm run java-launcher` after changing the launcher, and commit the jar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src/java-launcher');
const OUT = path.join(ROOT, 'public/vendor/java/hp-launcher.jar');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-launcher-'));
try {
  const sources = fs.readdirSync(path.join(SRC, 'hp')).filter((f) => f.endsWith('.java')).map((f) => path.join(SRC, 'hp', f));
  // Class files for Java 8, so the same jar runs on every Java version the page offers.
  execFileSync('javac', ['--release', '8', '-Xlint:-options', '-d', tmp, ...sources], { stdio: 'inherit' });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.rmSync(OUT, { force: true });
  execFileSync('jar', ['cf', OUT, '-C', tmp, 'hp'], { stdio: 'inherit' });
  console.log(`Wrote ${path.relative(ROOT, OUT)} (${fs.statSync(OUT).size} bytes)`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

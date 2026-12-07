import { access, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');

const manifest = JSON.parse(await readFile(join(out, 'versions.json'), 'utf8'));
if (!Array.isArray(manifest) || manifest.length !== 15) {
  throw new Error(`Expected 15 versions in manifest, got ${manifest?.length}`);
}

const requiredFiles = [
  'index.html',
  'styles.css',
  'app.js',
  'versions.json',
  'assets/Manrope.woff',
  'assets/Caveat.woff',
  'assets/favicon.svg'
];

for (const rel of requiredFiles) {
  await access(join(out, rel));
}

for (const v of manifest) {
  await access(join(out, v.entry));
}

const mainVersions = manifest.filter((v) => v.family === 'main').map((v) => v.id);
if (mainVersions[0] !== 'v15') {
  throw new Error(`Expected default main version to be v15, got ${mainVersions[0]}`);
}

console.log(`PASS school-mega: ${manifest.length} versions bundled (${mainVersions.join(', ')} + early versions).`);

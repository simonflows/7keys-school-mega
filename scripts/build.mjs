import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const portalDir = join(root, 'portal');
const manifestPath = join(root, 'versions.json');

const versions = JSON.parse(await readFile(manifestPath, 'utf8'));

await rm(out, { recursive: true, force: true });
await mkdir(join(out, 'versions'), { recursive: true });
await mkdir(join(out, 'assets'), { recursive: true });

// Copy portal shell and manifest
await cp(portalDir, out, { recursive: true });
await cp(manifestPath, join(out, 'versions.json'));
await writeFile(join(out, '.nojekyll'), '');

// Copy fonts and favicon from v15 assets for the mega-site chrome
const v15Assets = resolve(root, '../school-v15/assets');
await cp(join(v15Assets, 'fonts/Manrope.woff'), join(out, 'assets/Manrope.woff'));
await cp(join(v15Assets, 'fonts/Caveat.woff'), join(out, 'assets/Caveat.woff'));
await cp(join(v15Assets, 'favicon.svg'), join(out, 'assets/favicon.svg'));

// Copy all 15 site version dist folders into dist/versions/<id>
let total = 0;
for (const v of versions) {
  const srcDir = resolve(root, v.source);
  const info = await stat(join(srcDir, 'index.html')).catch(() => null);
  if (!info || !info.isFile()) {
    throw new Error(`Missing index.html for ${v.id} at ${srcDir}`);
  }
  const destDir = join(out, 'versions', v.id);
  await cp(srcDir, destDir, { recursive: true });
  total++;
}

console.log(`Built school-mega in ${out} with ${total} site versions (default: ${versions[0].id}).`);

// Copies only the public game files into dist/ for static hosting (Vercel).
// The list comes from the service worker's precache list, so the deployed
// site and the offline cache always contain the same files. Server code,
// tests, package files and local match data are never published.
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const worker = readFileSync(join(root, 'service-worker.js'), 'utf8');
const listed = [...worker.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
if (!listed.includes('index.html')) throw new Error('Could not read the precache list from service-worker.js');

rmSync(out, { recursive: true, force: true });
for (const file of [...new Set([...listed, 'service-worker.js'])]) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  cpSync(join(root, file), join(out, file));
}
console.log(`dist/: ${listed.length + 1} files`);

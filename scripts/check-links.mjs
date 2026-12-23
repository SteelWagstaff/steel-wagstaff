// Find internal links and local images in dist/ that point at nothing.
//
//   pnpm build && pnpm check:links
import fs from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve('dist');
const entries = await fs.readdir(dist, { recursive: true }).catch(() => []);
const files = new Set(entries.map((entry) => `/${entry.split(path.sep).join('/')}`));
const pages = [...files].filter((file) => file.endsWith('.html'));

if (pages.length === 0) {
  console.error('No pages in dist/. Run `pnpm build` first.');
  process.exit(1);
}

function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function exists(target) {
  const clean = target.replace(/\/+$/, '');
  return (
    clean === '' ||
    files.has(`${clean}/index.html`) ||
    files.has(`${clean}.html`) ||
    // A folder without an index page is not a working link, so require a file.
    (files.has(clean) && path.extname(clean) !== '')
  );
}

const broken = new Map();
for (const page of pages) {
  const html = await fs.readFile(path.join(dist, page), 'utf8');
  for (const [, url] of html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
    const target = decode(url.replaceAll('&amp;', '&').split(/[?#]/, 1)[0]);
    if (!exists(target)) broken.set(target, [...(broken.get(target) ?? []), page]);
  }
}

for (const [target, sources] of broken) {
  const more = sources.length > 1 ? ` and ${sources.length - 1} more` : '';
  console.error(`${target}  (linked from ${sources[0]}${more})`);
}
console.log(`Checked ${pages.length} pages: ${broken.size} broken internal links.`);
if (broken.size) process.exitCode = 1;

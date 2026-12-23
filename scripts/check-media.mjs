// Check that every R2 media file mentioned in src/content is published.
//
//   pnpm check:media
//
// Missing files (404) fail the check. Files that can't be checked, because of a
// network problem for example, are listed as warnings.
import fs from 'node:fs/promises';
import path from 'node:path';

const mediaUrl = (process.env.PUBLIC_MEDIA_URL ?? 'https://media.steelwagstaff.info').replace(
  /\/+$/,
  ''
);
const root = path.resolve('src/content');
const concurrency = 16;
// Folders match REMOTE_FOLDERS in src/lib/media.ts.
const frontmatterImage =
  /^image:\s*(["']?)\/?((?:commonplace|blog|music|podcast)-media\/.+?)\1\s*$/m;
const blogImage = /^image:\s*(["']?)\.\/images\/(.+?)\1\s*$/m;
const markdownLink = /\]\(<?\/?((?:commonplace|blog|music|podcast)-media\/[^\s)>]+)/g;
const htmlAttribute = /\s(?:href|src)=(["'])\/?((?:commonplace|blog|music|podcast)-media\/.+?)\1/g;

const references = new Map();
function add(key, file) {
  let clean = key.split(/[?#]/, 1)[0];
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // Not percent-encoded; use it as written.
  }
  if (!references.has(clean)) references.set(clean, file);
}

for (const entry of await fs.readdir(root, { recursive: true })) {
  if (!/\.mdx?$/.test(entry)) continue;
  const text = await fs.readFile(path.join(root, entry), 'utf8');
  const image = text.match(frontmatterImage);
  if (image) add(image[2], entry);
  const relative = text.match(blogImage);
  if (relative) add(`blog-media/${relative[2]}`, entry);
  for (const match of text.matchAll(markdownLink)) add(match[1], entry);
  for (const match of text.matchAll(htmlAttribute)) add(match[2], entry);
}

async function status(key) {
  const url = `${mediaUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
  let result;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(10_000) });
      if (response.ok || response.status === 404) return response.status;
      result = response.status;
    } catch (error) {
      result = error.message;
    }
  }
  return result;
}

const missing = [];
const unknown = [];
const queue = [...references];
async function worker() {
  for (let item = queue.shift(); item; item = queue.shift()) {
    const [key, file] = item;
    const result = await status(key);
    if (result === 404) missing.push(`${key}  (used in ${file})`);
    else if (result !== 200) unknown.push(`${key}: ${result}`);
  }
}
await Promise.all(Array.from({ length: concurrency }, worker));

if (unknown.length) console.warn(`Could not check:\n${unknown.join('\n')}`);
if (missing.length) console.error(`Missing from R2:\n${missing.join('\n')}`);
console.log(
  `Checked ${references.size} media files: ${missing.length} missing, ${unknown.length} unchecked.`
);
if (missing.length || references.size === 0) process.exitCode = 1;

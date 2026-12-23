// Upload local media to the R2 bucket served at media.steelwagstaff.info.
// Only files the public URL doesn't already serve are uploaded, so re-running is cheap.
//
//   pnpm images:upload            upload missing files
//   pnpm images:upload --dry-run  list what would be uploaded
//
// Needs a Wrangler sign-in (`pnpm exec wrangler login`) or CLOUDFLARE_API_TOKEN.
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = process.cwd();
const bucket = process.env.MEDIA_BUCKET ?? 'podcasts';
const mediaUrl = (process.env.PUBLIC_MEDIA_URL ?? 'https://media.steelwagstaff.info').replace(
  /\/+$/,
  ''
);
const folders = ['commonplace-media', 'blog-media', 'music-media', 'podcast-media'];
const dryRun = process.argv.includes('--dry-run');
const concurrency = 6;

const contentTypes = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

async function listFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true }).catch(() => []);
  const nested = await Promise.all(
    entries.map((entry) => {
      const entryPath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
    })
  );
  return nested.flat();
}

function contentTypeFor(key) {
  const match = key.toLowerCase().match(/\.[a-z0-9]+(?=[^.]*$)/);
  return contentTypes[match?.[0]] ?? 'application/octet-stream';
}

async function isPublished(key) {
  const url = `${mediaUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const response = await fetch(url, { method: 'HEAD' });
  return response.ok;
}

async function upload(file, key) {
  await run(
    'pnpm',
    [
      'exec',
      'wrangler',
      'r2',
      'object',
      'put',
      `${bucket}/${key}`,
      '--remote',
      '--file',
      file,
      '--content-type',
      contentTypeFor(key),
      '--cache-control',
      'public, max-age=604800',
    ],
    { env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } }
  );
}

const files = (
  await Promise.all(folders.map((folder) => listFiles(path.join(root, 'public', folder))))
)
  .flat()
  .map((file) => ({
    file,
    key: path.relative(path.join(root, 'public'), file).split(path.sep).join('/'),
  }));

let uploaded = 0;
let present = 0;
const failures = [];
const queue = [...files];

async function worker() {
  for (let item = queue.shift(); item; item = queue.shift()) {
    try {
      if (await isPublished(item.key)) {
        present += 1;
        continue;
      }
      if (dryRun) console.log(`would upload ${item.key}`);
      else await upload(item.file, item.key);
      uploaded += 1;
      if (!dryRun && uploaded % 50 === 0) console.log(`  ${uploaded} uploaded…`);
    } catch (error) {
      failures.push(`${item.key}: ${error.stderr?.trim() || error.message}`);
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));

console.log(
  `Media upload ${dryRun ? '(dry run) ' : ''}complete: ${uploaded} ${dryRun ? 'to upload' : 'uploaded'}, ${present} already published, ${failures.length} failed.`
);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}

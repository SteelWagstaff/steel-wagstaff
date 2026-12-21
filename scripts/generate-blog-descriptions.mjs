#!/usr/bin/env node
/**
 * generate-blog-descriptions.mjs
 * Populates blank 'description' fields in blog post frontmatter using Claude.
 *
 * Usage:
 *   node scripts/generate-blog-descriptions.mjs            # write descriptions
 *   node scripts/generate-blog-descriptions.mjs --dry-run  # list posts, call nothing
 *
 * Requires:
 *   ANTHROPIC_API_KEY in .env or the environment, or an `ant auth login` profile
 *
 * Skips posts that already have a non-empty description.
 * Processes posts with a 200ms delay between API calls to avoid rate limits.
 */

import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import Anthropic from '@anthropic-ai/sdk';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BLOG_DIR = join(__dirname, '../src/content/blog/en');

// Load .env manually (no dotenv dependency needed)
function loadEnv() {
  try {
    const env = readFileSync(join(__dirname, '../.env'), 'utf-8');
    for (const line of env.split('\n')) {
      const [key, ...rest] = line.split('=');
      // Real environment variables win over .env
      if (key && rest.length && process.env[key.trim()] === undefined) {
        process.env[key.trim()] = rest
          .join('=')
          .trim()
          .replace(/^["']|["']$/g, '');
      }
    }
  } catch {
    // .env not found — rely on environment variables
  }
}

loadEnv();

const DRY_RUN = process.argv.includes('--dry-run');
const MAX_LENGTH = 160;

// Resolves ANTHROPIC_API_KEY (from the environment or .env above) or an
// `ant auth login` profile.
const client = new Anthropic();

function extractFrontmatterAndBody(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return null;
  return { frontmatter: match[1], body: match[2] };
}

function hasBlankDescription(frontmatter) {
  return /^description:\s*""?\s*$/m.test(frontmatter);
}

async function generateDescription(title, body) {
  // Truncate body to ~2000 chars to stay within token limits
  const excerpt = body.trim().slice(0, 2000);
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    // A one-sentence summary needs no reasoning; thinking is on by default on
    // this model and would otherwise spend the output budget.
    thinking: { type: 'disabled' },
    output_config: { effort: 'low' },
    messages: [
      {
        role: 'user',
        content: `Write a single sentence (under ${MAX_LENGTH} characters) summarising this blog post. Return only the sentence, no quotes, no explanation.\n\nTitle: ${title}\n\n${excerpt}`,
      },
    ],
  });

  if (message.stop_reason === 'refusal') {
    throw new Error(`model declined (${message.stop_details?.category ?? 'no category'})`);
  }
  if (message.stop_reason === 'max_tokens') {
    throw new Error('reply was cut off at max_tokens');
  }

  const text = message.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim()
    .replace(/^["']|["']$/g, '');
  if (!text) throw new Error('empty reply');
  return fitLength(text);
}

// Trim to MAX_LENGTH at a word boundary, ending with an ellipsis if cut.
function fitLength(text) {
  if (text.length <= MAX_LENGTH) return text;
  const cut = text.slice(0, MAX_LENGTH - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.]+$/, '')}…`;
}

function extractTitle(frontmatter) {
  const match = frontmatter.match(/^title:\s*"(.*)"\s*$/m);
  return match ? match[1].replace(/\\"/g, '"') : '';
}

function updateDescription(frontmatter, description) {
  const escaped = description.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return frontmatter.replace(/^description:\s*""?\s*$/m, `description: "${escaped}"`);
}

async function main() {
  const files = readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'));
  const toProcess = [];

  for (const file of files) {
    const content = readFileSync(join(BLOG_DIR, file), 'utf-8');
    const parsed = extractFrontmatterAndBody(content);
    if (!parsed) continue;
    if (hasBlankDescription(parsed.frontmatter)) {
      toProcess.push({ file, content, ...parsed });
    }
  }

  console.log(`Found ${toProcess.length} posts with blank descriptions`);

  if (DRY_RUN) {
    for (const { file } of toProcess) console.log(`  - ${file}`);
    return;
  }

  let done = 0;
  let failed = 0;

  for (const { file, content, frontmatter, body } of toProcess) {
    const title = extractTitle(frontmatter);
    try {
      const description = await generateDescription(title, body);
      const newFrontmatter = updateDescription(frontmatter, description);
      const newContent = content.replace(frontmatter, newFrontmatter);
      writeFileSync(join(BLOG_DIR, file), newContent, 'utf-8');
      done++;
      console.log(`  ✓ ${file.slice(0, 50)}: "${description.slice(0, 60)}..."`);
    } catch (err) {
      failed++;
      console.warn(`  ✗ ${file}: ${err.message}`);
    }

    // Polite delay between API calls
    await new Promise((r) => setTimeout(r, 200));
  }

  console.log(`\nDone: ${done} descriptions written, ${failed} failed`);
}

main().catch((err) => {
  console.error('❌ Script failed:', err);
  process.exit(1);
});

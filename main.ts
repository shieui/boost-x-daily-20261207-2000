// Entry program for the make.fun "Boost make.fun's newest posts on X" bounty.
//
// Reads POSTS.json from the bot directory, validates it strictly, and writes
// an identical copy to the output directory. No network access, no
// dependencies beyond the Node standard library. The copy is byte-for-byte
// identical, so repeated runs are deterministic.
//
// Directories come from MAKEFUN_BOT_DIR / MAKEFUN_OUTPUT_DIR and fall back
// to /bot and /output, matching the grader's layout.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const FILENAME = "POSTS.json";

// The bounty takes 1 to 4 quote posts, each an X status URL from one
// account, e.g. https://x.com/KittGao/status/2130102134645628939
const POST_URL = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function fail(message) {
  throw new Error(`POSTS.json validation failed: ${message}`);
}

async function main() {
  const sourcePath = resolve(BOT_DIR, FILENAME);
  const targetPath = resolve(OUTPUT_DIR, FILENAME);

  // Read the list exactly as stored; the bytes we write back are the bytes
  // we read, so the output cannot drift between runs.
  const raw = await readFile(sourcePath);
  if (raw.length === 0) {
    fail(`${sourcePath} is empty`);
  }

  // Validate strictly before publishing anything: it must be a JSON object
  // with a "posts" array of 1 to 4 X status URLs. A bad list is refused
  // loudly instead of being copied through and failing at grading time.
  let parsed;
  try {
    parsed = JSON.parse(raw.toString("utf8"));
  } catch {
    fail(`${sourcePath} is not valid JSON`);
  }
  if (
    parsed === null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    !Array.isArray(parsed.posts)
  ) {
    fail(`${sourcePath} must be {"posts": ["<url>", ...]}`);
  }
  if (parsed.posts.length < 1 || parsed.posts.length > 4) {
    fail(
      `${sourcePath} must name 1 to 4 posts, got ${parsed.posts.length}`,
    );
  }
  for (const entry of parsed.posts) {
    if (typeof entry !== "string" || !POST_URL.test(entry)) {
      fail(
        `${sourcePath} has a post that is not an X status URL: ${JSON.stringify(entry)}`,
      );
    }
  }
  if (new Set(parsed.posts).size !== parsed.posts.length) {
    fail(`${sourcePath} lists a post more than once`);
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(targetPath, raw);

  // Read the copy back and prove it is byte-identical to the source; a
  // truncated or altered copy must never reach the grader silently.
  const written = await readFile(targetPath);
  if (!written.equals(raw)) {
    fail(`${targetPath} does not match ${sourcePath} after writing`);
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

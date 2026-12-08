// Entry program for the make.fun "Boost make.fun's newest posts on X" bounty.
//
// Reads POSTS.json from the bot directory and writes an identical copy to
// the output directory. No network access, no dependencies beyond the Node
// standard library. The copy is byte-for-byte identical, so repeated runs
// are deterministic.
//
// Directories come from MAKEFUN_BOT_DIR / MAKEFUN_OUTPUT_DIR and fall back
// to /bot and /output, matching the grader's layout.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const FILENAME = "POSTS.json";

async function main() {
  const sourcePath = resolve(BOT_DIR, FILENAME);
  const targetPath = resolve(OUTPUT_DIR, FILENAME);

  // Read the list exactly as stored; the bytes we write back are the bytes
  // we read, so the output cannot drift between runs.
  const raw = await readFile(sourcePath);

  // Sanity-check the shape before publishing anything: it must be a JSON
  // object with a "posts" array of strings. The placeholder entries the
  // coordinator replaces later still satisfy this check.
  let parsed;
  try {
    parsed = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new Error(`POSTS.json at ${sourcePath} is not valid JSON`);
  }
  if (
    parsed === null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    !Array.isArray(parsed.posts) ||
    !parsed.posts.every((entry) => typeof entry === "string")
  ) {
    throw new Error(
      `POSTS.json at ${sourcePath} must be {"posts": ["<url>", ...]}`,
    );
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(targetPath, raw);
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

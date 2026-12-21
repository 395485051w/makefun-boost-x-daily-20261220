// Boost X entry guard for the 2026-12-20 make.fun round.
//
// The scored entry is the set of quote posts named in POSTS.json.
// This program only vets that list before handing it on: every
// address must be an X status, no status may repeat, and one
// handle must own the whole set. A list that passes is copied
// unchanged into the output directory; anything else stops here.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const listPath = join(botDir, "POSTS.json");

function fail(message: string): never {
  console.error(`POSTS.json problem: ${message}`);
  process.exit(1);
}

let parsed: { posts?: unknown };
try {
  parsed = JSON.parse(readFileSync(listPath, "utf8"));
} catch (err) {
  fail(`cannot read the list (${(err as Error).message})`);
}

if (parsed === null || typeof parsed !== "object") {
  fail("the file should hold an object with a posts list");
}

const posts = parsed.posts;
if (!Array.isArray(posts) || posts.length === 0 || posts.length > 4) {
  fail("the list must name between one and four posts");
}

const addressShape = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;
const handles = new Set<string>();
const statusIds = new Set<string>();

for (const post of posts) {
  if (typeof post !== "string") {
    fail("every entry has to be an address written as text");
  }
  const parts = addressShape.exec(post);
  if (parts === null) {
    fail(`unrecognised post address: ${post}`);
  }
  handles.add(parts[1].toLowerCase());
  if (statusIds.has(parts[2])) {
    fail(`status ${parts[2]} is listed more than once`);
  }
  statusIds.add(parts[2]);
}

if (handles.size !== 1) {
  fail("posts from more than one account are mixed together");
}

mkdirSync(outDir, { recursive: true });
copyFileSync(listPath, join(outDir, "POSTS.json"));

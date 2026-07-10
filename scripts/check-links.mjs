// AUTHORED-BY Claude Fable 5
//
// Zero-dependency (stdlib-only) gate for the walkthrough static site. It verifies two things:
//
//  1. INTERNAL ANCHORS RESOLVE. Every internal href — same-page `#slug` and cross-page
//     `page.html#slug` — points at an `id` that actually exists in the target file, and every
//     referenced local `.html` file exists. A dangling cross-link is the failure mode this repo
//     exists to avoid (the two versions must stay in lockstep), so it is a hard error.
//
//  2. CITATIONS ARE PINNED PERMALINKS. Every github.com `/blob/` URL is a proper permalink
//     pinned to a 40-hex commit SHA (never a branch like `/blob/main/`). This enforces the
//     "every developer claim is SHA-pinned + re-verifiable" discipline mechanically.
//
// It does NOT hit the network (no live 200 check) — that belongs to the accuracy-verify pass.

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** All HTML files in the site root (the pages). */
const htmlFiles = readdirSync(root).filter((f) => f.endsWith(".html"));

/** file -> Set of ids declared in it (`id="..."`). */
const idsByFile = new Map();
/** file -> array of { href } extracted from every `href="..."`. */
const hrefsByFile = new Map();

const ID_RE = /\bid="([^"]+)"/g;
const HREF_RE = /\bhref="([^"]+)"/g;

for (const file of htmlFiles) {
  const html = readFileSync(join(root, file), "utf8");
  const ids = new Set();
  for (const m of html.matchAll(ID_RE)) ids.add(m[1]);
  idsByFile.set(file, ids);
  const hrefs = [];
  for (const m of html.matchAll(HREF_RE)) hrefs.push(m[1]);
  hrefsByFile.set(file, hrefs);
}

const errors = [];
let internalChecked = 0;
let citationChecked = 0;

// A well-formed pinned GitHub blob permalink:
//   https://github.com/<owner>/<repo>/blob/<40-hex-sha>/<path>[#L<n>[-L<n>]]
const BLOB_OK = /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\/[^\s]+$/;
const IS_GITHUB_BLOB = /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\//;

for (const [file, hrefs] of hrefsByFile) {
  for (const href of hrefs) {
    // ---- GitHub blob citations: must be SHA-pinned permalinks ----
    if (IS_GITHUB_BLOB.test(href)) {
      citationChecked++;
      if (!BLOB_OK.test(href)) {
        errors.push(`${file}: citation is not a SHA-pinned blob permalink (branch ref or malformed): ${href}`);
      }
      continue;
    }

    // ---- Other absolute / non-navigational hrefs: skip ----
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;

    // ---- Internal anchors ----
    let targetFile = file;
    let anchor = null;

    if (href.startsWith("#")) {
      anchor = href.slice(1);
    } else {
      const hashIdx = href.indexOf("#");
      const path = hashIdx === -1 ? href : href.slice(0, hashIdx);
      anchor = hashIdx === -1 ? null : href.slice(hashIdx + 1);
      // Only validate local .html targets (relative paths within the site).
      if (!path.endsWith(".html")) continue;
      targetFile = path.replace(/^\.?\//, "");
      if (!existsSync(join(root, targetFile))) {
        errors.push(`${file}: link to missing file "${targetFile}" (href="${href}")`);
        continue;
      }
    }

    if (anchor) {
      internalChecked++;
      const ids = idsByFile.get(targetFile);
      if (!ids || !ids.has(anchor)) {
        errors.push(`${file}: anchor "#${anchor}" not found in ${targetFile} (href="${href}")`);
      }
    }
  }
}

// ---- 3. SCENARIO SPINE: PRESENT EXACTLY ONCE + BYTE-IDENTICAL ON THE REQUIRED PAGES ----
// The two versions must tell the SAME story. Rather than INFER which pages carry the spine (which
// let a page silently drop it by also dropping the marker), the required set is EXPLICIT: each of
// REQUIRED_SPINE_PAGES must contain EXACTLY ONE well-formed `<section class="scenario">…</section>`
// block, and all of them must be byte-for-byte identical. Zero (dropped / renamed / reclassified),
// or more than one (duplicated), on any required page is a hard error. Pages not in the list may
// omit the spine freely.
const REQUIRED_SPINE_PAGES = ["index.html", "developer.html", "enduser.html"];
const SPINE_SECTION_G = /<section class="scenario"[\s\S]*?<\/section>/g;
const spines = [];
for (const file of REQUIRED_SPINE_PAGES) {
  if (!existsSync(join(root, file))) {
    errors.push(`${file}: a REQUIRED_SPINE_PAGES page is missing entirely.`);
    continue;
  }
  const sections = readFileSync(join(root, file), "utf8").match(SPINE_SECTION_G) ?? [];
  if (sections.length !== 1) {
    errors.push(
      `${file}: expected exactly one scenario-spine <section class="scenario"> block, found ` +
      `${sections.length} (a dropped, renamed/reclassified, or duplicated spine on a required page).`,
    );
    continue;
  }
  spines.push({ file, block: sections[0] });
}
if (spines.length > 0) {
  const [{ file: refFile, block: refBlock }] = spines;
  for (const { file, block } of spines.slice(1)) {
    if (block !== refBlock) {
      errors.push(
        `scenario spine in ${file} is NOT byte-identical to ${refFile} — ` +
        `the two versions must embed the same block verbatim.`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error(`check-links: ${errors.length} problem(s) found:\n`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

console.log(
  `check-links: OK — ${htmlFiles.length} pages, ${internalChecked} internal anchors resolved, ` +
  `${citationChecked} GitHub citations verified SHA-pinned, ` +
  `scenario spine identical across ${spines.length} pages.`,
);

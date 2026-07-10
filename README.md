<!-- AUTHORED-BY Claude Fable 5 -->

# Solid Walkthrough

A **two-version walkthrough of how the Solid ecosystem works**, told through one worked
scenario — *Ada shares her Health folder with Dr. Bex, a clinic app asks for more, she approves
exactly what it resolves to, then revokes it, with a receipt trail.*

- **`enduser.html` — for everyone.** Plain language, no jargon, task-oriented: what a pod is, and
  how to sign in, share a folder, review a request, use the browser extension, and take access
  back. *(Section outline shipped; full screenshot-led content is the next follow-up.)*
- **`developer.html` — under the hood.** The same moments, mapped to the **real code** in the
  `@jeswr` Solid app suite: DPoP authentication, WAC enforcement, and — the centrepiece — exactly
  how the access-management tooling is implemented (the ACL/WAC model, `If-Match` compare-and-set
  concurrency, direct-vs-inherited and shared-node splitting, the access-request inbox, the
  CAS-pinned approve/deny pipeline, DPV consent receipts, and how the client UI ↔ server WAC ↔
  extension service-worker gate compose).

The two versions share **identical section slugs** and cross-link both ways ("Under the hood →" /
"← What the user sees"), and both embed the **same scenario spine** verbatim so they cannot drift.

## The accuracy discipline

Every technical claim in `developer.html` is a **GitHub permalink pinned to a 40-character commit
SHA** (never a branch), and each claim was **re-read against that exact commit** before being
written down — the goal is a document that cannot quietly go stale against the code. The pinned
commit per repository is listed at the foot of the developer page. Two repositories are cited at a
**feature branch** (Pod Manager's `integration/feature-completeness`, the extension's
`feat/phase-2-class-grants`); anything not yet merged to `main` is flagged inline rather than
narrated as shipped.

## Viewing it

It is a **zero-dependency static site** — plain semantic HTML, one shared theme-aware stylesheet
(`css/style.css`, light + dark via `prefers-color-scheme`), inline-SVG diagrams, **no framework and
no build step**. Open `index.html` in a browser, or serve the directory with any static server
(e.g. `npx serve .`). It deploys as-is on Vercel (static).

## Gate

```sh
npm run gate     # node scripts/check-links.mjs
```

The gate (stdlib-only Node, no dependencies) verifies that (1) every internal anchor — same-page
`#slug` and cross-page `page.html#slug` — resolves to an `id` that exists in the target file and
every linked local page exists; (2) every GitHub `/blob/` citation is a SHA-pinned permalink, not a
branch reference; and (3) the scenario-spine block is **byte-identical** across every page that
embeds it, so the two versions cannot silently drift apart. It does **not** hit the network; live
200-checking the permalinks belongs to the accuracy-verify follow-up.

## Status / follow-ups

- ✅ Scaffold + **developer version** (this deliverable).
- ⬜ End-user version — full clicks-and-screenshots content.
- ⬜ Accuracy-verify pass — re-read every cited line at its pinned SHA and live-check each permalink.
- ⬜ Vercel deploy + links from the App Store catalog, Pod Manager help, and the Access Manager README.

## License

Text and diagrams: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Part of the
[@jeswr Solid app suite](https://github.com/jeswr).

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal site + blog for Alex Rădulescu. Vite + React 19 + TypeScript SPA, deployed to GitHub Pages.

## The home page redirects

Since 2026-12-18 the home page (`/` and `/ro/`) sends visitors to the company site,
`https://sqaa.eu/` for Romanian and `https://sqaa.eu/en/` otherwise. The inline script at
the end of `<head>` in `index.html` does it, only on the `separatio.github.io` hostname, so
local development still shows the landing page. Blog posts under `/writing` and the CV PDF
stay here and must keep working by direct link.

- The script has to stay after the spa-github-pages one: a deep link arrives from
  `404.html` as `/?/writing/...`.
- It has to stay an inline, blocking script in `<head>`. That is what stops the app from
  loading; in the bundle or deferred, the landing page would flash first.
- Its language rule is a hand copy of `readStoredLang` and `detectPreferredLang` in
  `src/i18n/useI18n.ts`. Change both together.
- Links to the home page are plain `<a>`, never react-router `<Link>`: an in-app
  navigation does not load the page, so the script would not run and the old landing page
  would show.
- `bun tools/redirect-test.mjs dist/index.html` (after `bun run build`) runs the script
  through its cases; run it for `dist/ro/index.html` too.

## Commands

Package manager is **bun** 1.4.4 (never npm, npx, pnpm or yarn) — use `bun run`/`bunx`. Always `bun run build`: a bare `bun build` is bun's own bundler, not this script.

- `bun run dev` — local dev server
- `bun run build` — `tsc` typecheck + Vite build to `dist/`
- `bun run lint` / `bun run format` — ESLint / Prettier (both run on pre-commit via Husky)

**Node stays for the build, on purpose.** `bun run` follows the tools' `#!/usr/bin/env node` shebangs, so Vite runs on the first `node` on PATH. `deploy.yml` pins that to Node 24; bun doesn't enforce `.nvmrc` or `engines`. Node 24 and 26 give identical output. With `bun --bun`, or with no Node on PATH, Vite stringifies its preload helper from bun's transpiled source, so the JS bundle gets different bytes and a new hash. Taking the deploy off Node changes what the live site serves, so make that its own deliberate change.

`package.json` holds the settings that used to be in `pnpm-workspace.yaml`:

- `trustedDependencies` — the only dependencies allowed to run install scripts. An explicit list replaces bun's default allowlist.
- `overrides` — a guard against GHSA-4fh9-h7wg-q85m (unsanitized class attribute). react-markdown and remark-rehype declare `mdast-util-to-hast@^13.0.0`, which already resolves to the patched 13.2.1, so this only stops an older version coming back. Bun applies it to any dependency range that overlaps the `@<13.2.1` selector, not only to vulnerable versions, so those ranges stay rewritten until they move past it. The target is a caret so a re-resolve can't jump to a new major.

`bunfig.toml` sets the isolated linker, which keeps pnpm's strict `node_modules`: an undeclared import fails `tsc` instead of shipping.

## Deploy

CI auto-deploys on push to **`master`** (the default branch — the README's "push to `main`" is stale). Do NOT run `bun run deploy` manually; it's superseded by the GitHub Actions workflow.

## Writing posts

Posts live in `src/writing/posts/*.md`, parsed at build time via `import.meta.glob`. Frontmatter:

```markdown
---
title: COMPILE / DREAM
date: 2026-06-20 # ISO date
slug: compile-dream # URL becomes /writing/<slug>
summary: One-line blurb shown in the post list # optional
draft: true # optional — hides from the published list
---
```

`src/writing/loadPosts.ts` is a deliberately hand-rolled frontmatter parser — do NOT add `gray-matter` (it pulls Node deps that break the browser Vite build). `allPosts` is sorted newest-first and excludes drafts.

## Style

Prettier: no semicolons, single quotes, 2-space indent, ES5 trailing commas. TypeScript strict.

> Run with: Sonnet 5.5 / medium

# Scaffold the game: SvelteKit 3 + Svelte 5 + three.js island

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `README.md`, then `03-architecture.md`). This slice:

> SvelteKit. Svelte 5 using runes exclusively. TypeScript. Three.js … for 3D rendering. Modular game
> simulation independent of the UI framework. … The game must be usable locally during development.

Set up the project and show a sunny, empty island in the browser. There is no gameplay yet.

## Analysis

- Depends on: nothing (first task).
- Affected files: new `package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json`, `src/`,
  `tests/`, `.gitignore`, `.env.example`. The folder layout follows `doc/plan/03-architecture.md` § H
  (create only the folders this task uses).
- Versions on 20 Dec 2026: `@sveltejs/kit` 3.5, `svelte` 5.63, `sv` 1.11, `three` 0.187 (+ `@types/three`),
  `vite` 8, `vitest` 5, `@playwright/test` 1.66, `typescript` 7, `@sveltejs/adapter-node` 6.
  SvelteKit 3 is a new major version: read its migration notes and the `sv create` options first (research-first).

## Implementation Plan

1. `npx sv create` in the repo root: minimal template, TypeScript, Vitest, Playwright, adapter-node. Keep
   `CLAUDE.md` and `doc/`. Set `"version": "0.1.0"` and the name `robotisaar`.
2. Scripts: `dev`, `build`, `start` (`node build`), `check`, `test` (vitest run), `test:e2e`.
3. `src/lib/render/scene.ts`: a framework-free `createRenderer(canvas)` that returns `{ start, stop, dispose }`.
   A 64 × 64 grass island from one `InstancedMesh`, a sand edge, water around it, a sky gradient, a hemisphere
   light and a sun light with soft shadows. Bevelled block geometry and the pastel palette from 03.
4. `src/routes/+page.svelte`: a full-screen canvas. `$effect` starts and disposes the renderer. No other UI.
5. `src/lib/sim/` with an empty `index.ts` and one trivial test, so the folder rule ("no three/svelte in sim")
   can be checked: add an ESLint `no-restricted-imports` rule, or a Vitest test that greps the imports.
6. `.gitignore`: `data/`, `.env`, `build/`, `node_modules/`, `test-results/`. `.env.example` with commented
   keys from `doc/plan/08-parent-and-costs.md`.
7. Playwright config with `use: { channel: 'chrome' }` (the installed Google Chrome, as the dev-kit `verify` skill requires) and
   SwiftShader WebGL flags for headless runs (`--use-angle=swiftshader`), and one
   e2e test: the page loads, the canvas has non-blank pixels, and the console has no errors.
8. Update `CLAUDE.md` › Stack with the real commands.

## Acceptance criteria

- [ ] `npm run dev` shows a lit 3D island with water and sky (screenshot in the Results).
- [ ] `npm run check`, `npm test` and `npm run test:e2e` all pass.
- [ ] `npm run build && npm start` serves the same page on port 3000.
- [ ] A test fails if any file in `src/lib/sim/` imports `three`, `svelte` or `$app/*`.

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (screenshot)

_GitHub issue #2 — end the commit subject with `(#2)`._

## Results

**Summary** — The SvelteKit 3.5 + Svelte 5 (runes) + TypeScript 7 + three.js 0.187 project is set up, and the
browser shows a sunny, empty island: a 64 × 64 layer of bevelled blocks in one `InstancedMesh` (three
pastel grass shades, a sand edge with a gently wavy shore), a sea out to a hazy horizon, a gradient sky dome,
a hemisphere light and a sun with PCF shadows. `src/lib/render/scene.ts` is framework-free:
`createRenderer(canvas)` returns `{ start, stop, dispose }`. The page is one full-screen canvas started
and disposed by `$effect`. `src/lib/sim/` exists, and `tests/sim-purity.test.ts` fails on any
`three`, `svelte` or `$app/*` import there. Playwright runs on the installed Chrome with SwiftShader,
against the production server. Screenshot: `doc/screenshots/002-island.png`.

![island](../screenshots/002-island.png)

**Files changed**

- Created: `package.json`, `package-lock.json`, `vite.config.ts` (kit options live here in SvelteKit 3),
  `tsconfig.json`, `playwright.config.ts`, `.gitignore`, `.npmrc`, `.env.example`, `.prettierrc`,
  `.prettierignore`, `src/app.html`, `src/app.d.ts`, `src/routes/+page.svelte`, `src/lib/render/{scene,island,palette}.ts`,
  `src/lib/sim/index.ts`, `static/favicon.svg`, `tests/sim-purity.test.ts`, `tests/e2e/island.e2e.ts`,
  `doc/screenshots/002-island.png`
- Modified: `CLAUDE.md` (› Stack: real versions, SvelteKit 3 notes, commands, the purity test, secrets)

**Verification**

- `npm run check`: 0 errors, 0 warnings (svelte-check on TS 7.1.2 through `@sveltejs/ts-content-mapper`;
  a deliberate type error planted in `+page.svelte` was reported, so `.svelte` files really are checked).
- `npm test`: 2/2 passed (`tests/sim-purity.test.ts`).
- `npm run test:e2e`: 1/1 passed (`tests/e2e/island.e2e.ts`, 16.9 s, production build on port 4173).
- `npx prettier --check .`: clean.

**Acceptance criteria**

- [x] `npm run dev` shows a lit 3D island with water and sky: `doc/screenshots/002-island.png`, taken from
      `npm run dev` (port 5173) in Chrome with SwiftShader, with 0 console errors.
- [x] `npm run check`, `npm test` and `npm run test:e2e` all pass (see Verification).
- [x] `npm run build && npm start` serves the same page on port 3000: "Listening on http://0.0.0.0:3000",
      `GET /` and `GET /favicon.svg` return 200, and a screenshot of port 3000 was byte-identical to the dev one.
- [x] A test fails if any file in `src/lib/sim/` imports `three`, `svelte` or `$app/*`: a planted
      `src/lib/sim/robots/bad.ts` with `import { Vector3 } from 'three'` failed the test with
      `robots/bad.ts: from 'three'`. A second test checks that every import form is caught (`from`, bare, `import()`, subpaths).

**Deviations**

- **No ESLint.** typescript-eslint supports TypeScript only up to 6.0, and the task pins TS 7. The import
  rule is the Vitest grep test instead, which the plan allowed.
- **Prettier added** (`.prettierrc` with tabs and single quotes, `npm run format`). The dev-kit hook runs
  `npx prettier --write` after every edit, and without a config it mixed styles.
- **Extra dev dependency `@sveltejs/ts-content-mapper`**, which svelte-check needs to read `.svelte` files under TS 7.
- **`PCFShadowMap` with `shadow.radius`**: three r187 removed `PCFSoftShadowMap`.
- **Palette**: 03 names no exact colours, so `src/lib/render/palette.ts` defines the island's pastels. The
  12 building colours are for task 005.
- **Folders**: the Vitest tests sit in `tests/` (so the purity test does not scan itself), and e2e is in `tests/e2e/`.
  `src/lib/sim/index.ts` is empty. The purity test is its one test.
- **Not used**: the `#lib` bare entry (`src/lib/index.ts`), `+layout.svelte` (the favicon is linked in
  `app.html`), `robots.txt` and `.vscode/`.
- **Version** stays `0.1.0`, as the task sets it for the first release, not bumped.
- The build warns that the three.js chunk is over 500 kB (about 130 kB gzipped, as measured in 03). Code-splitting can wait.

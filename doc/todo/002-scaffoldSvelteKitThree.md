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

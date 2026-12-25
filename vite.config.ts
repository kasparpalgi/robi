import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Runes everywhere except in libraries. Can be removed in Svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// An open page asks every minute whether there is a newer game (ui/Newer.svelte).
			version: { pollInterval: 60_000 },
			// adapter-node assumes https without an ORIGIN, so on the home network (plain http, any
			// hostname) the origin check rejects every form. The parent's cookie is SameSite=Strict,
			// which is what protects /vanem from other sites.
			csrf: { trustedOrigins: ['*'] },
			// Nothing leaves the house: the game talks to its own server only.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'connect-src': ['self'],
					'img-src': ['self', 'data:', 'blob:'],
					'style-src': ['self', 'unsafe-inline'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'frame-ancestors': ['none']
				}
			}
		})
	],
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'tests/*.test.ts'],
		expect: { requireAssertions: true },
		coverage: { include: ['src/lib/sim/**/*.ts'], thresholds: { lines: 90 } }
	}
});

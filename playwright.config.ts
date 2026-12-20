import { defineConfig } from '@playwright/test';

// The production server (`npm start`) on a spare port, driven by the installed Google Chrome.
// SwiftShader gives headless Chrome a software WebGL, so three.js renders without a GPU.
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	workers: 1, // software WebGL is slow: tests side by side would starve each other
	webServer: {
		command: 'npm run build && npm start',
		env: { PORT: '4173' },
		url: 'http://localhost:4173'
	},
	use: {
		baseURL: 'http://localhost:4173',
		channel: 'chrome',
		launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
	}
});

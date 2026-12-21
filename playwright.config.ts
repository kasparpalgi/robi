import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// The production server (`npm start`) on a spare port, driven by the installed Google Chrome.
// SwiftShader gives headless Chrome a software WebGL, so three.js renders without a GPU.
// The data folder is also read by the tests (workers inherit the variable).
process.env.ROBI_E2E_DIR ??= mkdtempSync(join(tmpdir(), 'robi-e2e-'));
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	workers: 1, // software WebGL is slow: tests side by side would starve each other
	webServer: {
		command: 'npm run build && npm start',
		// Saves go to a folder of their own.
		env: { PORT: '4173', DATA_DIR: process.env.ROBI_E2E_DIR },
		url: 'http://localhost:4173'
	},
	use: {
		baseURL: 'http://localhost:4173',
		channel: 'chrome',
		launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
	}
});

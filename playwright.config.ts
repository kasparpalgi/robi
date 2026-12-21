import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// The production server (`npm start`) on a spare port, driven by the installed Google Chrome, or by
// Chromium where there is no Chrome. SwiftShader gives it a software WebGL, so three.js renders
// without a GPU. With one, `E2E_GPU=1 npm run test:e2e` takes 2 minutes.
// The data folder is also read by the tests (workers inherit the variable).
process.env.ROBI_E2E_DIR ??= mkdtempSync(join(tmpdir(), 'robi-e2e-'));
const gpu = Boolean(process.env.E2E_GPU);
const chromium = '/usr/bin/chromium';
const browser =
	!existsSync('/opt/google/chrome/chrome') && existsSync(chromium)
		? { executablePath: chromium }
		: { channel: 'chrome' };
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	workers: gpu ? 3 : 1, // software WebGL is slow: tests side by side would starve each other
	fullyParallel: gpu,
	webServer: {
		command: 'npm run build && npm start',
		// Saves go to a folder of their own.
		env: { PORT: '4173', DATA_DIR: process.env.ROBI_E2E_DIR },
		url: 'http://localhost:4173'
	},
	use: {
		baseURL: 'http://localhost:4173',
		launchOptions: {
			...browser,
			args: gpu
				? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
				: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
		}
	}
});

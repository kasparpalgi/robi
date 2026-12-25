import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { defineConfig } from '@playwright/test';

// The production server (`npm start`) on a spare port, driven by the installed Google Chrome, or by
// Chromium where there is no Chrome. SwiftShader gives it a software WebGL, so three.js renders
// without a GPU. With one, `E2E_GPU=1 npm run test:e2e` takes about 5 minutes.
// The data folder is also read by the tests (workers inherit the variable).
process.env.ROBI_E2E_DIR ??= mkdtempSync(join(tmpdir(), 'robi-e2e-'));
const gpu = Boolean(process.env.E2E_GPU);
const chromium = '/usr/bin/chromium';
const browser =
	!existsSync('/opt/google/chrome/chrome') && existsSync(chromium)
		? { executablePath: chromium }
		: { channel: 'chrome' };
// The microphone is a recording of "Kopp, ehita torn!" (Neurokõne), played in a loop. The speech
// recognition is a server of the test's own (tests/e2e/parent.e2e.ts).
const mic = [
	'--use-fake-ui-for-media-stream',
	'--use-fake-device-for-media-stream',
	`--use-file-for-fake-audio-capture=${join(import.meta.dirname, 'tests/fixtures/speech/tower.wav')}`
];
const TWO = /(together|find)\.e2e\.ts$/;
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	workers: gpu ? 3 : 1, // software WebGL is slow: tests side by side would starve each other
	fullyParallel: gpu,
	// An invitation is heard by every page that is open on the server, so the tests that ask somebody go one by one.
	projects: [
		{ name: 'alone', testIgnore: TWO },
		{ name: 'two', testMatch: TWO, workers: 1 }
	],
	webServer: {
		command: 'npm run build && npm start',
		// Saves go to a folder of their own, and `claude` is a script that answers what was recorded.
		env: {
			PORT: '4173',
			PATH: `${join(import.meta.dirname, 'tests/fixtures/bin')}${delimiter}${process.env.PATH}`,
			DATA_DIR: process.env.ROBI_E2E_DIR,
			UTHPC_BASE_URL: 'http://127.0.0.1:4174/v1',
			// Not those of this machine's `.env`: the tests come in without a link, and never make a real issue.
			FAMILY_KEY: '',
			GUEST_KEY: '',
			MAKER_REPO: '',
			FAMILY_LINK: 'https://there.test/tere/f',
			GUEST_LINK: 'https://there.test/tere/g'
		},
		url: 'http://localhost:4173'
	},
	use: {
		baseURL: 'http://localhost:4173',
		launchOptions: {
			...browser,
			args: [
				...mic,
				...(gpu
					? process.platform === 'darwin'
						? ['--use-angle=metal']
						: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
					: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
			]
		}
	}
});

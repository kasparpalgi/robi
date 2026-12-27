import { copyFile, readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// One story in order: the PIN is set once, and the lock test goes last because it locks the page.
test.describe.configure({ mode: 'serial' });

const PIN = '2468';
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);

async function login(page: Page) {
	await page.goto('/vanem');
	const pin = page.getByLabel('PIN', { exact: true });
	if (await pin.isVisible()) {
		await pin.fill(PIN);
		await page.getByRole('button', { name: 'Sisene' }).click();
	}
	await expect(page.getByRole('heading', { name: 'Mänguaeg' })).toBeVisible();
}

/** "Salvesta" in one of the forms of the parent area. */
async function save(page: Page, action: 'save' | 'voice' | 'ai' | 'all' | 'name') {
	const saved = page.waitForResponse((r) => r.url().includes(`?/${action}`));
	const loaded = page.waitForEvent('load'); // a tap on the page before it would be lost
	await page.locator(`form[action^="?/${action}"] button`).click();
	expect((await saved).status()).toBe(200);
	await loaded;
}

test('the security headers and the parent API', async ({ page, request }) => {
	const res = await request.get('/');
	const csp = res.headers()['content-security-policy'];
	expect(csp).toContain("default-src 'self'");
	expect(csp).toContain("connect-src 'self'");
	expect((await request.get('/api/parent/export?id=main')).status()).toBe(401);
	await page.goto('/');
	await expect(page.getByTestId('gear')).toBeVisible(); // the page works under the CSP
});

test('the first visit sets a PIN, the next ones ask for it', async ({ page, browser }) => {
	await page.goto('/vanem');
	await page.getByLabel('PIN', { exact: true }).fill(PIN);
	await page.getByLabel('Veel kord').fill(PIN);
	await page.getByRole('button', { name: 'Salvesta' }).click();
	await expect(page.getByRole('heading', { name: 'Mänguaeg' })).toBeVisible();
	const other = await (await browser.newContext()).newPage();
	await other.goto('/vanem');
	await expect(other.getByRole('button', { name: 'Sisene' })).toBeVisible();
	expect((await page.request.get('/api/parent/export?id=nope-1')).status()).toBe(404); // the cookie works
});

test('a 3-second press on the gear opens the parent area', async ({ page }) => {
	await page.goto('/?test');
	const box = (await page.getByTestId('gear').boundingBox())!;
	await page.mouse.move(box.x + 20, box.y + 20);
	await page.mouse.down();
	await page.waitForTimeout(500);
	await page.mouse.up();
	expect(page.url()).not.toContain('vanem');
	await page.mouse.move(box.x + 20, box.y + 20);
	await page.mouse.down();
	await page.waitForURL('**/vanem', { timeout: 20_000 }); // 3 seconds, and a slow machine's page load
});

test('the parent chooses how hard the races are, and the next one is', async ({ page }) => {
	test.setTimeout(180_000);
	await login(page);
	const level = page.getByLabel('Võistluste raskus');
	await expect(level).toHaveValue('0');
	await level.selectOption('2');
	await save(page, 'save');
	await page.reload();
	await expect(level).toHaveValue('2');
	const name = `e2e-${Math.random().toString(36).slice(2, 8)}`;
	await page.goto(`/?test&clock=1&world=${name}`); // `clock`: with the parent's settings
	await page.waitForFunction(() => window.robi?.world);
	for (const kind of ['tower', 'chest']) {
		await page.getByTestId('race-button').click();
		if (kind !== 'tower') await page.getByTestId(`race-${kind}`).click();
		await page.getByTestId('race-start').click();
		expect(
			await page.evaluate(() => [window.robi.world.race?.kind, window.robi.world.race?.level])
		).toEqual([kind, 2]);
		await page.getByTestId('race-leave').click();
	}
});

test('the parent turns learning to read on, and the game knows', async ({ page }) => {
	await login(page);
	const reading = async () =>
		(await (await page.request.get('/api/play')).json()).children[0].reading;
	expect(await reading()).toBe(false);
	await page.getByLabel('Lugema õppimine').check();
	await save(page, 'save');
	expect(await reading()).toBe(true);
	await page.reload();
	await expect(page.getByTestId('letters')).toContainText('Veel ees');
	await expect(page.getByTestId('letter-idea')).toContainText('Sel nädalal koos');
	await page.getByTestId('letters').scrollIntoViewIfNeeded();
	await page.screenshot({ path: 'test-results/vanem-letters.png' });
	await page.getByLabel('Lugema õppimine').uncheck();
	await save(page, 'save');
	expect(await reading()).toBe(false);
});

test('the parent finds the links to the game on the internet, and what the child can say', async ({
	page,
	context
}) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await login(page);
	await expect(page.getByRole('link', { name: 'Ava see siin' })).toHaveAttribute(
		'href',
		'https://there.test/tere/f'
	);
	for (const [name, link] of [
		['Kopeeri oma pere link', 'https://there.test/tere/f'],
		['Kopeeri külalise link', 'https://there.test/tere/g']
	]) {
		await page.getByRole('button', { name }).click();
		await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(link);
	}
	await page.getByText('Mida laps öelda saab').click();
	await expect(page.getByText('See auto oskab ka ujuda')).toBeVisible();
	await page.setViewportSize({ width: 800, height: 1500 });
	await page.getByRole('heading', { name: 'Kutsu mängima' }).evaluate((h) => h.scrollIntoView());
	await page.screenshot({ path: 'test-results/vanem-links.png' });
});

test('the parent lets one child change the game itself, and off again', async ({ page }) => {
	await login(page);
	const maker = async () => (await (await page.request.get('/api/play')).json()).children[0].maker;
	expect(await maker()).toBe(false); // nobody has it before
	const box = page.getByLabel('Võib muuta mängu ennast');
	await box.check();
	await save(page, 'save');
	expect(await maker()).toBe(true);
	await box.uncheck();
	await save(page, 'save');
	expect(await maker()).toBe(false);
});

test('a 1-minute session ends with a sunset, a save and pictures of what was built', async ({
	page
}) => {
	test.setTimeout(180_000);
	await login(page);
	await page.getByLabel('Üks mäng (min)').fill('1');
	await save(page, 'save');
	await page.reload();
	await expect(page.getByLabel('Üks mäng (min)')).toHaveValue('1');
	const name = `e2e-${Math.random().toString(36).slice(2, 8)}`;
	await page.goto(`/?test&clock=3&world=${name}`); // the minute takes 20 seconds
	await page.waitForFunction(() => window.robi?.world);
	// 2 minutes before the end, which is now: the sun sets and Kopp says so.
	await expect(page.getByTestId('bubble')).toContainText('Päike läheb looja');
	await page.getByTestId('build-button').click();
	const { width, height } = page.viewportSize()!;
	for (let spot = 0; (await blocks(page)) === 0; spot++) {
		expect(spot).toBeLessThan(20);
		await page.mouse.click(width * 0.5 + (spot % 5) * 40 - 80, height * 0.62);
		await page.waitForTimeout(150);
	}
	await expect(page.getByTestId('session-end')).toBeVisible({ timeout: 60_000 });
	await page.waitForTimeout(1500);
	await page.screenshot({ path: 'test-results/session-end.png' });
	await expect(page.getByTestId('photo')).not.toHaveCount(0);
	await expect(page.getByTestId('session-end')).toContainText('Head ööd, saar!');
	await expect(page.getByTestId('session-end')).not.toContainText(/\d/); // no countdown numbers
	await expect(page.getByRole('button')).toHaveCount(1); // only the gear
	expect(await page.evaluate(() => window.robi.world.robots.every((r) => !r.queue.length))).toBe(
		true
	); // home
	await login(page);
	await page.getByLabel('Üks mäng (min)').fill('15');
	await save(page, 'save');
	await page.goto(`/?test&world=${name}`); // saved before the pictures came
	await page.waitForFunction(() => window.robi?.world);
	expect(await blocks(page)).toBe(1);
});

test('with two children the game begins with their faces, and one tap starts it', async ({
	page
}) => {
	test.setTimeout(180_000);
	const game = `/?test&clock=0.001&world=e2e-${Math.random().toString(36).slice(2, 8)}`;
	const avatar = () => page.evaluate(() => window.robi.world.players.get('p1')!.avatar);
	const face = { look: 4, color: 2 };
	await page.goto(game);
	await page.waitForFunction(() => window.robi?.world); // one child: nothing to choose
	expect(await avatar()).not.toEqual(face);

	await login(page);
	await page.getByRole('button', { name: 'Lisa mängija' }).click();
	await page.getByTestId('avatar-color-2').click();
	await page.getByTestId('avatar-look-4').click();
	await page.getByTestId('child-k2').click();
	await expect(page.getByTestId('child-k2')).toHaveAttribute('aria-current', 'true');
	const level = page.getByLabel('Võistluste raskus');
	await expect(level).toHaveValue('0');
	await level.selectOption('1');
	await save(page, 'save');
	await expect(level).toHaveValue('1'); // still the same child
	await expect(page.getByTestId('child-k1').locator('img')).toBeVisible();
	await page.screenshot({ path: 'test-results/vanem-children.png' });
	const name = page.getByLabel('Nimi');
	await name.fill('Mari!');
	await page.getByRole('button', { name: 'Salvesta nimi' }).click();
	await expect(page.getByRole('alert')).toContainText('Nimes on kuni 12');
	await page.goto('/vanem?laps=k2');
	await name.fill(' Mari ');
	await save(page, 'name');
	await expect(page.getByTestId('child-k2')).toContainText('Mari');
	await page.screenshot({ path: 'test-results/vanem-children.png' });
	await page.getByTestId('child-k1').click();
	await expect(level).toHaveValue('2'); // from the test above
	await expect(name).toHaveValue('');

	await page.goto(game);
	await expect(page.getByTestId('who-k1')).toBeVisible();
	await expect(page.getByTestId('who-k2')).toHaveText('Mari');
	await page.screenshot({ path: 'test-results/who-plays.png' });
	await page.getByTestId('who-k2').click();
	await page.waitForFunction(() => window.robi?.world);
	await expect(page.getByTestId('who-plays')).toHaveCount(0);
	expect(await avatar()).toEqual(face);
	await page.waitForTimeout(3000); // the camera lands
	await page.screenshot({ path: 'test-results/name-tag.png' });
	await page.getByTestId('race-button').click();
	await page.getByTestId('race-start').click();
	expect(await page.evaluate(() => window.robi.world.race?.level)).toBe(1);
});

test('on a slow connection "Eemalda mängija" waits, and asks about the child that was tapped', async ({
	page
}) => {
	await login(page);
	await page.route(/\.js$|__data\.json/, async (route) => {
		await new Promise((done) => setTimeout(done, 1000));
		await route.continue();
	});
	const remove = page.getByRole('button', { name: 'Eemalda mängija' });
	const sure = page.getByRole('button', { name: 'Jah, eemalda' });
	await page.reload({ waitUntil: 'commit' });
	await remove.click(); // the scripts are still on the way
	await expect(sure).toBeVisible();
	await page.getByTestId('child-k2').click();
	await expect(sure).toBeDisabled(); // it is still about the first one
	await remove.click();
	await expect(sure).toBeVisible();
	await expect(page.getByTestId('child-k2')).toHaveAttribute('aria-current', 'true');
	await page.getByRole('button', { name: 'Ei', exact: true }).click();
	await expect(remove).toBeVisible();
});

test('when the time of one child is up, the other one plays on', async ({ browser }) => {
	test.setTimeout(300_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 8)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [first, second] = [await one.newPage(), await two.newPage()];
	await login(first);
	await first.getByLabel('Üks mäng (min)').fill('1'); // the first child's
	await save(first, 'save');
	const start = async (page: Page, child: string, clock: number) => {
		await page.goto(`/?test&together&clock=${clock}&world=${world}`);
		await page.getByTestId(`who-${child}`).click();
		await page.waitForFunction(() => window.robi?.world, null, { timeout: 60_000 });
	};
	await start(first, 'k1', 1.2);
	await start(second, 'k2', 0.001);
	const players = () => second.evaluate(() => [...window.robi.world.players.values()]);
	expect((await players()).map((p) => p.avatar)).toContainEqual({ look: 4, color: 2 });
	expect(await players()).toHaveLength(2);

	await expect(first.getByTestId('session-end')).toBeVisible({ timeout: 120_000 });
	await expect(second.getByTestId('build-button')).toBeVisible();
	await expect(second.getByTestId('session-end')).toHaveCount(0);
	const place = { t: 'placeBlock', at: [12, 20, 10], block: 5 };
	expect((await second.evaluate((c) => window.robi.apply(c), place)).ok).toBe(true);
	await expect.poll(() => blocks(second)).toBe(1);
	await second.screenshot({ path: 'test-results/plays-on.png' });
	const stored = () =>
		readFile(join(process.env.ROBI_E2E_DIR!, 'worlds', world, 'world.json'), 'utf8').then(
			(t) => (JSON.parse(t) as { blocks: string }).blocks
		);
	const empty = await stored();
	await second.evaluate(() => window.robi.save()); // the island is the second one's now
	await expect.poll(stored).not.toBe(empty);
	await two.close();

	// One child again, as the rest of this file expects.
	await login(first);
	await first.getByLabel('Üks mäng (min)').fill('15');
	await save(first, 'save');
	await first.getByTestId('child-k2').click();
	await first.getByRole('button', { name: 'Eemalda mängija' }).click();
	await first.getByRole('button', { name: 'Jah, eemalda' }).click();
	await expect(first.getByTestId('child-k2')).toHaveCount(0);
	await one.close();
});

test('"Alusta tutvustust uuesti" plays the intro again on the world the game opens', async ({
	page
}) => {
	test.setTimeout(120_000);
	const root = join(process.env.ROBI_E2E_DIR!, 'worlds', 'main', 'world.json');
	const intro = () =>
		readFile(root, 'utf8').then(
			(t) => JSON.stringify(JSON.parse(t).intro),
			() => 'none'
		);
	await page.goto('/'); // the game stores a new world at once
	await expect.poll(intro, { timeout: 30_000 }).not.toBe('none');
	await login(page);
	await page.getByRole('button', { name: 'Alusta tutvustust uuesti' }).click();
	await expect(page.getByRole('status')).toBeVisible();
	expect(await intro()).toBe(JSON.stringify({ step: 'avatar', base: 0 }));
	await page.goto('/');
	await expect(page.getByTestId('avatar-picker')).toBeVisible({ timeout: 30_000 });
});

test("restoring yesterday's snapshot brings that world back", async ({ page }) => {
	test.setTimeout(120_000); // three page loads and four saves
	const name = `e2e-${Math.random().toString(36).slice(2, 8)}`;
	const build = (x: number) =>
		page.evaluate((dx) => {
			const [px, , pz] = window.robi.world.players.get('p1')!.pos;
			return window.robi.apply({
				t: 'placeBlock',
				at: [Math.floor(px) + dx, 3, Math.floor(pz)],
				block: 5
			});
		}, x);
	const root = join(process.env.ROBI_E2E_DIR!, 'worlds', name);
	await page.goto(`/?test&world=${name}`);
	await page.waitForFunction(() => window.robi?.world);
	const stored = () =>
		readFile(join(root, 'world.json'), 'utf8').then(
			(t) => (JSON.parse(t) as { blocks: string }).blocks,
			() => ''
		);
	await expect.poll(stored).not.toBe(''); // the new world is stored at once
	const empty = await stored();
	await build(2);
	await page.evaluate(() => window.robi.save());
	// Yesterday's copy: the world with one block.
	await expect.poll(stored).not.toBe(empty);
	const one = await stored();
	await copyFile(join(root, 'world.json'), join(root, 'snapshots', '2020-01-01.json'));
	await build(3);
	await page.evaluate(() => window.robi.save());
	await expect.poll(stored).not.toBe(one);
	await login(page);
	await page.goto(`/vanem?world=${name}`);
	await page.getByRole('button', { name: 'Taasta' }).last().click();
	await page.getByRole('button', { name: 'Jah, taasta' }).click();
	await expect.poll(stored).toBe(one);
	await page.goto(`/?test&world=${name}`);
	await page.waitForFunction(() => window.robi?.world);
	expect(await blocks(page)).toBe(1);
});

/** A speech-to-text server for the test: it answers `text`, and keeps the size of each recording. */
async function speechServer(text: string) {
	const heard: number[] = [];
	const server = createServer((req, res) => {
		const parts: Buffer[] = [];
		req.on('data', (d) => parts.push(d));
		req.on('end', () => {
			const body = Buffer.concat(parts);
			const at = body.indexOf('RIFF');
			heard.push(at < 0 ? 0 : body.readUInt32LE(at + 40)); // bytes of sound
			res.setHeader('content-type', 'application/json').end(JSON.stringify({ text }));
		});
	});
	await new Promise<void>((done) => server.listen(4174, '127.0.0.1', done));
	return { heard, close: () => server.close() };
}
/** Holds 🎤 until the ring shows, and `ms` longer. */
async function talk(page: Page, ms: number) {
	const button = page.getByTestId('talk-button');
	const box = (await button.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await expect(button).toHaveClass(/on/);
	await page.waitForTimeout(ms);
	await page.mouse.up();
}
const audioFiles = async () =>
	(await readdir(process.env.ROBI_E2E_DIR!, { recursive: true })).filter((f) =>
		/\.(wav|webm|ogg|mp4)$/.test(f)
	);
const BYTES_A_SECOND = 32_000;

test('the child records the wishes, and the services are compared on them', async ({ page }) => {
	test.setTimeout(60_000);
	expect((await page.request.put('/api/parent/samples?id=tower', { data: 'x' })).status()).toBe(
		401
	);
	await page.goto('/vanem/haal');
	await page.waitForURL('**/vanem'); // the PIN first
	await login(page);
	await page.getByRole('link', { name: 'näited' }).click();
	await expect(page.getByTestId('wish')).toHaveText('„Kopp, ehita torn!“');
	const asked = page.waitForRequest('**/voice/ui.sayNow.ogg');
	await page.getByTestId('record').click();
	await asked;
	await expect(page.getByTestId('record')).toContainText('Räägi');
	// Nobody presses stop: it ends by itself, after a pause or at the longest recording.
	await expect(page.getByTestId('mine')).toBeVisible({ timeout: 15_000 });
	await expect(page.getByTestId('stars')).toContainText('⭐');
	await page.screenshot({ path: 'test-results/samples.png' });
	expect(await audioFiles()).toEqual([join('stt-samples', 'tower.wav')]);

	const speech = await speechServer('Kop ehita torm.');
	await page.getByRole('button', { name: 'Võrdle' }).click();
	const row = page.getByTestId('scores').getByRole('row').nth(1);
	await expect(row).toContainText('1 / 1'); // two words are wrong, but the order is right
	await expect(row).toContainText('67%');
	speech.close();
	expect(speech.heard[0]).toBeGreaterThan(BYTES_A_SECOND);
	await page.getByRole('button', { name: 'Kustuta' }).click();
	await expect(page.getByTestId('stars')).not.toContainText('⭐');
	expect(await audioFiles()).toEqual([]);
});

test('🎤 is there only when the parent turns it on, and "Kopp, ehita torn" builds a tower', async ({
	page
}) => {
	test.setTimeout(300_000);
	const game = `/?test&clock=0.001&world=e2e-${Math.random().toString(36).slice(2, 8)}`;
	await page.goto(game);
	await expect(page.getByTestId('face-kopp')).toBeVisible();
	await expect(page.getByTestId('talk-button')).toHaveCount(0);
	expect((await page.request.post('/api/stt', { data: Buffer.alloc(50) })).status()).toBe(403);

	await login(page);
	await page.getByLabel('Kes kuulab').selectOption('uthpc');
	await page.getByLabel('Laps saab robotitega rääkida').check();
	await save(page, 'voice');
	const speech = await speechServer('Kopp, ehita torn.');
	await page.goto(game);
	await page.waitForFunction(() => Object.keys(window.robi?.view.thumbs ?? {}).length > 0);
	await talk(page, 1500);
	await expect(page.getByTestId('sentence')).toHaveText('Kopp ehitab torni.');
	await page.screenshot({ path: 'test-results/talk-readback.png' });
	expect(speech.heard[0]).toBeGreaterThan(BYTES_A_SECOND);
	expect(await blocks(page)).toBe(0); // nothing before ✔
	await page.getByTestId('builder-ok').click();
	await page.getByTestId('preview-ok').click();
	await expect.poll(() => blocks(page), { timeout: 200_000 }).toBeGreaterThan(20);
	speech.close();
	expect(await audioFiles()).toEqual([]); // the recording was only passed on

	// The speech server is away: Kopp says so, and after the second time the pictures open.
	await talk(page, 800);
	await expect(page.getByTestId('bubble')).toContainText('ei õnnestunud', {
		timeout: 15_000 // Piilu may be in the middle of a line
	});
	await expect(page.getByTestId('builder')).toHaveCount(0);
	await talk(page, 800);
	await expect(page.getByTestId('robot-kopp')).toBeVisible();

	await login(page);
	await page.getByLabel('Laps saab robotitega rääkida').uncheck();
	await save(page, 'voice');
	await page.goto(game);
	await expect(page.getByTestId('face-kopp')).toBeVisible();
	await expect(page.getByTestId('talk-button')).toHaveCount(0);
});

test('with the AI on, ✨ is in the builder, and a wish typed in the parent area is offered in the game', async ({
	page
}) => {
	test.setTimeout(180_000);
	const game = `/?test&clock=0.001&world=e2e-${Math.random().toString(36).slice(2, 8)}`;
	await login(page);
	await expect(page.getByRole('heading', { name: 'Kirjuta lapse soov' })).toHaveCount(0);
	await page.getByLabel('Režiim').selectOption('solo');
	await save(page, 'ai');
	await page.getByLabel('Soov').fill('Ma tahan lendavat autot');
	await page.screenshot({ path: 'test-results/parent-ai.png', fullPage: true });
	await page.route('**/api/tts?*', (r) =>
		r.fulfill({ path: 'tests/fixtures/speech/tower.wav', contentType: 'audio/wav' })
	);
	await page.getByRole('button', { name: 'Saada mängu' }).click();
	await page.waitForURL((u) => u.pathname === '/');
	await page.goto(game); // the main world is in its first five minutes: the wish waits for this one
	await expect(page.getByTestId('preview-ok')).toBeVisible({ timeout: 30_000 });
	await expect(page.getByTestId('bubble')).toContainText('Kas ehitan sulle raketi?', {
		timeout: 15_000
	});
	await page.getByTestId('preview-cancel').click();
	await page.getByTestId('face-tilk').click();
	await expect(page.getByTestId('wish')).toBeVisible();

	await login(page);
	await expect(page.getByTestId('spent')).toHaveText('$0.0000'); // the subscription
	await expect(page.locator('table')).toContainText('Ma tahan lendavat autot');
	await page.getByLabel('Režiim').selectOption('off');
	await save(page, 'ai');
	await page.goto(game);
	await page.getByTestId('face-tilk').click();
	await expect(page.getByTestId('job-plant')).toBeVisible();
	await expect(page.getByTestId('wish')).toHaveCount(0);
});

/** On the island that others play on too. `visit`: with the link for guests. */
async function openTogether(page: Page, world: string, errors: string[], visit = '') {
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(`/?test&life&together&world=${world}${visit}`);
	if (visit) await page.getByTestId('avatar-look-4').click({ timeout: LATER });
	await page.waitForFunction(() => window.robi?.view.thumbs.quest);
}
const LATER = 60_000;

test('the parent allows it and the child says ✔: a guest washes the animals on the island, and can change nothing else', async ({
	page: parent,
	browser
}) => {
	test.setTimeout(400_000);
	const phone = { width: 740, height: 360 };
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext({ viewport: phone })];
	const [child, guest] = [await one.newPage(), await two.newPage()];
	const errors: string[] = [];
	await openTogether(child, world, errors);
	await openTogether(guest, world, errors, '&visit');
	await expect(guest.getByTestId('race-button')).toBeVisible();
	await expect(guest.getByTestId('door-button')).toHaveCount(0); // off, until the parent says so

	const allowed = parent.getByLabel('Külaline võib saarel kaasa mängida');
	await login(parent);
	await expect(allowed).not.toBeChecked();
	await allowed.check();
	await save(parent, 'all');
	await expect(allowed).toBeChecked();

	await guest.getByTestId('door-button').click({ timeout: LATER });
	await expect(guest.getByTestId('door-waiting')).toBeVisible();
	await expect(child.getByTestId('door-card')).toBeVisible();
	await guest.screenshot({ path: 'test-results/guest/waiting.png' });
	await child.screenshot({ path: 'test-results/guest/knock.png' });
	await child.getByTestId('door-yes').click();
	for (const page of [child, guest])
		await expect
			.poll(() => page.evaluate(() => [...window.robi.world.players.keys()]), { timeout: LATER })
			.toEqual(['p1', 'p2']);
	await expect(child.getByTestId('door-card')).toHaveCount(0);
	await expect(guest.getByTestId('door-waiting')).toHaveCount(0);
	for (const id of ['build-button', 'catalog-button', 'face-kopp', 'undo-button', 'stop-button'])
		await expect(guest.getByTestId(id)).toHaveCount(0);

	// By hand: the server does not pass it on.
	await guest.evaluate(() => {
		void window.robi.apply({ t: 'placeBlock', at: [10, 20, 10], block: 5 });
		void window.robi.apply({ t: 'startQuest' });
	});
	await guest.getByTestId('race-button').click();
	await expect(guest.getByTestId('race-tower')).toBeVisible();
	await expect(guest.getByTestId('quest-card')).toHaveCount(0); // the child begins it
	await guest.getByTestId('challenge-close').click();

	await child.getByTestId('race-button').click();
	await child.getByTestId('quest-card').click();
	await child.getByTestId('quest-card').click();
	for (const page of [child, guest])
		await expect(page.getByTestId('quest')).toHaveAttribute('data-step', 'find', {
			timeout: LATER
		});
	await expect(guest.getByTestId('quest-leave')).toHaveCount(0);
	const washed = async () => {
		if (!(await guest.evaluate(() => window.robi.view.quest?.washes)))
			await guest
				.getByTestId('quest-wash')
				.click({ timeout: 2000 })
				.catch(() => {});
		return child.evaluate(() => window.robi.world.quest!.animals.filter((a) => a.by).length);
	};
	await expect.poll(washed, { timeout: 200_000, intervals: [300] }).toBeGreaterThan(0);
	const friends = (page: Page) => page.evaluate(() => window.robi.world.album.friends.length);
	await expect.poll(() => friends(guest), { timeout: LATER }).toBeGreaterThan(0);
	for (const page of [child, guest]) expect(await blocks(page)).toBe(0);
	await guest.screenshot({ path: 'test-results/guest/playing.png' });

	// The child goes, and the guest looks at the island by itself again.
	await child.close();
	await expect(guest.getByTestId('race-button')).toBeVisible();
	await expect
		.poll(() => guest.evaluate(() => window.robi.world.players.get('p1')?.away), { timeout: LATER })
		.toBe(true);

	// With four on the island there are six animals, and the king: the strip still fits a phone.
	await guest.evaluate(() => {
		const quest = window.robi.world.quest!;
		const [one] = quest.animals;
		const kinds = ['cat', 'pig', 'bunny', 'fox', 'hedgehog', 'penguin'];
		quest.animals = kinds.map((kind, i) => ({ ...one, id: `friend-${kind}`, kind, jam: i % 2 }));
		quest.king = Object.assign(
			{ pos: [32.5, 3, 32.5], jam: 6, hop: null },
			{ most: 10, rest: 1e6 }
		);
	});
	for (const size of [phone, { width: 360, height: 740 }]) {
		await guest.setViewportSize(size);
		await expect(guest.getByTestId('quest-king')).toBeVisible();
		await guest.waitForTimeout(300);
		await guest.screenshot({ path: `test-results/guest/strip-${size.width}.png` });
		const strip = (await guest.getByTestId('quest').boundingBox())!;
		const wash = (await guest.getByTestId('quest-wash').boundingBox())!;
		expect(strip.x + strip.width).toBeLessThanOrEqual(size.width);
		expect(strip.y + strip.height).toBeLessThan(wash.y);
	}

	await allowed.uncheck();
	await save(parent, 'all');
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});

test('five wrong PINs lock the parent area', async ({ browser }) => {
	const page = await (await browser.newContext()).newPage();
	await page.goto('/vanem');
	for (let i = 0; i < 5; i++) {
		await page.getByLabel('PIN', { exact: true }).fill('0000');
		await page.getByRole('button', { name: 'Sisene' }).click();
		await expect(page.getByRole('alert')).toBeVisible();
	}
	await page.getByLabel('PIN', { exact: true }).fill(PIN); // the right one does not help now
	await page.getByRole('button', { name: 'Sisene' }).click();
	await expect(page.getByRole('alert')).toContainText('Liiga palju');
	await expect(page.getByRole('heading', { name: 'Mänguaeg' })).toHaveCount(0);
});

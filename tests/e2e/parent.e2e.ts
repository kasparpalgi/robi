import { copyFile, readFile } from 'node:fs/promises';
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
	await page.waitForURL('**/vanem', { timeout: 6000 });
});

test('a 1-minute session ends with a sunset, a save and pictures of what was built', async ({
	page
}) => {
	test.setTimeout(180_000);
	await login(page);
	await page.getByLabel('Üks mäng (min)').fill('1');
	await page.getByRole('button', { name: 'Salvesta' }).click();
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
	await page.getByRole('button', { name: 'Salvesta' }).click();
	await page.goto(`/?test&world=${name}`); // saved before the pictures came
	await page.waitForFunction(() => window.robi?.world);
	expect(await blocks(page)).toBe(1);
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
			const [px, , pz] = window.robi.world.player.pos;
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

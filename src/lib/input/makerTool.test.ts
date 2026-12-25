import { beforeEach, describe, expect, it, vi } from 'vitest';
import { closePanels, view } from '#lib/game.svelte.ts';
import { createMakerTool } from './makerTool.ts';

const WAV = new Blob(['RIFF']);
beforeEach(() => closePanels());

function setup(answers: Record<string, unknown>) {
	const sent: [string, unknown][] = [];
	const say = vi.fn();
	const tool = createMakerTool({
		who: 'k2',
		say,
		fetch: (async (url: string, { method = 'GET', body }: RequestInit = {}) => {
			const key = `${method} ${url}`;
			sent.push([key, typeof body === 'string' ? JSON.parse(body) : null]);
			const answer = answers[key];
			return answer === undefined
				? new Response(null, { status: 500 })
				: new Response(JSON.stringify(answer));
		}) as typeof fetch
	});
	return { tool, say, sent };
}
const OFFER = { id: 'x', title: 'Turbonupp' };
const TALK = {
	'GET /api/maker': [],
	'POST /api/maker': { say: ['Vrumm!', 'Teeme?'], offer: OFFER }
};

describe('the 🛠️ card', () => {
	it('answers what was said, and offers a task', async () => {
		const { tool, say, sent } = setup({ ...TALK, 'POST /api/stt': { text: 'Pane turbo' } });
		tool.open();
		await tool.heard(WAV);
		expect(view.making).toMatchObject({
			said: [
				{ by: 'child', text: 'Pane turbo' },
				{ by: 'kopp', text: 'Vrumm! Teeme?' }
			],
			offer: OFFER,
			busy: false
		});
		expect(say).toHaveBeenLastCalledWith('Vrumm!', 'Teeme?');
		expect(sent.at(-1)).toEqual([
			'POST /api/maker',
			{ who: 'k2', said: [{ by: 'child', text: 'Pane turbo' }] }
		]);
	});

	it('sends ✔ with the id, and drops the task with ✖', async () => {
		const { tool, say, sent } = setup({ ...TALK, 'PUT /api/maker': { line: 'kopp.makerSent' } });
		tool.open();
		await tool.ask('Pane turbo');
		await tool.yes();
		expect(sent).toContainEqual(['PUT /api/maker', { who: 'k2', id: 'x' }]);
		expect(say).toHaveBeenLastCalledWith('kopp.makerSent');
		expect(view.making?.offer).toBe(null);
		await tool.ask('Pane turbo');
		tool.no();
		expect(view.making?.offer).toBe(null);
	});

	it('keeps the task for another ✔ when it could not be sent', async () => {
		const { tool, say } = setup({ ...TALK, 'PUT /api/maker': { line: 'kopp.failed' } });
		tool.open();
		await tool.ask('Pane turbo');
		await tool.yes();
		expect(say).toHaveBeenLastCalledWith('kopp.failed');
		expect(view.making?.offer).toEqual(OFFER);
	});

	it('says so when it heard nothing, or the server is away', async () => {
		const { tool, say } = setup({ 'GET /api/maker': [], 'POST /api/stt': { text: '' } });
		tool.open();
		await tool.heard(null);
		expect(say).toHaveBeenLastCalledWith('kopp.holdToTalk');
		await tool.heard(WAV);
		expect(say).toHaveBeenLastCalledWith('kopp.notUnderstood');
		await tool.ask('Tere');
		expect(say).toHaveBeenLastCalledWith('kopp.failed');
		expect(view.making?.busy).toBe(false);
	});

	it('drops an answer that comes after the card is shut', async () => {
		const { tool, say } = setup(TALK);
		tool.open();
		const answer = tool.ask('Pane turbo');
		closePanels();
		await answer;
		expect(view.making).toBe(null);
		expect(say).toHaveBeenCalledTimes(1); // only the hello
	});
});

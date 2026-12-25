import { render } from 'svelte/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { closePanels, view } from '#lib/game.svelte.ts';
import CommandBuilder from './CommandBuilder.svelte';

type Chosen = Partial<NonNullable<typeof view.order>>;
/** The test ids on the page with this much chosen. */
function shown(chosen: Chosen) {
	view.order = { robot: null, job: null, thing: null, near: null, params: {}, ...chosen };
	const { body } = render(CommandBuilder, { props: { start: () => {}, row: () => {} } });
	const ids = [...body.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]);
	return { body, cards: ids.filter((id) => /^(robot|job|thing)-/.test(id)), ids };
}

describe('the command builder', () => {
	beforeEach(closePanels);

	it('starts with the three robots', () => {
		expect(shown({}).cards).toEqual(['robot-kopp', 'robot-tilk', 'robot-piilu']);
	});

	it('shows only the jobs that robot can do', () => {
		expect(shown({ robot: 'kopp' }).cards).toEqual(['job-build', 'job-transport', 'job-come']);
		expect(shown({ robot: 'tilk' }).cards).toEqual([
			'job-plant',
			'job-water',
			'job-harvest',
			'job-come'
		]);
		expect(shown({ robot: 'piilu' }).cards).toEqual(['job-explore', 'job-transport', 'job-come']);
	});

	it('offers 🤝 only to a robot that can help right now', () => {
		view.helpers = ['tilk'];
		expect(shown({ robot: 'tilk' }).cards).toContain('job-help');
		expect(shown({ robot: 'kopp' }).cards).not.toContain('job-help');
		view.helpers = [];
	});

	it('shows only the things that fit the job', () => {
		expect(shown({ robot: 'kopp', job: 'build' }).cards).toContain('thing-treehouse');
		expect(shown({ robot: 'kopp', job: 'build' }).cards).toHaveLength(13);
		expect(shown({ robot: 'tilk', job: 'plant' }).cards).toEqual([
			'thing-carrot',
			'thing-flower',
			'thing-tree'
		]);
	});

	it('reads the finished command back above a ✔, also for a job that needs no thing', () => {
		expect(shown({ robot: 'kopp', job: 'build' }).ids).not.toContain('builder-ok');
		const full = shown({ robot: 'kopp', job: 'build', thing: 'treehouse' });
		expect(full.body).toContain('Kopp ehitab puumaja.');
		expect(full.ids).toContain('builder-ok');
		expect(shown({ robot: 'tilk', job: 'come' }).body).toContain('Tilk tuleb siia.');
	});

	it('has ✨ for anything else after the jobs of a robot, only when the AI is on', () => {
		expect(shown({ robot: 'tilk' }).ids).not.toContain('wish');
		view.ai = true;
		expect(shown({ robot: 'tilk' }).ids).toContain('wish');
		expect(shown({}).ids).not.toContain('wish');
		view.ai = false;
	});
});

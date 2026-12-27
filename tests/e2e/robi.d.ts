// The page exposes `robi` (the world, the renderer and `apply`) when the address has `?test`.
interface Robi {
	apply(cmd: object): { ok: boolean; reason?: string };
	say(what: string, who?: string): void; // a robot says a line
	wish(text: string, robot?: string): Promise<string | null>; // what the child says or the parent types
	askLetter(slip?: boolean): boolean; // (`slip`: a word with a letter that Piilu got wrong) "Kus on see täht?" now and not in 3 minutes. False when nothing is asked
	save(): Promise<void> | undefined; // saves the world now (only when the address names a `world`)
	tapped: string[]; // the ids of objects that were tapped, in order
	deselect(): void;
	tapObject(id: string): void; // what a tap on an object does, without picking it on the screen
	view: {
		intro: { step: string; unlocked: string[] } | null;
		selected: string | null;
		tool: string;
		locked: string[];
		moving: boolean;
		mic: boolean;
		placing: {
			thing: string;
			params: object;
			cell: number[];
			rot: number;
			ok: boolean;
		} | null;
		defId: string | null;
		thumbs: Record<string, string>;
		learning: Record<string, { box: number; due: string; seen: number; right: number }> | null;
		writing: { word: string | null; slots: string[]; keys: string[] } | null;
		letter: {
			letter: string;
			options: string[];
			picked: string | null;
			slip?: { word: string; at: number; wrong: string };
		} | null;
		riding: boolean;
		ring: { x: number; y: number } | null;
		find: { n: number; word: string | null; over: string[] | null } | null;
		hands: { step: string; n: number; hands: (string | null)[]; wins: number[] } | null;
		match: { step: string; runs: boolean; goals: number[] } | null;
		tag: { step: string; runs: boolean; jam: boolean } | null;
		quest: { step: string; washes: boolean; king: number | null } | null;
		voyage: { step: string; found: string[]; stars: boolean[] } | null;
	};
	world: {
		blocks: Uint8Array;
		undo: unknown[];
		treasures: { id: string; at: number[]; found: boolean }[];
		animals: { id: string; kind: string; pos: number[] }[];
		quest: {
			step: string;
			animals: { id: string; kind: string; pos: number[]; jam: number; by: string }[];
			stars: { at: number[]; got: boolean }[];
			king: { pos: number[]; jam: number; hop: { t: number } | null } | null;
		} | null;
		match: {
			step: string;
			time: number;
			ball: { pos: number[]; v: number[] };
			goals: number[];
			mates: { id: string; side: number }[];
		} | null;
		tag: {
			step: string;
			time: number;
			at: number[];
			first: string;
			next: string;
			mates: { id: string; jam: boolean; rest: number }[];
		} | null;
		voyage: { step: string; wait: number; found: string[] } | null;
		album: { friends: string[]; stars: number; rounds: number; things: string[] };
		time: number;
		row: { at: number } | null;
		trips: { id: string; pos: number[]; v: number[] }[];
		challenge: Record<string, { won: number; losses: number }>;
		race: {
			kind: string;
			step: 'count' | 'run' | 'over';
			level: number;
			speed: number;
			sides: { done: number }[];
			winner: number | null;
			friend: { pos: [number, number, number] } | null;
			road: string;
			cars: { kind: string; color: number }[];
		} | null;
		garage: {
			car: { kind: string; color: number };
			road: string;
			ghost: boolean;
			best: Record<string, number[][]>;
		};
		intro: { step: string; wait: number; target?: string } | null;
		objects: Map<
			string,
			{
				id: string;
				defId: string;
				at: number[];
				rot: number;
				size: string;
				colors: number[];
				state?: Record<string, number | boolean>;
			}
		>;
		players: Map<
			string,
			{
				pos: number[];
				target: number[] | null;
				ride: { kind: string; t: number } | null;
				seat: { in: string; wheel: boolean } | null;
				avatar: { look: number; color: number };
				away: boolean;
				hat: number;
				jam: number;
			}
		>;
		robots: {
			id: string;
			pos: number[];
			activity: string;
			queue: { cap: string; step: number; buildId?: string; args: Record<string, unknown> }[];
		}[];
	};
	renderer: {
		pick(x: number, y: number): number[] | null;
		pickObject(x: number, y: number): string | null;
		pickRobot(x: number, y: number): string | null;
		screenAt(at: number[]): [number, number] | null;
		screenOf(id: string): [number, number] | null;
		camera: { forward(): [number, number] };
	};
}
interface Window {
	robi: Robi;
}

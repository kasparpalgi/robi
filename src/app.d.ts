// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			guest: boolean; // came with the link for guests (server/gate.ts)
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

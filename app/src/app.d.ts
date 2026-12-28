// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			/** players who have signed in on this device */
			device: string[];
			/** who's playing right now (null until chosen at /who) */
			player: NonNullable<ReturnType<typeof import('#lib/server/db.ts').getPlayer>> | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

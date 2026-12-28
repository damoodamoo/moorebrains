import { PICS } from '#lib/server/db.ts';

export function load() {
	return { pics: PICS };
}

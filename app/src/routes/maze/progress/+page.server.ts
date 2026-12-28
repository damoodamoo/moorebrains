import { redirect } from '@sveltejs/kit';

// the progress report moved to the grown-ups area (it covers every game now)
export function load() {
	redirect(301, '/grownups/progress');
}

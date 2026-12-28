// POST JSON with retries, so a brief server hiccup (restart, sleep, Wi-Fi blip) never loses a result.
export async function post<T = unknown>(url: string, body: unknown, tries = 6): Promise<T> {
	let wait = 400;
	for (let k = 1; ; k++) {
		try {
			const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
			if (r.ok) return (await r.json()) as T;
			if (r.status < 500) throw new Error(`${url}: ${r.status}`);
		} catch (e) {
			if (k >= tries || (e instanceof Error && /: 4\d\d$/.test(e.message))) throw e;
		}
		if (k >= tries) throw new Error(`${url}: gave up`);
		await new Promise((res) => setTimeout(res, wait));
		wait = Math.min(wait * 2, 4000);
	}
}

// Production entry point: wraps the adapter-node handler so the big 3D assets
// under /assets get a browser cache lifetime (adapter-node only caches
// /_app/immutable). Graceful shutdown mirrors adapter-node's own index.js.
import http from 'node:http';
import { handler } from './build/handler.js';

const port = Number(process.env.PORT ?? 3000);
const ASSET_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';

const server = http.createServer((req, res) => {
	if (req.url?.startsWith('/assets/')) res.setHeader('cache-control', ASSET_CACHE);
	handler(req, res, () => {
		res.statusCode = 404;
		res.end();
	});
});

server.listen(port, '0.0.0.0', () => console.log(`Listening on :${port}`));

let stopping = false;
function shutdown(reason) {
	if (stopping) return;
	stopping = true;
	server.closeIdleConnections();
	server.close(() => {
		// hooks.server.ts closes the SQLite db on this event.
		process.emit('sveltekit:shutdown', reason);
		process.exit(0);
	});
	setTimeout(() => server.closeAllConnections(), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

import 'dotenv/config';
import http from 'node:http';

import app from './app.js';

// ─── Port resolution ──────────────────────────────────────────────────────────
const envPortRaw   = process.env.PORT?.trim();
const portExplicit = !!(envPortRaw && envPortRaw.length > 0);
const basePort = (() => {
  if (!portExplicit) return 8787;
  const n = Number(envPortRaw);
  return Number.isFinite(n) && n > 0 && n < 65536 ? Math.floor(n) : 8787;
})();
const BIND_ATTEMPTS = portExplicit ? 1 : 10;

// ─── Start ────────────────────────────────────────────────────────────────────
const httpServer = http.createServer(app);
let listenPort = basePort;
let triesLeft  = BIND_ATTEMPTS;

function listenNext() {
  const onError = (err: NodeJS.ErrnoException) => {
    httpServer.removeListener('error', onError);
    triesLeft -= 1;
    if (err.code === 'EADDRINUSE' && triesLeft > 0) {
      listenPort += 1;
      console.warn(`[nutrifix] Port ${listenPort - 1} in use; trying ${listenPort}…`);
      listenNext();
      return;
    }
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[nutrifix] Port ${listenPort} is already in use.\n` +
        `  Kill the old process or run:  PORT=${listenPort + 1} npm start`,
      );
    } else {
      console.error('[nutrifix]', err);
    }
    process.exit(1);
  };
  httpServer.once('error', onError);
  httpServer.listen(listenPort, () => {
    httpServer.removeListener('error', onError);
    console.log(`\n  NutriFix  →  http://127.0.0.1:${listenPort}/\n`);
  });
}

listenNext();

/**
 * Vercel serverless entry point.
 * All traffic is routed here via vercel.json → `/(.*) → /api/index.ts`.
 * Do NOT import dotenv here — Vercel injects env vars from the dashboard.
 * dotenv is only used in server/index.ts for local `npm start`.
 */
import app from '../server/app.js';

// These handlers run before any request is served and catch runtime crashes,
// making errors visible in Vercel Function Logs instead of bare 500s.
process.on('uncaughtException', (err) => {
  console.error('[nutrifix] UNCAUGHT EXCEPTION:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[nutrifix] UNHANDLED REJECTION:', reason);
});

export default app;
